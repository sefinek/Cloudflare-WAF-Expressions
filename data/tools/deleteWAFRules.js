process.loadEnvFile();
const readline = require('node:readline/promises');
const fs = require('node:fs/promises');
const path = require('node:path');
const { axiosCf } = require('../services/axios.js');
const { PHASE, isManagedDescription, passthroughRule } = require('../services/cloudflare/wafRuleset.js');
const { isManagedIPList } = require('../services/cloudflare/ipList.js');
const fetchZones = require('../services/cloudflare/zones.js');
const { load: loadCache } = require('../services/ruleCache.js');
const log = require('../scripts/log.js');
const pluralize = require('../scripts/pluralize.js');

const { CF_API_TOKEN, CF_ACCOUNT_ID } = process.env;
if (!CF_API_TOKEN) throw new Error('CF_API_TOKEN is missing. Check the .env file.');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = q => rl.question(q).then(a => ['y', 'yes'].includes(a.trim().toLowerCase()));

const getZones = async () => {
	log('Fetching zones...');

	const zones = await fetchZones();
	log(`Found ${zones.length} ${pluralize(zones.length, 'zone')}: ${zones.map(z => z.name).join(', ')}`, 1);
	return zones;
};

const getEntrypoint = async zoneId => {
	log(`Fetching WAF rules for zone ${zoneId}...`);
	try {
		const { data } = await axiosCf.get(`/zones/${zoneId}/rulesets/phases/${PHASE}/entrypoint`);
		if (!data.success) throw new Error(`Failed to fetch ruleset: ${JSON.stringify(data.errors)}`);
		return data.result;
	} catch (err) {
		if (err.response?.status === 404) return null;
		throw err;
	}
};

const getIPLists = async () => {
	if (!CF_ACCOUNT_ID) return [];
	log('Fetching IP lists...');
	const { data } = await axiosCf.get(`/accounts/${CF_ACCOUNT_ID}/rules/lists`);
	if (!data.success) throw new Error(`Failed to fetch lists: ${JSON.stringify(data.errors)}`);
	const { ipListId } = await loadCache();
	return data.result.filter(l => isManagedIPList(l, ipListId));
};

(async () => {
	try {
		log('Fetching WAF rules and IP lists to delete...');
		const zones = await getZones();
		const toDelete = [];

		for (const zone of zones) {
			const entrypoint = await getEntrypoint(zone.id);
			const rules = entrypoint?.rules ?? [];
			const managedRules = rules.filter(r => isManagedDescription(r.description || ''));
			if (managedRules.length > 0) toDelete.push({ zone, managedRules, entrypoint });
		}

		const ipLists = await getIPLists();
		if (toDelete.length === 0 && ipLists.length === 0) return log('Nothing to delete', 1);

		console.log();
		log('WARNING! This operation is IRREVERSIBLE. The following will be permanently deleted:', 2);
		for (const { zone, managedRules } of toDelete) {
			log(`Zone: ${zone.name}`);
			for (const r of managedRules) log(`  - ${r.description} (rule: ${r.id})`);
		}
		if (ipLists.length > 0) {
			log('IP lists:');
			for (const l of ipLists) log(`  - ${l.name} (${l.id})`);
		}

		if (!await ask('\n> Proceed? [Yes/no] ')) return log('Aborted', 2);

		const cfDelete = async url => {
			let res;
			try {
				res = await axiosCf.delete(url);
			} catch (err) {
				const cfResponse = err.response?.data;
				if (cfResponse) log(JSON.stringify(cfResponse), 3);
				throw new Error(`DELETE ${url} failed: ${err.message}`, { cause: err });
			}

			if (!res.data.success) throw new Error(`DELETE ${url} failed: ${JSON.stringify(res.data.errors)}`);
		};

		for (const { zone, managedRules, entrypoint } of toDelete) {
			log(`Deleting ${managedRules.length} ${pluralize(managedRules.length, 'rule')} from zone ${zone.name}...`);
			const remaining = (entrypoint?.rules ?? []).filter(r => !isManagedDescription(r.description || ''));
			const { data } = await axiosCf.put(`/zones/${zone.id}/rulesets/phases/${PHASE}/entrypoint`, { rules: remaining.map(passthroughRule) });
			if (!data.success) throw new Error(`Failed to update ruleset for zone ${zone.name}: ${JSON.stringify(data.errors)}`);
		}

		for (const l of ipLists) {
			log(`Deleting IP list '${l.name}'...`);
			await cfDelete(`/accounts/${CF_ACCOUNT_ID}/rules/lists/${l.id}`);
		}

		try {
			await fs.unlink(path.join(__dirname, '../../data/rule-ids.json'));
			log('Cache cleared', 1);
		} catch { /* no cache file */ }

		log('Done! Run "node ." to recreate everything.', 1);
	} catch (err) {
		log(err.message, 3);
	} finally {
		await log.flush();
		rl.close();
	}
})();
