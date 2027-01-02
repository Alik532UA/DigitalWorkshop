<script lang="ts">
	import { onDestroy } from 'svelte';
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import type { Path } from '$app/types';
	import { getLanguage } from '#lib/i18n/LanguageState.svelte.ts';
	import { BETA_TABS, BETA_UI, type BetaCheck, type Localized } from '#lib/data/betaChecklist.ts';
	import {
		BetaChecklistState,
		COVERAGE_ORDER
	} from '#lib/controllers/BetaChecklistState.svelte.ts';
	import BetaCheckItem from '#lib/components/beta/BetaCheckItem.svelte';
	import BetaReport from '#lib/components/beta/BetaReport.svelte';

	/**
	 * Сторінка чеклиста бета-тестування (BETA-CHECKLIST-v8).
	 *
	 * Службова: немає в меню, немає в sitemap, `noindex, nofollow`, без `Disallow` у
	 * robots.txt (BETA-NOINDEX-OVER-DISALLOW), без canonical і без hreflang. Перелік прихованих маршрутів —
	 * один, у `src/lib/i18n/routing.ts`; SEO-компонент читає його звідти, а
	 * `npm run check:build` перевіряє в ЗІБРАНОМУ HTML протилежне до звичайної
	 * сторінки (§ 5.5).
	 *
	 * Прихованість тут рівно настільки, наскільки вона можлива: статичний сайт із
	 * відкритого репозиторію таємниці не тримає, і довжина шляху додає до захисту
	 * приблизно нічого. Адреса працює завжди, її дають посиланням тому, хто
	 * згодився допомогти.
	 *
	 * У розмітці немає жодного українського рядка, і це не випадково: увесь текст
	 * приходить із `#lib/data/betaChecklist`. Так вимагає `src/i18n-canon.test.ts`
	 * — у маршруті зашитий рядок означав би 41 мову без перекладу.
	 */
	const state = new BetaChecklistState();
	const language = getLanguage();

	function selectTab(id: string) {
		state.activeTab = id;
		if (typeof window !== 'undefined') {
			const url = new URL(window.location.href);
			url.searchParams.set('tab', id);
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- поточний URL разом із базою та іншими параметрами
			void goto(url.toString(), { shallow: true, replace: true });
		}
	}

	$effect(() => {
		if (typeof window !== 'undefined') {
			const param = new URL(window.location.href).searchParams.get('tab');
			if (param && BETA_TABS.some((t) => t.id === param)) {
				state.activeTab = param;
			}
		}
	});

	// Контролер тримає таймер підпису «скопійовано». Без цього рядка він
	// переживає сторінку: піти з чеклиста одразу після копіювання — звичайний
	// шлях (PERFORMANCE-v8 § 6).
	onDestroy(() => state.dispose());

	/**
	 * Дві мови в даних; решта 40 мов бачить англійський текст (§ 2.4).
	 *
	 * І саме тому тут потрібна ВЛАСНА кнопка мови (§ 8.3, `BETA-OWN-LANG-BTN`).
	 * Мов інтерфейсу сорок дві, мов чеклиста дві — і з цього виходив тупик,
	 * якого не видно з даних: людина, чий сайт відкрився мальтійською, бачила
	 * чеклист англійською й НЕ МАЛА ЧИМ перемкнути його на українську. Мовний
	 * перемикач сайту дає їй сорок дві мови інтерфейсу, а чеклист розуміє дві.
	 *
	 * `null` означає «як на сайті»: доки кнопку не натиснули, поведінка та сама,
	 * що була, і адреса сторінки не змінюється ніколи.
	 */
	const isUk = $derived(
		state.checklistLanguage ? state.checklistLanguage === 'uk' : language.current === 'uk'
	);

	const pick = (text: Localized) => (isUk ? text.uk : text.en);
	const activeChecks = $derived(state.checksOf(state.activeTab));
	const activeTabTitle = $derived(
		BETA_TABS.find((tab) => tab.id === state.activeTab)?.title ?? { uk: '', en: '' }
	);

	/** Рівні малюються лише там, де вони непорожні. */
	const byLevel = $derived(
		COVERAGE_ORDER.map((coverage) => ({
			coverage,
			items: activeChecks.filter((check) => check.coverage === coverage)
		})).filter(({ items }) => items.length > 0)
	);

	/**
	 * Номер, який бачить людина, малюється з ПОЗИЦІЇ, а не з `id` (§ 2.2).
	 * Вписаний у текст, він розійшовся б із позицією на першій же вставці — і
	 * знадобилося б окреме правило «номер мусить збігатися з позицією».
	 */
	const numberOf = (check: BetaCheck) => activeChecks.indexOf(check) + 1;

	/**
	 * Екрани вкладки — посиланнями (§ 8.4).
	 *
	 * Перелік той самий, який читає інваріант § 5.1 «кожен маршрут заявлений рівно
	 * однією вкладкою», тобто він не може розійтися з дійсністю непоміченим.
	 * Окремий список «корисних посилань» поповнити забувають; цей — ні, без нього
	 * не збереться перевірка.
	 *
	 * `[[lang=lang]]` — корінь: у мові за замовчуванням сегмента немає, а решту
	 * мов вибирають перемикачем, тож вести тестувальника на `/en/` зі сторінки,
	 * відкритої українською, було б підміною.
	 *
	 * Адреса через `resolve()`, а не склеюванням із `base`: він типізований проти
	 * переліку реальних маршрутів, тож помилка стає помилкою компіляції, а не
	 * мовчазним 404. Заразом це не додає боргу `no-navigation-without-resolve`,
	 * який у цьому проєкті лише спадає (`src/eslint-baseline.test.ts`).
	 */
	const ROOT_ROUTE = '[[lang=lang]]';
	const HOME = resolve('/[[lang=lang]]', {});

	const screensOf = (routes: readonly string[]) =>
		routes.map((route) => ({
			route,
			isRoot: route === ROOT_ROUTE,
			// Назва — з того самого маршруту, а не з третього списку: корінь має
			// власний підпис, решта маршрутів названі самі собою й читаються.
			label: route === ROOT_ROUTE ? pick(BETA_UI.screenHome) : route,
			// Локатор — лише kebab-case ASCII (TESTID-AND-NAMING-v9 § 1.2): у
			// маршруті кореня є дужки й знак рівності, які в назві неприпустимі.
			slug: route === ROOT_ROUTE ? 'home' : route.replace(/[^a-z0-9]+/gi, '-').toLowerCase()
		}));

	const screens = $derived(
		screensOf(BETA_TABS.find((tab) => tab.id === state.activeTab)?.routes ?? [])
	);
</script>

<svelte:head>
	<title>{pick(BETA_UI.pageTitle)} — DigitalWorkshop</title>
</svelte:head>

<main class="beta-page">
	<header class="beta-header">
		<!--
			Вихід зі сторінки (§ 8.4): тестувальник приходить за прямим посиланням,
			у нього немає ні історії, ні пункта меню — сторінки немає в меню за § 4.
		-->
		<a class="beta-back" href={HOME} data-testid="beta-home-link">← {pick(BETA_UI.backHome)}</a>

		<h1>{pick(BETA_UI.pageTitle)}</h1>
		<p class="beta-intro">{pick(BETA_UI.intro)}</p>

		<div class="beta-meta">
			<span class="beta-version" data-testid="beta-version-text">
				{pick(BETA_UI.build)}
				{state.version}
			</span>
			<button
				type="button"
				class="beta-lang"
				onclick={() => (state.checklistLanguage = isUk ? 'en' : 'uk')}
				data-testid="beta-lang-btn"
			>
				{pick(BETA_UI.langSwitch)}
			</button>

			<span class="beta-progress" data-testid="beta-progress-value">
				{pick(BETA_UI.marked)}
				{state.progress.done} / {state.progress.total}
			</span>
			{#if state.staleCount > 0}
				<span class="beta-stale" data-testid="beta-stale-count">
					{pick(BETA_UI.staleCount).replace('{n}', String(state.staleCount))}
				</span>
			{/if}
		</div>
	</header>

	<nav class="beta-tabs" aria-label={pick(BETA_UI.sections)}>
		{#each BETA_TABS as tab (tab.id)}
			{@const progress = state.progressOf(tab.id)}
			<button
				class="beta-tab"
				class:active={state.activeTab === tab.id}
				aria-pressed={state.activeTab === tab.id}
				onclick={() => selectTab(tab.id)}
				data-testid="beta-tab-{tab.id}-btn"
			>
				{pick(tab.title)}
				<span class="beta-tab-count" data-testid="beta-tab-{tab.id}-progress-text">
					{progress.done}/{progress.total}
				</span>
			</button>
		{/each}
	</nav>

	<h2 class="beta-tab-title">{pick(activeTabTitle)}</h2>

	{#if screens.length > 0}
		<p class="beta-screens" data-sveltekit-preload-data="off">
			<span>{pick(BETA_UI.screens)}</span>
			{#each screens as screen (screen.route)}
				<!--
					`resolve()` стоїть у самому атрибуті, а не приїжджає змінною: правило
					`no-navigation-without-resolve` перевіряє ВИРАЗ, тож заздалегідь
					обчислений рядок воно рахує за склеєну адресу й борг зростає. Заразом
					тут видно, що обидва маршрути звіряються з реальним переліком на етапі
					компіляції.
				-->
				<!--
					АДРЕСА БЕРЕТЬСЯ З МАРШРУТУ, А НЕ ВПИСУЄТЬСЯ ЛІТЕРАЛОМ (§ 8.4).

					Доти тут стояло `screen.isRoot ? HOME : resolve('/2026-04')` —
					і працювало рівно тому, що не-кореневий маршрут у проєкті
					ОДИН. Другий зробив би всі посилання однаковими, і жодна
					перевірка цього не побачила б: перелік екранів звірявся з
					маршрутами, а самі адреси — ні з чим. Канон називає цей
					випадок прямо: підставляти «перший, що трапиться» не можна.

					`resolve()` стоїть ПРЯМО в атрибуті, бо правило
					`svelte/no-navigation-without-resolve` дивиться на сам
					атрибут: виклик, схований у помічник, для нього не існує, а
					борг за цим правилом у проєкті лише спадає.

					Приведення типу потрібне тому, що `tab.routes` оголошені як
					`readonly string[]`; перевіряє ці рядки інваріант § 5.1,
					який звіряє їх із деревом `src/routes`, а не компілятор.
				-->
				<a
					class="beta-screen"
					href={screen.isRoot ? HOME : resolve(`/${screen.route}` as Path)}
					data-testid="beta-screen-{screen.slug}-link"
				>
					{screen.label}
				</a>
			{/each}
		</p>
	{/if}

	{#if byLevel.length === 0}
		<p class="beta-empty" data-testid="beta-empty-text">{pick(BETA_UI.emptyTab)}</p>
	{/if}

	{#each byLevel as { coverage, items } (coverage)}
		<section class="beta-level" data-testid="beta-level-{coverage}-section">
			<h3 class="beta-level-title">
				{pick(BETA_UI.levelTitle[coverage])}
				<!-- Скільки пунктів у блоці — видно до того, як у нього заходити (§ 8.7). -->
				<span class="beta-level-count">{items.length}</span>
			</h3>
			<p class="beta-level-note">{pick(BETA_UI.levelNote[coverage])}</p>

			<ul class="beta-list">
				{#each items as check (check.id)}
					<BetaCheckItem {check} {state} {isUk} {pick} number={numberOf(check)} />
				{/each}
			</ul>
		</section>
	{/each}

	<BetaReport {state} {pick} language={language.current} />
</main>

<style>
	:global(html:has(.beta-page)),
	:global(body:has(.beta-page)) {
		-ms-overflow-style: auto !important;
		scrollbar-width: thin !important;
		scrollbar-color: var(--border-color) var(--bg-color) !important;
	}

	:global(html:has(.beta-page))::-webkit-scrollbar,
	:global(body:has(.beta-page))::-webkit-scrollbar {
		display: block !important;
		width: 8px !important;
	}

	:global(html:has(.beta-page))::-webkit-scrollbar-track,
	:global(body:has(.beta-page))::-webkit-scrollbar-track {
		background: var(--bg-color) !important;
	}

	:global(html:has(.beta-page))::-webkit-scrollbar-thumb,
	:global(body:has(.beta-page))::-webkit-scrollbar-thumb {
		background: var(--border-color) !important;
		border-radius: 4px !important;
	}

	:global(html:has(.beta-page))::-webkit-scrollbar-thumb:hover,
	:global(body:has(.beta-page))::-webkit-scrollbar-thumb:hover {
		background: var(--text-secondary) !important;
	}

	.beta-page {
		max-width: 60rem;
		margin: 0 auto;
		padding: clamp(1.5rem, 4vw, 3rem) clamp(1rem, 4vw, 2rem) 6rem;
		font-family: var(--font-main);
		color: var(--text-primary);
	}

	/* 44px — мінімальна сенсорна зона для інтерактивних елементів (ACCESSIBILITY-v9). */
	.beta-lang {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		min-width: 44px;
		padding: 0.35rem 0.85rem;
		border: 1px solid var(--border-color);
		border-radius: 999px;
		background: var(--card-bg);
		font: inherit;
		font-size: 0.9rem;
		color: var(--text-primary);
		text-decoration: none;
		cursor: pointer;
		transition: var(--transition);
		white-space: nowrap;
	}

	.beta-lang:hover {
		border-color: var(--text-secondary);
	}

	.beta-back {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-bottom: 0.5rem;
		color: var(--text-secondary);
		text-decoration: none;
	}

	.beta-back:hover {
		color: var(--text-primary);
		text-decoration: underline;
	}

	.beta-header h1 {
		margin: 0;
		font-size: clamp(1.6rem, 1.2rem + 1.5vw, 2.4rem);
		line-height: 1.2;
	}

	.beta-screens {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.5rem;
		margin: 1rem 0 0;
		font-size: 0.9rem;
		color: var(--text-secondary);
	}

	.beta-screen {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 44px;
		min-width: 44px;
		padding: 0 0.7rem;
		border: 1px solid var(--border-color);
		border-radius: 0.6rem;
		background: var(--card-bg);
		color: var(--text-primary);
		text-decoration: none;
	}

	.beta-screen:hover {
		border-color: var(--text-secondary);
	}

	.beta-intro {
		margin: 1rem 0 0;
		max-width: 46rem;
		line-height: 1.6;
		color: var(--text-secondary);
	}

	.beta-meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.6rem 1rem;
		margin-top: 1.25rem;
		font-size: 0.9rem;
		color: var(--text-secondary);
	}

	.beta-version,
	.beta-progress,
	.beta-stale {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 38px;
		padding: 0.35rem 0.85rem;
		border: 1px solid var(--border-color);
		border-radius: 999px;
		background: var(--card-bg);
		font-variant-numeric: tabular-nums;
		line-height: 1.2;
		white-space: nowrap;
	}

	.beta-empty {
		margin: 2rem 0 0;
		color: var(--text-secondary);
		font-style: italic;
	}

	.beta-tabs {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		margin: 2rem 0 0;
	}

	.beta-tab {
		display: inline-flex;
		align-items: center;
		gap: 0.5rem;
		/* 44px — мінімальна сенсорна зона (ACCESSIBILITY-v8 § 10.3). */
		min-height: 44px;
		padding: 0.5rem 1rem;
		border: 1px solid var(--border-color);
		border-radius: 999px;
		background: var(--card-bg);
		color: var(--text-primary);
		font: inherit;
		font-size: 0.95rem;
		cursor: pointer;
		transition: var(--transition);
	}

	.beta-tab:hover {
		border-color: var(--text-secondary);
	}

	/* Стан не лише кольором: рамка, її товщина й насиченість напису (§ 3.2). */
	.beta-tab.active {
		border-width: 2px;
		border-color: var(--text-primary);
		font-weight: 700;
	}

	.beta-tab-count {
		font-size: 0.8rem;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
	}

	.beta-tab-title {
		margin: 2rem 0 0;
		font-size: 1.3rem;
	}

	.beta-level {
		margin-top: 2rem;
		padding-top: 1.25rem;
		border-top: 1px solid var(--border-color);
	}

	.beta-level-title {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin: 0;
		font-size: 1.05rem;
	}

	.beta-level-count {
		padding: 0.05rem 0.45rem;
		border: 1px solid var(--border-color);
		border-radius: 999px;
		font-size: 0.8rem;
		font-weight: 400;
		color: var(--text-secondary);
		font-variant-numeric: tabular-nums;
	}

	.beta-level-note {
		margin: 0.35rem 0 0;
		font-size: 0.9rem;
		color: var(--text-secondary);
	}

	.beta-list {
		list-style: none;
		margin: 1.25rem 0 0;
		padding: 0;
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}

	/*
	 * Кільце фокуса — `--focus-ring`, а не `--accent-primary`: акцент ставить
	 * `+layout.svelte` інлайном лише там, де є вкладки розділів, тож тут змінна
	 * неоголошена, і `outline` став би невалідним на етапі обчислення — тобто
	 * зник би зовсім (UI-UX-v8 § 1.6).
	 */
	.beta-tab:focus-visible,
	.beta-back:focus-visible,
	.beta-screen:focus-visible {
		outline: 3px solid var(--focus-ring);
		outline-offset: 3px;
	}
</style>
