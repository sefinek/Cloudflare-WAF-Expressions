const { test, mock } = require('node:test');
const assert = require('node:assert/strict');
const { mockModule } = require('./helpers/mockModule.js');

const get = mock.fn();
mockModule('../data/services/axios.js', { axiosCf: { get } });
const fetchZones = require('../data/services/cloudflare/zones.js');

test('fetches zones from every page', async () => {
	const pages = [[{ name: 'a' }, { name: 'b' }], [{ name: 'c' }]];
	get.mock.mockImplementation(async (url, { params }) => ({ data: { success: true, result: pages[params.page - 1], result_info: { total_pages: 2 } } }));

	assert.deepEqual((await fetchZones()).map(zone => zone.name), ['a', 'b', 'c']);
	assert.equal(get.mock.callCount(), 2);
});

test('returns an empty list for an account without zones', async () => {
	get.mock.mockImplementation(async () => ({ data: { success: true, result: [], result_info: { total_pages: 0 } } }));
	assert.deepEqual(await fetchZones(), []);
});

test('throws when Cloudflare reports a failure', async () => {
	get.mock.mockImplementation(async () => ({ data: { success: false, errors: [{ message: 'denied' }] } }));
	await assert.rejects(fetchZones(), /denied/);
});
