const DEFAULT_LIST_NAME = 'sefinek_cf_waf';

const getIPListName = ({ CF_IP_BLOCKLIST_NAME, CF_IP_LIST_NAME } = process.env) => (CF_IP_BLOCKLIST_NAME ?? CF_IP_LIST_NAME ?? '').trim();

const isManagedIPList = (list, cachedId, name = getIPListName()) =>
	list.kind === 'ip' && (list.id === cachedId || list.name === (name || DEFAULT_LIST_NAME));

module.exports = { getIPListName, isManagedIPList };
