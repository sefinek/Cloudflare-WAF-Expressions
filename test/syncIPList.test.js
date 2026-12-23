const { describe, test, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { mockModule } = require('./helpers/mockModule.js');

process.env.CF_ACCOUNT_ID = 'account';
process.env.CF_IP_BLOCKLIST_NAME = 'sefinek_cf_waf';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-ip-list-'));
const builtinPath = path.join(dir, 'ip-blocklist.txt');
// The user's own list is read relative to the working directory, so a real one must not leak into the tests
process.chdir(dir);

const log = mockModule('../data/scripts/log.js', Object.assign(mock.fn(), { notify: mock.fn() }));
mockModule('../data/services/ruleCache.js', { load: async () => ({ ipListId: 'list' }), save: async () => undefined });

const sources = { sniffcat: [], abuseipdb: [] };
mockModule('../data/services/sniffcat.js', async () => sources.sniffcat);
mockModule('../data/services/abuseipdb.js', async () => sources.abuseipdb);

const { isIPOrCIDR } = require('../data/services/remoteRules.js');
mockModule('../data/services/remoteRules.js', { getPath: () => builtinPath, isIPOrCIDR });

let current = [];
const writes = [];
const axiosCf = {
	get: async url => {
		if (url.endsWith('/rules/lists')) return { data: { success: true, result: [{ id: 'list', name: 'sefinek_cf_waf', kind: 'ip', num_items: current.length }] } };
		if (url.endsWith('/items')) return { data: { success: true, result: current.map(ip => ({ id: ip, ip })) } };
		if (url.includes('/bulk_operations/')) return { data: { success: true, result: { status: 'completed' } } };
		return { data: { success: false } };
	},
	put: async (url, body) => {
		if (url.endsWith('/items')) writes.push(body.map(item => item.ip));
		return { data: { success: true, result: { operation_id: 'operation' } } };
	},
	post: async () => assert.fail('unexpected POST'),
	delete: async () => assert.fail('unexpected DELETE'),
};
mockModule('../data/services/axios.js', { axiosCf });

const syncIPList = require('../data/services/cloudflare/syncIPList.js');

const warnings = () => log.mock.calls.filter(call => call.arguments[1] === 2).map(call => call.arguments[0]);

beforeEach(() => {
	log.mock.resetCalls();
	writes.length = 0;
	current = ['203.0.113.1', '203.0.113.2'];
	Object.assign(sources, { sniffcat: ['203.0.113.1'], abuseipdb: ['203.0.113.3'] });
	fs.writeFileSync(builtinPath, '# comment\n198.51.100.1\n');
});

describe('syncIPList', () => {
	test('replaces the whole list in one request', async () => {
		await syncIPList();
		assert.equal(writes.length, 1);
		for (const ip of ['198.51.100.1', '203.0.113.1', '203.0.113.3']) assert.ok(writes[0].includes(ip));
		assert.ok(!writes[0].includes('203.0.113.2'));
	});

	for (const source of ['sniffcat', 'abuseipdb']) {
		test(`keeps the current list when ${source} is down and has no copy`, async () => {
			sources[source] = null;
			await syncIPList();
			assert.equal(writes.length, 0);
			assert.ok(warnings().some(msg => msg.includes('sync skipped')));
		});
	}

	test('fills an empty list even when a source is down', async () => {
		current = [];
		sources.abuseipdb = null;
		await syncIPList();
		assert.ok(writes[0].includes('198.51.100.1'));
		assert.ok(writes[0].includes('203.0.113.1'));
	});

	test('skips invalid lines with a warning', async () => {
		fs.writeFileSync(builtinPath, '198.51.100.1\r\n198.51.100.2 # note\r\nexample.com\r\n');
		await syncIPList();
		assert.ok(writes[0].includes('198.51.100.1'));
		assert.ok(!writes[0].some(entry => entry.includes('note') || entry === 'example.com'));
		assert.ok(warnings().some(msg => msg.includes('Skipped 2 invalid lines')));
	});

	test('trims AbuseIPDB to the account-wide item limit', async () => {
		sources.abuseipdb = Array.from({ length: 10050 }, (_, i) => `10.0.${i >> 8}.${i & 255}`);
		await syncIPList();
		assert.equal(writes[0].length, 10000);
		assert.ok(writes[0].includes('198.51.100.1'));
		assert.ok(writes[0].includes('203.0.113.1'));
	});

	test('does not write when nothing changed', async () => {
		current = ['198.51.100.1', '203.0.113.1', '203.0.113.3'];
		await syncIPList();
		assert.equal(writes.length, 0);
	});
});
