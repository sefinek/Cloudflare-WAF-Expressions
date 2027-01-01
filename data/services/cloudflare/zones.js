const { axiosCf } = require('../axios.js');

const fetchZones = async () => {
	const zones = [];
	let page = 1;

	while (true) {
		const { data } = await axiosCf.get('/zones', { params: { page, per_page: 1000 } });
		if (!data.success) throw new Error(`Failed to fetch zones. ${JSON.stringify(data.errors)}`);

		zones.push(...data.result);

		if (page >= data.result_info.total_pages) return zones;
		page++;
	}
};

module.exports = fetchZones;
