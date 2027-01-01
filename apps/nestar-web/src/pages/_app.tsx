import type { AppProps } from 'next/app';
import Head from 'next/head';
import { AppCacheProvider } from '@mui/material-nextjs/v15-pagesRouter';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import Layout from '../components/layout/Layout';
import '../styles/global.scss';

const theme = createTheme({
	palette: { primary: { main: '#173e38' }, background: { default: '#faf9f4' }, text: { primary: '#173e38' } },
	typography: { fontFamily: 'Poppins, sans-serif', button: { textTransform: 'none' } },
	shape: { borderRadius: 16 },
});

export default function App(props: AppProps) {
	const { Component, pageProps } = props;
	return (
		<AppCacheProvider {...props}>
			<ThemeProvider theme={theme}>
				<CssBaseline />
				<Head>
					<title>Nestar | Homes in South Korea</title>
					<meta name="description" content="Browse apartments, villas and houses across South Korea." key="description" />
				</Head>
				<Layout>
					<Component {...pageProps} />
				</Layout>
			</ThemeProvider>
		</AppCacheProvider>
	);
}
