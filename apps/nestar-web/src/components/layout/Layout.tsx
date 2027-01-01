import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from '@mui/material';

function Header() {
	const { pathname } = useRouter();
	return (
		<header>
			<Link className="brand" href="/">Nestar</Link>
			<nav aria-label="Main">
				<Link href="/" aria-current={pathname === '/' ? 'page' : undefined}>Home</Link>
				<Link href="/property" aria-current={pathname === '/property' ? 'page' : undefined}>Properties</Link>
			</nav>
		</header>
	);
}

function Footer() {
	return (
		<footer>
			<Link href="/"><strong>Nestar</strong></Link>
			<Link href="/property">Homes in South Korea →</Link>
		</footer>
	);
}

export default function Layout({ children }: { children: ReactNode }) {
	return (
		<Container className="layout">
			<Header />
			<main>{children}</main>
			<Footer />
		</Container>
	);
}
