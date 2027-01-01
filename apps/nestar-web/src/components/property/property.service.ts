import { gql } from '@apollo/client';
import { createApolloClient } from '../../libs/apollo';

export interface Property {
	_id: string;
	propertyTitle: string;
	propertyAddress: string;
	propertySquare: number;
	propertyType: string;
	propertyImages: string[];
}

interface Properties {
	getProperties: {
		list: Property[];
		metaCounter?: { total: number | null }[] | null;
	};
}

export async function getProperties(city: string, page: number): Promise<{ list: Property[]; hasNext: boolean }> {
	const input = { page, limit: 12, search: city ? { locationList: [city.toUpperCase()] } : {} };
	const query = gql`query GetProperties($input: PropertiesInquiry!) {
		getProperties(input: $input) {
			metaCounter { total }
			list { _id propertyTitle propertyAddress propertySquare propertyType propertyImages }
		}
	}`;
	const { data } = await createApolloClient().query<Properties>({
		query,
		variables: { input },
		fetchPolicy: 'no-cache',
		context: { fetchOptions: { signal: AbortSignal.timeout(5000) } },
	});
	if (!Array.isArray(data?.getProperties?.list)) throw new Error('Could not load properties');
	const { list, metaCounter } = data.getProperties;
	return { list, hasNext: page * input.limit < (metaCounter?.[0]?.total ?? 0) };
}
