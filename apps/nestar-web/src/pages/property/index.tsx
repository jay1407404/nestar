import type { GetServerSideProps } from 'next';
import Head from 'next/head';
import Link from 'next/link';
import { Alert, Button, Card, CardContent } from '@mui/material';
import { getProperties, type Property } from '../../components/property/property.service';
import { locations } from '../../libs/config';

interface Props {
	city: string;
	page: number;
	list: Property[] | null;
	hasNext: boolean;
}

export const getServerSideProps: GetServerSideProps<Props> = async ({ query, res }) => {
	const city = locations.find((name) => name === query.city) || '';
	const page = Number(query.page ?? 1);
	if (!Number.isInteger(page) || page < 1 || page > 10000) return { notFound: true };
	try {
		const result = await getProperties(city, page);
		return { props: { city, page, ...result } };
	} catch {
		res.statusCode = 503;
		return { props: { city, page, list: null, hasNext: false } };
	}
};

export default function Properties({ city, page, list, hasNext }: Props) {
	const title = 'Properties in ' + (city || 'South Korea');
	const href = (page: number) => '/property?city=' + city + '&page=' + page;
	return (
		<div className="property-page">
			<Head>
				<title>{title + ' | Nestar'}</title>
				<meta name="description" content={'Browse homes in ' + (city || 'South Korea') + ' on Nestar.'} key="description" />
			</Head>
			<h1>{title}</h1>
			<div className="cities">
				{['', ...locations].map((name) => (
					<Button key={name} component={Link} href={name ? '/property?city=' + name : '/property'}
						aria-current={city === name ? 'page' : undefined}
						variant={city === name ? 'contained' : 'outlined'}>{name || 'All'}</Button>
				))}
			</div>
			{!list && <Alert severity="warning">Listings are unavailable. Please try again later.</Alert>}
			{list?.length === 0 && <div className="empty">
				<h2>No properties found on this page.</h2>
				{(city || page > 1) && <Button component={Link} href="/property">View all properties →</Button>}
			</div>}
			<div className="grid">
				{list?.map((property) => {
					const image = property.propertyImages[0]?.replace(/^\/+/, '');
					return (
						<Card component="article" key={property._id} variant="outlined">
							<img src={image ? (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3007') + '/' + image : '/seoul.svg'}
								alt="" loading="lazy" />
							<CardContent>
								<small>{property.propertyType} · {property.propertySquare} m²</small>
								<h2>{property.propertyTitle}</h2>
								<p>{property.propertyAddress}</p>
							</CardContent>
						</Card>
					);
				})}
			</div>
			{(page > 1 || hasNext) && (
				<nav aria-label="Property pages">
					{page > 1 && <Button component={Link} href={href(page - 1)}>← Previous</Button>}
					<span>Page {page}</span>
					{hasNext && page < 10000 && <Button component={Link} href={href(page + 1)}>Next →</Button>}
				</nav>
			)}
		</div>
	);
}
