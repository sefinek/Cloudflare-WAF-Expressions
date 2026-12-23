const { describe, test, beforeEach, mock } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { mockModule } = require('./helpers/mockModule.js');

const log = mockModule('../data/scripts/log.js', mock.fn());
const { fetchWithFallback } = require('../data/services/ipSources.js');

const IPS = ['203.0.113.1', '203.0.113.2'];
const fail = async () => {
	throw new Error('aborted');
};

describe('fetchWithFallback', () => {
	let dir;

	beforeEach(() => {
		log.mock.resetCalls();
		dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ip-sources-')), 'nested');
	});

	test('returns the fetched IPs', async () => {
		assert.deepEqual(await fetchWithFallback('Source', async () => IPS, { dir }), IPS);
	});

	test('returns the last copy when the source fails', async () => {
		await fetchWithFallback('Source', async () => IPS, { dir });
		assert.deepEqual(await fetchWithFallback('Source', fail, { dir }), IPS);
		assert.ok(log.mock.calls.some(call => call.arguments[1] === 2 && call.arguments[0].includes('aborted')));
	});

	test('returns the last copy when the source suddenly returns nothing', async () => {
		await fetchWithFallback('Source', async () => IPS, { dir });
		assert.deepEqual(await fetchWithFallback('Source', async () => [], { dir }), IPS);
	});

	test('tells an outage from an empty list when there is no copy', async () => {
		assert.equal(await fetchWithFallback('Source', fail, { dir }), null);
		assert.deepEqual(await fetchWithFallback('Source', async () => [], { dir }), []);
	});

	test('ignores a damaged copy', async () => {
		fs.mkdirSync(dir, { recursive: true });
		fs.writeFileSync(path.join(dir, 'Source.json'), '{"ips":');
		assert.equal(await fetchWithFallback('Source', fail, { dir }), null);
	});
});
