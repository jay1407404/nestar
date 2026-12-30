export interface Property {
	_id: string;
	propertyTitle: string;
	propertyAddress: string;
	propertySquare: number;
	propertyType: string;
	propertyImages: string[];
}

export async function getProperties(city: string, page: number): Promise<{ list: Property[]; hasNext: boolean }> {
	const input = { page, limit: 12, search: city ? { locationList: [city.toUpperCase()] } : {} };
	const query = `query GetProperties($input: PropertiesInquiry!) {
		getProperties(input: $input) {
			metaCounter { total }
			list { _id propertyTitle propertyAddress propertySquare propertyType propertyImages }
		}
	}`;
	const response = await fetch(process.env.GRAPHQL_URL || 'http://localhost:3007/graphql', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ query, variables: { input } }),
		signal: AbortSignal.timeout(5000),
	});
	if (!response.ok) throw new Error('Property API unavailable');
	const { data, errors } = await response.json();
	if (errors?.length || !Array.isArray(data?.getProperties?.list)) throw new Error('Could not load properties');
	const { list, metaCounter } = data.getProperties;
	return { list, hasNext: page * input.limit < (metaCounter?.[0]?.total ?? 0) };
}
