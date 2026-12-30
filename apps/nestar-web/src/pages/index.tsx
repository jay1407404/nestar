import { Button } from '@mui/material';
import Link from 'next/link';
import { locations } from '../libs/config';

export default function Home() {
	return (
		<>
			<section className="hero">
				<small>SOUTH KOREA</small>
				<h1>Find your<br />place in Korea.</h1>
				<Button component={Link} href="/property" variant="contained" size="large" disableElevation>
					Browse properties →
				</Button>
			</section>
			<h2>Explore by city</h2>
			<div className="cities">
				{locations.map((city) => (
					<Button key={city} component={Link} href={'/property?city=' + city} variant="outlined">{city}</Button>
				))}
			</div>
		</>
	);
}
