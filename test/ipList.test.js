const { describe, test } = require('node:test');
const assert = require('node:assert/strict');
const { getIPListName, isManagedIPList } = require('../data/services/cloudflare/ipList.js');

describe('getIPListName', () => {
	for (const [env, expected] of [
		[{ CF_IP_BLOCKLIST_NAME: 'new' }, 'new'],
		[{ CF_IP_LIST_NAME: 'old' }, 'old'],
		[{ CF_IP_BLOCKLIST_NAME: 'new', CF_IP_LIST_NAME: 'old' }, 'new'],
		[{ CF_IP_BLOCKLIST_NAME: '', CF_IP_LIST_NAME: 'old' }, ''],
		[{}, ''],
	]) {
		test(`${JSON.stringify(env)} gives "${expected}"`, () => assert.equal(getIPListName(env), expected));
	}
});

describe('isManagedIPList', () => {
	const list = { id: 'a', name: 'my_list', kind: 'ip' };

	test('matches the configured name or the cached ID', () => {
		assert.equal(isManagedIPList(list, null, 'my_list'), true);
		assert.equal(isManagedIPList(list, 'a', 'renamed'), true);
	});

	test('does not match other IP lists on the account', () => {
		assert.equal(isManagedIPList(list, 'b', 'sefinek_cf_waf'), false);
		assert.equal(isManagedIPList(list, undefined, ''), false);
	});

	test('does not match a list of another kind with the same name', () => {
		assert.equal(isManagedIPList({ ...list, kind: 'redirect' }, null, 'my_list'), false);
	});

	test('falls back to the default name when sync is disabled', () => {
		assert.equal(isManagedIPList({ ...list, name: 'sefinek_cf_waf' }, null, ''), true);
	});
});
