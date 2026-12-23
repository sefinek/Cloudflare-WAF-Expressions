const fs = require('node:fs/promises');
const path = require('node:path');
const log = require('../scripts/log.js');

const DEFAULT_DIR = path.join(__dirname, '../ip-sources');

const loadCopy = async filePath => {
	try {
		const copy = JSON.parse(await fs.readFile(filePath, 'utf8'));
		return Array.isArray(copy.ips) && copy.ips.length ? copy : null;
	} catch {
		return null;
	}
};

const saveCopy = async (filePath, ips) => {
	const tmp = `${filePath}.tmp`;
	await fs.mkdir(path.dirname(filePath), { recursive: true });
	await fs.writeFile(tmp, JSON.stringify({ fetchedAt: new Date().toISOString(), ips }), 'utf8');
	await fs.rename(tmp, filePath);
};

/**
 * Returns the IPs from fetchIPs, or the last successfully fetched copy when it throws or returns nothing.
 * Resolves to null only when the source failed and there is no copy, so callers can tell an outage from an empty list.
 */
const fetchWithFallback = async (name, fetchIPs, { dir = DEFAULT_DIR } = {}) => {
	const filePath = path.join(dir, `${name}.json`);

	let ips = null, reason = 'the source returned no IPs';
	try {
		ips = await fetchIPs();
	} catch (err) {
		const body = err.response?.data;
		reason = body ? (typeof body === 'string' ? body : JSON.stringify(body)) : err.message;
	}

	if (ips?.length) {
		log(`Fetched ${ips.length} IPs from ${name}`, 1);
		await saveCopy(filePath, ips).catch(err => log(`Failed to save the local copy of ${name}: ${err.message}`, 2));
		return ips;
	}

	const copy = await loadCopy(filePath);
	if (copy) {
		log(`Failed to fetch ${name}: ${reason}. Using the last copy from ${copy.fetchedAt} (${copy.ips.length} IPs).`, 2);
		return copy.ips;
	}

	log(`Failed to fetch ${name}: ${reason}. No local copy is available.`, 2);
	return ips;
};

module.exports = { fetchWithFallback };
