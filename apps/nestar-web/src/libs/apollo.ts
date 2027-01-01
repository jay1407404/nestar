import { ApolloClient, HttpLink, InMemoryCache } from '@apollo/client';

export function createApolloClient() {
	return new ApolloClient({
		ssrMode: true,
		link: new HttpLink({ uri: process.env.GRAPHQL_URL || 'http://localhost:3007/graphql' }),
		cache: new InMemoryCache(),
	});
}
