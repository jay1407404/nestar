import { Button } from '@mui/material';
import Link from 'next/link';
import { locations } from '../libs/config';

export default function Home() {
	return (
		<div className="home-page">
			<section className="hero">
				<small>SOUTH KOREA</small>
				<h1>Find your<br />place in Korea.</h1>
				<Button component={Link} href="/property" variant="contained" size="large" disableElevation>
					Browse properties →
				</Button>
			</section>
			<div className="section-heading">
				<h2>Explore by city</h2>
				<Link href="/property">View all →</Link>
			</div>
			<div className="cities">
				{locations.map((city) => (
					<Button key={city} component={Link} href={'/property?city=' + city} variant="outlined">
						{city}<span aria-hidden="true">↗</span>
					</Button>
				))}
			</div>
		</div>
	);
}
