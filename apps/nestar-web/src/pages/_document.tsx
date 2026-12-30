import { Html, Head, Main, NextScript, type DocumentContext } from 'next/document';
import { DocumentHeadTags, documentGetInitialProps, type DocumentHeadTagsProps } from '@mui/material-nextjs/v15-pagesRouter';

export default function Document(props: DocumentHeadTagsProps) {
	return (
		<Html lang="en">
			<Head>
				<DocumentHeadTags {...props} />
				<meta name="theme-color" content="#173e38" />
			</Head>
			<body>
				<Main />
				<NextScript />
			</body>
		</Html>
	);
}

Document.getInitialProps = (ctx: DocumentContext) => documentGetInitialProps(ctx);
