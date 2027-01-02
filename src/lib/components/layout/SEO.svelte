<script lang="ts">
	import { getLanguage, translations } from '#lib/i18n/LanguageState.svelte.ts';
	import { page } from '$app/state';
	import {
		INDEXED_LANGUAGES,
		bcp47,
		isHiddenRoute,
		isIndexed,
		langUrl
	} from '#lib/i18n/routing.ts';
	import { jsonLdScript } from '#lib/security/jsonLd.ts';

	// Spelled out rather than taken from page.url / $app/paths: these tags are
	// read out of the prerendered HTML, where page.url.origin is SvelteKit's
	// "sveltekit-prerender" placeholder, and `base` resolves to a relative "."
	// that cannot be glued onto an absolute origin. Custom domain (CUSTOM-DOMAIN-v11).
	const SITE_ORIGIN = 'https://digitalworkshop.pp.ua';
	const SITE_BASE = '';

	const language = getLanguage();
	let t = $derived(translations[language.current]);

	// hero.greeting carries [[…]] placeholders that the hero renders as buttons.
	// Left alone they show up literally in the page title and in every link
	// preview. Matching any key rather than a fixed list on purpose: uk.ts also
	// carries [[promo]], which a website/apps/games-only pattern missed.
	let headline = $derived(
		t.hero.greeting
			.replace(/\[\[([a-z_]+)\]\]/g, (_, key: string) => {
				const buttons = t.hero.buttons as Record<string, string | undefined>;
				return buttons[key] ?? key;
			})
			.replace(/\s+/g, ' ')
			.trim()
	);

	// t.title[0] is the short role label ("Web Developer"); the full greeting
	// runs past 200 characters in some languages, and search engines cut titles
	// off around 60. The long form goes in the description instead, where
	// truncation is expected and harmless.
	let pageTitle = $derived(`DigitalWorkshop — ${t.title[0]} | Alik (Odesa, UA)`);
	let description = $derived(`Alik Zapolnov (alik532ua, Odesa, UA) — ${headline}`);
	let imageUrl = $derived(`${SITE_ORIGIN}${SITE_BASE}/images/profile.jpg`);
	// Each language has its own address now. Ukrainian resolves at both the
	// bare path and /uk/, and langUrl returns the bare one for it, so the
	// explicit address defers to it instead of competing with it. The archive
	// route is not a language page, so it keeps its own path.
	let canonical = $derived(
		page.data.language
			? langUrl(SITE_ORIGIN, language.current)
			: `${SITE_ORIGIN}${page.url.pathname}`
	);

	// Only the reviewed languages are offered to search engines. The rest are
	// unreviewed machine translation: addressable and shareable, but kept out
	// of the index rather than risking the domain being judged on pages nobody
	// has read.
	// The archive is a snapshot of the previous design, kept for reference and
	// unreachable from the app. Indexed, it would compete in search with the
	// current site under near-identical wording.
	let isArchive = $derived(page.url.pathname.includes('/2026-04'));
	// Прихована сторінка (чеклист бета-тестування) — свій випадок, не архів:
	// архів має canonical на себе, а ця не має його взагалі, бо не є версією
	// жодного вмісту (BETA-CHECKLIST-v8 § 4.1). Перелік — у routing.ts.
	let isHidden = $derived(isHiddenRoute(page.url.pathname));
	let indexable = $derived(!isArchive && !isHidden && isIndexed(language.current));

	// Structured data: this site sells web development, so describe the service
	// rather than leaving search engines to infer it from prose.
	let serviceData = $derived({
		'@context': 'https://schema.org',
		'@type': 'ProfessionalService',
		name: 'DigitalWorkshop',
		alternateName: ['DigitalWorkshop UA', 'Alik DigitalWorkshop', 'Alik IT Odesa'],
		description,
		url: canonical,
		image: imageUrl,
		areaServed: 'UA',
		provider: {
			'@type': 'Person',
			name: 'Alik Zapolnov',
			alternateName: ['Alik', 'alik532', 'alik532ua', 'alikcv', 'Alik IT'],
			jobTitle: 'Web Developer',
			url: 'https://alikcv.pp.ua/',
			sameAs: [
				'https://github.com/Alik532UA',
				'https://linkedin.com/in/alik-qa-engineer',
				'https://t.me/alik532',
				'https://alikcv.pp.ua/'
			]
		},
		address: {
			'@type': 'PostalAddress',
			addressLocality: 'Odesa',
			addressCountry: 'UA'
		},
		knowsAbout: [
			'IT',
			'SvelteKit',
			'Svelte',
			'TypeScript',
			'Web Development',
			'PWA',
			'Game Development'
		],
		sameAs: ['https://github.com/Alik532UA', 'https://t.me/alik532', 'https://alikcv.pp.ua/']
	});
</script>

<svelte:head>
	<title>{pageTitle}</title>
	<meta name="description" content={description} />
	<meta name="author" content="Alik Zapolnov" />
	<!-- Прихована сторінка не отримує ні canonical, ні hreflang: canonical
         оголошує «це головна адреса ЦЬОГО вмісту», а hreflang — «ось той самий
         вміст іншою мовою». Для службової сторінки обидва твердження неправдиві,
         і саме через canonical вона потрапила б у sitemap, який будується з
         проіндексованих адрес (BETA-CHECKLIST-v8 § 4.1). Решта мета-тегів
         лишається — інакше сторінка перестала б перевірятися на порожнє тіло й
         на title, і найслабше покритою стала б саме та, якою користуються
         тестувальники (§ 5.5). -->
	{#if !isHidden}
		<link rel="canonical" href={canonical} />
	{/if}
	{#if !indexable}
		<!-- `nofollow` лише для прихованої: на ній є посилання на головну, і
             йти за ним кравлеру нема потреби. Архів і невичитані мови лишаються
             `follow` — їхні посилання ведуть на сторінки, які індексуються. -->
		<meta name="robots" content={isHidden ? 'noindex, nofollow' : 'noindex, follow'} />
	{:else}
		<meta
			name="robots"
			content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1"
		/>
	{/if}

	<!-- Alternates for the reviewed languages only, so search engines are not
         pointed at pages this site asks them not to index. -->
	{#if !isHidden}
		{#each INDEXED_LANGUAGES as alt (alt)}
			<link rel="alternate" hreflang={bcp47(alt)} href={langUrl(SITE_ORIGIN, alt)} />
		{/each}
		<link rel="alternate" hreflang="x-default" href={langUrl(SITE_ORIGIN, 'uk')} />
	{/if}

	<!-- Open Graph / Facebook -->
	<meta property="og:type" content="website" />
	<meta property="og:url" content={canonical} />
	<meta property="og:title" content={pageTitle} />
	<meta property="og:description" content={description} />
	<meta property="og:image" content={imageUrl} />

	<!-- Twitter -->
	<meta property="twitter:card" content="summary_large_image" />
	<meta property="twitter:url" content={canonical} />
	<meta property="twitter:title" content={pageTitle} />
	<meta property="twitter:description" content={description} />
	<meta property="twitter:image" content={imageUrl} />

	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html jsonLdScript(serviceData)}
</svelte:head>
