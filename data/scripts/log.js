const sendAlertEmail = require('../services/mailer.js');
const sendDiscordAlert = require('../services/discord.js');

const LEVELS = {
	0: { method: 'log', label: '[i]', color: '\x1b[36m' }, // Cyan
	1: { method: 'log', label: '[✓]', color: '\x1b[32m' }, // Green
	2: { method: 'warn', label: '[!]', color: '\x1b[33m' }, // Yellow
	3: { method: 'error', label: '[X]', color: '\x1b[31m' }, // Red
};

const RESET = '\x1b[0m';

const FLUSH_DELAY_MS = 30000;
const MAX_SEND_ATTEMPTS = 5;
// Independent per-channel queues + retry state, so a failure on one channel (e.g. Discord webhook down)
// never causes a re-send to a channel that already succeeded (e.g. duplicate emails).
const channels = [
	{ name: 'alert email', send: sendAlertEmail, queue: [], failures: 0 },
	{ name: 'Discord alert', send: sendDiscordAlert, queue: [], failures: 0 },
];
let flushTimer = null;
// Tracks the in-progress flush so a shutdown signal awaits the already-dispatched network requests
// instead of racing them - calling flushNow() again while one is in flight just returns the same promise.
let inFlight = null;

function scheduleFlush(delay = FLUSH_DELAY_MS) {
	if (flushTimer) clearTimeout(flushTimer);
	flushTimer = setTimeout(() => flushNow().catch(() => undefined), delay);
}

function queueAlert(alert) {
	for (const channel of channels) channel.queue.push(alert);
	scheduleFlush();
}

async function sendQueued(channel) {
	const batch = channel.queue;
	if (!batch.length) return;
	channel.queue = [];

	try {
		await channel.send(batch);
		channel.failures = 0;
	} catch (err) {
		channel.failures++;
		if (channel.failures < MAX_SEND_ATTEMPTS) {
			channel.queue = batch.concat(channel.queue);
			console.error(`[X] Failed to send ${channel.name} (attempt ${channel.failures}/${MAX_SEND_ATTEMPTS}): ${err.message}`);
		} else {
			channel.failures = 0;
			console.error(`[X] Failed to send ${channel.name} after ${MAX_SEND_ATTEMPTS} attempts, dropping ${batch.length} queued: ${err.message}`);
		}
	}
}

function flushNow() {
	if (inFlight) return inFlight;

	if (flushTimer) {
		clearTimeout(flushTimer);
		flushTimer = null;
	}
	if (!channels.some(channel => channel.queue.length)) return Promise.resolve();

	inFlight = Promise.all(channels.map(sendQueued)).finally(() => {
		inFlight = null;
		const pending = channels.filter(channel => channel.queue.length);
		if (!pending.length) return;

		const failures = Math.min(...pending.map(channel => channel.failures));
		scheduleFlush(FLUSH_DELAY_MS * 2 ** Math.max(0, failures - 1));
		// A pending retry must not keep a finished CLI tool running
		if (failures > 0) flushTimer.unref();
	});

	return inFlight;
}

// pm2 restart/stop sends SIGTERM; without this, alerts queued in the 30s flush window are lost.
// Flushed twice: the first call waits out any flush already in flight, the second sends whatever
// was queued (or arrived) while waiting - a single call could miss either case.
async function shutdownFlush() {
	await flushNow().catch(() => undefined);
	await flushNow().catch(() => undefined);
}

for (const signal of ['SIGTERM', 'SIGINT']) {
	process.once(signal, () => shutdownFlush().finally(() => process.exit(0)));
}

module.exports = (msg, type = 0) => {
	if (typeof msg === 'string' && (msg.includes('Ignoring local IP address') || msg.includes('Ignoring own IP address'))) type = 0;

	const { method, label, color } = LEVELS[type] || LEVELS[0];
	const output = 'pm_id' in process.env ? `${label} ${msg}` : `${color}${label} ${msg}${RESET}`;
	console[method](output);

	if (type === 2 || type === 3) queueAlert({ type, msg: String(msg) });
};

module.exports.notify = msg => queueAlert({ type: 1, msg: String(msg) });

// Lets short-lived CLI tools flush pending alerts immediately instead of waiting out the 30s batch delay
module.exports.flush = shutdownFlush;
