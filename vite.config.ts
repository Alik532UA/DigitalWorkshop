import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';

const pkg = JSON.parse(readFileSync('./package.json', 'utf-8')) as { version: string };

/**
 * Текст інлайн-скрипта у тому вигляді, в якому його хешує БРАУЗЕР.
 */
export const asBrowserSees = (text: string): string => text.replace(/\r\n?/g, '\n');

/**
 * Хеш інлайн-скрипта першого кадру — рахується з `src/app.html` під час
 * збірки, а не вписується рядком (SECURITY-v8 § 6.3, § 16).
 */
function inlineScriptHash(): `sha256-${string}` {
	const html = readFileSync('src/app.html', 'utf8');
	const open = '<script>';
	const close = '</' + 'script>';

	const start = html.indexOf(open);
	const end = start < 0 ? -1 : html.indexOf(close, start);
	if (start < 0 || end < 0) {
		throw new Error(
			'app.html: інлайн-скрипт першого кадру не знайдено. Без хеша CSP заблокує тему мовчки.'
		);
	}

	const body = asBrowserSees(html.slice(start + open.length, end));
	return `sha256-${createHash('sha256').update(body).digest('base64')}`;
}

export const kitCsp = {
	mode: 'hash',
	directives: {
		'default-src': ['self'],
		'script-src': ['self', inlineScriptHash(), 'https://www.googletagmanager.com'],
		'style-src': ['self', 'unsafe-inline'],
		'img-src': ['self', 'data:', 'https:'],
		'media-src': ['self'],
		'font-src': ['self'],
		'connect-src': [
			'self',
			'https://www.googletagmanager.com',
			'https://*.google-analytics.com',
			'https://*.analytics.google.com'
		],
		'object-src': ['none'],
		'base-uri': ['self'],
		'frame-ancestors': ['none'],
		'frame-src': ['self', 'https://www.youtube.com']
	}
} satisfies NonNullable<Parameters<typeof sveltekit>[0]>['csp'];

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({
				fallback: '404.html'
			}),
			paths: {
				base: ''
			},
			version: {
				name: JSON.parse(readFileSync('package.json', 'utf8')).version,
				pollInterval: 300_000
			},
			csp: kitCsp
		})
	],
	build: {
		rolldownOptions: {
			output: {
				codeSplitting: {
					groups: [
						{
							name: 'locales',
							test: /[\\/]src[\\/]lib[\\/]i18n[\\/]locales[\\/]/,
							priority: 10
						}
					]
				}
			}
		}
	},
	define: {
		__APP_VERSION__: JSON.stringify(pkg.version)
	},
	resolve: {
		conditions: ['browser']
	},
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}'],
		environment: 'jsdom',
		globals: true,
		testTimeout: 20000,
		hookTimeout: 20000
	}
});
