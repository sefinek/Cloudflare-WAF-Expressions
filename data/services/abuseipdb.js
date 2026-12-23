const { axiosAb } = require('./axios.js');
const { fetchWithFallback } = require('./ipSources.js');
const log = require('../scripts/log.js');

const CONFIDENCE_MIN = process.env.ABUSEIPDB_CONFIDENCE_MIN || '75';
const LIMIT = process.env.ABUSEIPDB_LIMIT || '8000';

module.exports = async () => {
	if (!process.env.ABUSEIPDB_API_KEY) return [];

	log(`Fetching AbuseIPDB blacklist (confidenceMin: ${CONFIDENCE_MIN}, limit: ${LIMIT})...`);
	return fetchWithFallback('AbuseIPDB', async () => {
		const { data } = await axiosAb.get('/blacklist', {
			params: { confidenceMinimum: CONFIDENCE_MIN, limit: LIMIT },
		});

		return (data.data || []).map(entry => entry.ipAddress).filter(Boolean);
	});
};
