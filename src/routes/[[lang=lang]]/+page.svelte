<script lang="ts">
	import { asset, resolve } from '$app/paths';
	import { goto } from '$app/navigation';
	import { untrack, onMount } from 'svelte';
	import { browser } from '$app/env';
	import squircleUrl from '#lib/assets/squircle.svg';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';
	import { fly, fade } from 'svelte/transition';
	import { cubicOut, backIn } from 'svelte/easing';
	import { ExternalLink } from '@lucide/svelte';
	import { config } from '#lib/config.ts';
	import ContactDropdown from '#lib/components/ui/ContactDropdown.svelte';

	import { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { getTheme } from '#lib/controllers/UiState.svelte.ts';
	import { AudioState } from '#lib/controllers/AudioState.svelte.ts';
	import { ClockState } from '#lib/controllers/ClockState.svelte.ts';

	import TopControls from '#lib/components/sea/TopControls.svelte';
	import HeroIdentity from '#lib/components/sea/HeroIdentity.svelte';
	import LeftCarousel from '#lib/components/sea/LeftCarousel.svelte';
	import MobileProjectsGallery from '#lib/components/sea/MobileProjectsGallery.svelte';
	import SeaBackdrop from '#lib/components/sea/SeaBackdrop.svelte';

	import iconMessage from '#lib/assets/tabler/message.svg?raw';
	import iconArrowUp from '#lib/assets/tabler/arrow-big-up.svg?raw';
	import iconArrowDown from '#lib/assets/tabler/arrow-big-down.svg?raw';
	import { sanitizeSvg, sanitizeHtml } from '#lib/security/sanitize.ts';

	const state = new SeaPageState();
	const slot1Label = $derived(state.currentIndex > 0 ? 'Previous slide' : 'Previous tab');
	const slot2Label = $derived(
		state.currentIndex < state.totalSlides - 1 ? 'Next slide' : 'Next tab'
	);
	const audioState = new AudioState();
	const clockState = new ClockState();

	// Resolve the language state once, during init. `t.current` calls getContext(),
	// which Svelte forbids outside component initialisation (e.g. inside event handlers).
	const langState = t.current;
	/*
	 * Тема беруться з контексту ТУТ, під час ініціалізації: `getContext()`
	 * заборонений поза нею, тож викликати його в обробнику клавіші не можна —
	 * рівно з тієї причини, що вже описана вище для `langState`.
	 */
	const themeState = getTheme();
	/**
	 * `L` ВІДКРИВАЄ панель мов, а не перемикає мову по колу.
	 *
	 * Доти вона крутила `uk → en → ja → uk`, і це було неправильно з двох причин.
	 * По-перше, мов на сайті сорок із гаком, а по колу проходили три — тобто клавіша
	 * робила щось інше, ніж кнопка з тим самим значком. По-друге, зміна мови тут — це
	 * навігація: щоб дійти до потрібної, людина проходила через дві чужі сторінки.
	 *
	 * Тепер це те саме, що в `CV`: клавіша відкриває список із пошуком, і людина
	 * набирає назву мови (HOTKEYS-v8 § 1.1 — `L` «змінює АБО відкриває панель»).
	 * Перемикач, а не «відкрити»: інакше клавіша, якою панель відкрили, не змогла б
	 * її закрити.
	 */
	const toggleLanguageMenu = () => {
		state.isLangMenuOpen = !state.isLangMenuOpen;
	};

	let audioRef: HTMLAudioElement;

	// The promo tab only exists in Ukrainian. Send the visitor to the sites tab
	// rather than the anchor: teatralo4ka and as5 are listed there too, so the
	// cards under the cursor stay the same and only the offer itself drops away.
	$effect(() => {
		const lang = langState.current;
		untrack(() => {
			if (lang !== 'uk' && state.currentTab === 'promo') {
				state.setTab('website');
			}
		});
	});

	// URL sync effect
	$effect(() => {
		const tab = state.currentTab;
		const idx = state.currentIndex;
		const clock = clockState.isActive;
		const gallery = state.isMobile && state.isGalleryOpen;

		untrack(() => {
			if (state.isInitializingUrl) {
				state.isInitializingUrl = false;
				return;
			}
			const url = new URL(window.location.href);
			url.searchParams.set('tab', tab);
			if (idx > 0) url.searchParams.set('slide', idx.toString());
			else url.searchParams.delete('slide');
			if (clock) url.searchParams.set('clock', '1');
			else url.searchParams.delete('clock');
			if (gallery) url.searchParams.set('gallery', '1');
			else url.searchParams.delete('gallery');
			// eslint-disable-next-line svelte/no-navigation-without-resolve -- повний URL із window.location.href разом із базовим шляхом
			goto(url.toString(), { replace: true, reset: false });
		});
	});

	// Interaction effect
	$effect(() => {
		state.handleMove();
		return () => {
			if (state.mouseTimeout) clearTimeout(state.mouseTimeout);
		};
	});

	onMount(() => {
		const params = new URLSearchParams(window.location.search);
		const initialTab = params.get('tab');
		if (initialTab && state.tabsList.includes(initialTab)) state.currentTab = initialTab;

		const initialSlide = parseInt(params.get('slide') || '0', 10);
		if (!isNaN(initialSlide) && initialSlide > 0) state.currentIndex = initialSlide;

		const initialClock = params.get('clock');
		if (initialClock === '1' || initialClock === 'true') clockState.isActive = true;

		const initialGallery = params.get('gallery');
		if (initialGallery === '1' || initialGallery === 'true') state.isGalleryOpen = true;

		const mediaQuery = window.matchMedia('(max-width: 768px)');
		state.isMobile = mediaQuery.matches;
		const handler = (e: MediaQueryListEvent) => {
			state.isMobile = e.matches;
		};
		mediaQuery.addEventListener('change', handler);

		const onPopState = () => {
			const p = new URLSearchParams(window.location.search);
			state.isGalleryOpen =
				(p.get('gallery') === '1' || p.get('gallery') === 'true') && state.isMobile;
		};
		window.addEventListener('popstate', onPopState);

		state.isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;

		// PERFORMANCE-v8, анти-патерни (HIGH): підписки без знімання тут не було
		// зовсім. Ця сторінка — маршрут, а не сингтон: перехід на /2026-04/ і назад
		// розбирає компонент і збирає новий, тож кожен такий прохід додавав ще
		// одного слухача, який пише в `state` уже НЕІСНУЮЧОЇ сторінки. Симптом
		// накопичується поступово й на перезавантаженні зникає — тобто в браузері
		// його майже не побачити.
		return () => {
			mediaQuery.removeEventListener('change', handler);
			window.removeEventListener('popstate', onPopState);
		};
	});

	function fitCard(node: HTMLElement, _dep?: unknown) {
		const check = () => {
			if (!state.isMobile && window.innerWidth > 768) {
				node.style.removeProperty('--card-scale');
				return;
			}
			node.style.setProperty('--card-scale', '1');
			const h = node.offsetHeight,
				winH = window.innerHeight,
				max = Math.min(winH * 0.85, winH - 160);
			if (h > max && h > 0) {
				let s = Math.max(0.65, Math.min(1, max / h));
				node.style.setProperty('--card-scale', s.toFixed(3));
				if (node.offsetHeight > max) {
					s = Math.max(0.62, Math.min(s, s * (max / node.offsetHeight)));
					node.style.setProperty('--card-scale', s.toFixed(3));
				}
			}
		};
		requestAnimationFrame(check);
		window.addEventListener('resize', check, { passive: true });
		if (document.fonts) document.fonts.ready.then(check);
		return {
			update() {
				requestAnimationFrame(check);
			},
			destroy() {
				window.removeEventListener('resize', check);
			}
		};
	}
</script>

<svelte:window
	bind:innerHeight={state.windowHeight}
	bind:innerWidth={state.windowWidth}
	onblur={() => audioState.onWindowBlur()}
	onfocus={() => audioState.onWindowFocus()}
	onfullscreenchange={() => (state.isFullscreen = !!document.fullscreenElement)}
	onkeydown={(e) => {
		state.handleMove();
		state.handleKeyDown(e, {
			toggleAudio: () => audioState.toggle(),
			toggleClock: () => clockState.toggle(),
			toggleLanguageMenu,
			// `T` — тема, як у решті проєктів (HOTKEYS-v8 § 1.1). Доти цієї
			// клавіші тут не було, а `T` перемикав мову.
			toggleTheme: () => void themeState.toggle(),
			openTelegram: () => window.open(config.telegramUrl, '_blank')
		});
	}}
	onmousemove={(e) => state.handleMove(e)}
	ontouchmove={(e) => state.handleMove(e)}
	onmousedown={(e) => {
		state.handleMove(e);
		state.handleTouchStart(e);
	}}
	onmouseup={(e) => state.handleTouchEnd(e)}
	onclick={(e) => state.handleMove(e)}
	ontouchstart={(e) => {
		state.handleMove(e);
		state.handleTouchStart(e);
	}}
	ontouchend={(e) => state.handleTouchEnd(e)}
	onwheel={(e) => {
		state.handleMove(e);
		state.handleWheel(e, (deltaY) => audioState.adjustVolumeByWheel(deltaY));
	}}
	onmouseleave={() => (state.isMouseActive = false)}
/>

<div
	class="sea-container"
	class:clock-active={clockState.isActive}
	data-hovered-tab={state.hoveredTab || ''}
	class:lang-changing={langState.isChanging}
>
	<SeaBackdrop />

	{#if !state.isMobile}
		<LeftCarousel
			projects={state.projects}
			currentTab={state.currentTab}
			manualCarouselOffset={state.manualCarouselOffset.current}
			isCarouselPaused={state.isCarouselPaused}
			hoveredCarouselProject={state.hoveredCarouselProject}
			bind:carouselHalfHeight={state.carouselHalfHeight}
			clampedTooltipY={state.clampedTooltipY}
			bind:tooltipHeight={state.tooltipHeight}
			carouselAutoScrollDirection={state.carouselAutoScrollDirection}
			onCarouselWrapperEnter={() => state.handleCarouselWrapperEnter()}
			onCarouselWrapperLeave={() => state.handleCarouselWrapperLeave()}
			onCarouselItemEnter={(e, id) => state.handleCarouselItemEnter(e, id)}
			onTooltipEnter={() => state.handleTooltipEnter()}
			onTooltipLeave={() => state.handleTooltipLeave()}
		/>
	{:else}
		<MobileProjectsGallery
			isOpen={state.isGalleryOpen}
			projects={state.projects}
			onClose={() => state.closeGallery()}
			onToggle={() => state.toggleGallery()}
			onSelectProject={(tab) => {
				state.setTab(tab);
				state.closeGallery();
			}}
		/>
	{/if}

	<!-- Той самий фолбек, що й у відео, і з тієї самої причини: Ogg Vorbis
	     Safari не підтримував ніколи. Кнопка звуку на Apple мовчала завжди —
	     і мовчала ТИХО, бо `play()` на елементі без придатного джерела не
	     кидає, а лишає готовність на нулі. -->
	<audio
		bind:this={audioRef}
		loop
		bind:volume={audioState.volume}
		onplay={() => (audioState.isPlaying = true)}
		onpause={() => (audioState.isPlaying = false)}
		use:audioState.bindAudio={state.isMobile}
	>
		<source src={asset('audio/sea.ogg')} type="audio/ogg; codecs=vorbis" />

		<source src={asset('audio/sea.m4a')} type="audio/mp4; codecs=mp4a.40.2" />
	</audio>

	<TopControls
		isMouseActive={state.isMouseActive}
		isMobile={state.isMobile}
		isClockActive={clockState.isActive}
		isAudioPlaying={audioState.isPlaying}
		bind:audioVolume={audioState.volume}
		isFullscreen={state.isFullscreen}
		isIOS={state.isIOS}
		currentLanguage={langState.current}
		bind:isLangOpen={state.isLangMenuOpen}
		onToggleClock={() => clockState.toggle()}
		onSelectLanguage={(lang) => langState.set(lang)}
		onToggleClockFormat={() => clockState.toggleFormat()}
		onToggleAudio={() => audioState.toggle()}
		onToggleFullscreen={() => state.toggleFullscreen()}
		onVolumeInput={() => audioState.onSliderInput()}
	/>

	{#if clockState.isActive}
		{#await import('#lib/components/sea/ClockOverlay.svelte') then { default: ClockOverlay }}
			<ClockOverlay {clockState} />
		{/await}
	{/if}

	<div class="info-layout" role="presentation">
		<!-- Navigation arrows (Vertical on desktop, in header on mobile) -->
		<div
			class="slide-nav-arrows"
			class:gallery-open={state.isGalleryOpen}
			class:is-ios={state.isIOS}
		>
			<button
				class="slide-nav-arrow"
				class:arrow-up={state.currentIndex > 0}
				class:arrow-prev-tab={state.currentIndex === 0}
				class:inactive={!state.isMouseActive && !state.isMobile}
				onclick={() =>
					state.currentIndex > 0 ? state.goToSlide(state.currentIndex - 1) : state.prevTab()}
				aria-label={slot1Label}
				data-testid="sea-slide-prev-btn"
			>
				<span class="slide-nav-icon" class:rotate-tab={state.currentIndex === 0}>
					{@html sanitizeSvg(iconArrowUp)}
				</span>
			</button>

			<button
				class="slide-nav-arrow"
				class:arrow-down={state.currentIndex < state.totalSlides - 1}
				class:arrow-next-tab={state.currentIndex === state.totalSlides - 1}
				class:inactive={!state.isMouseActive && !state.isMobile}
				onclick={() =>
					state.currentIndex < state.totalSlides - 1
						? state.goToSlide(state.currentIndex + 1)
						: state.nextTab()}
				aria-label={slot2Label}
				data-testid="sea-slide-next-btn"
			>
				<span
					class="slide-nav-icon"
					class:rotate-tab={state.currentIndex === state.totalSlides - 1}
				>
					{@html sanitizeSvg(iconArrowDown)}
				</span>
			</button>
		</div>

		<!-- Slides track -->
		{#key state.currentTab}
			<div
				class="slides-track"
				style="transform: translateY(calc(-75dvh * {state.currentIndex}));"
				in:fly={{ x: state.slideDirection * 100, duration: 400, delay: 400, easing: cubicOut }}
				out:fly={{ x: state.slideDirection * -100, duration: 400, easing: backIn }}
			>
				{#if state.currentTab === 'anchor'}
					<!-- Slide 1: Hero -->
					<!-- Клік по слайду — ДОДАТКОВИЙ вказівниковий шлях, а не єдиний: слайди
					     перемикаються з клавіатури на рівні вікна (`handleKeyDown`) —
					     ArrowUp/Down, W/S, Space, а вкладки цифрами 1–5. Дублювати ту саму
					     навігацію ще й обробником на кожному слайді означало б два джерела
					     одного поводження. Обґрунтування обов'язкове поруч із ignore
					     (ACCESSIBILITY-v8, SVELTE-UI-v8, анти-патерни). -->
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
					<div
						class="slide-wrapper"
						class:active={state.currentIndex === 0}
						onclick={() => state.goToSlide(0)}
					>
						<div
							class="info-slide glass-panel info-block slide-hero"
							use:fitCard={langState.current}
						>
							<div class="photo-wrapper">
								<!-- Найбільше зображення першого екрана, тобто кандидат на LCP:
								     `eager` + висока пріоритетність, а не `lazy`
								     (PERFORMANCE-v8 § 3.1). `width`/`height` — щоб браузер знав
								     пропорції до завантаження; CSS (`100%`/`100%`) їх перекриває,
								     тож вигляд не змінюється. Ті самі атрибути вже стоять на цій
								     самій фотографії в архівному `HeroSection` — тут їх просто
								     не було. -->
								<img
									src={asset('images/profile.jpg')}
									alt="Alik"
									class="profile-photo"
									width="280"
									height="280"
									loading="eager"
									fetchpriority="high"
									decoding="async"
								/>
							</div>
							<!-- Делегування, а не власна інтерактивність: справжні цілі всередині —
							     `<button class="inline-badge">`, і Enter/Space на них дають звичайний
							     клік, який цей обробник і ловить сплиттям. Тобто клавіатура працює
							     через них, а не попри них. `onmouseover`/`onmouseout` лишаються
							     оформленням (підсвітка вкладки під курсором) і клавіатурного
							     відповідника не потребують. -->
							<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions, a11y_mouse_events_have_key_events -->
							<div
								class="hero-text"
								onclick={(e) => {
									const target = e.target as HTMLElement;
									if (target.tagName === 'BUTTON' && target.classList.contains('inline-badge')) {
										e.stopPropagation();
										const tabId = target.dataset.tab;
										if (tabId) {
											state.setTab(tabId);
										}
									}
								}}
								onmouseover={(e) => {
									const target = e.target as HTMLElement;
									if (target.tagName === 'BUTTON' && target.classList.contains('inline-badge')) {
										state.hoveredTab = target.dataset.tab || null;
									}
								}}
								onmouseout={(e) => {
									const target = e.target as HTMLElement;
									if (target.tagName === 'BUTTON' && target.classList.contains('inline-badge')) {
										state.hoveredTab = null;
									}
								}}
							>
								<p>
									{@html sanitizeHtml(state.formattedGreeting)}<br /><br />
									<span class="desktop-text">{t.hero.description_sea_desktop}</span>
									<span class="mobile-text">{t.hero.description_sea_mobile}</span>
								</p>
								<HeroIdentity />
								<ContactDropdown customStyle="margin-top: 2rem;">
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- зовнішнє посилання Telegram -->
									<a href={config.telegramUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="btn-primary project-btn glass"
										data-testid="sea-hero-cta-btn"
									>
										{t.footer.ask}
									</a>
								</ContactDropdown>
							</div>
						</div>
					</div>
				{:else}
					{@const tabData = t.tabs[state.currentTab as keyof typeof t.tabs]}

					<!-- Tab intro slide -->
					<!-- Клік по слайду — ДОДАТКОВИЙ вказівниковий шлях, а не єдиний: слайди
					     перемикаються з клавіатури на рівні вікна (`handleKeyDown`) —
					     ArrowUp/Down, W/S, Space, а вкладки цифрами 1–5. Дублювати ту саму
					     навігацію ще й обробником на кожному слайді означало б два джерела
					     одного поводження. Обґрунтування обов'язкове поруч із ignore
					     (ACCESSIBILITY-v8, SVELTE-UI-v8, анти-патерни). -->
					<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
					<div
						class="slide-wrapper"
						class:active={state.currentIndex === 0}
						onclick={() => state.goToSlide(0)}
					>
						<div
							class="info-slide glass-panel info-block slide-hero"
							use:fitCard={langState.current}
						>
							<div class="hero-text">
								<h2 class="tab-title">{tabData?.title}</h2>
								<p class="tab-intro">
									{@html sanitizeHtml(tabData?.intro.replace(/\n/g, '<br />') ?? '')}
								</p>
								<HeroIdentity />
								<ContactDropdown customStyle="margin-top: 2rem;">
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- зовнішнє посилання Telegram -->
									<a href={config.telegramUrl}
										target="_blank"
										rel="noopener noreferrer"
										class="btn-primary project-btn glass"
										data-testid="sea-tab-cta-btn"
									>
										{tabData?.cta}
									</a>
								</ContactDropdown>
							</div>
						</div>
					</div>

					<!-- Details slides (FAQ / Benefits) -->
					{#each state.activeChunks as chunk, i}
						<!-- Клік по слайду — ДОДАТКОВИЙ вказівниковий шлях, а не єдиний: слайди
						     перемикаються з клавіатури на рівні вікна (`handleKeyDown`) —
						     ArrowUp/Down, W/S, Space, а вкладки цифрами 1–5. Дублювати ту саму
						     навігацію ще й обробником на кожному слайді означало б два джерела
						     одного поводження. Обґрунтування обов'язкове поруч із ignore
						     (ACCESSIBILITY-v8, SVELTE-UI-v8, анти-патерни). -->
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
						<div
							class="slide-wrapper"
							class:active={state.currentIndex === i + 1}
							onclick={() => state.goToSlide(i + 1)}
						>
							<div class="chunk-content" use:fitCard={langState.current}>
								{#each chunk as item}
									<div class="info-slide glass-panel info-block content-item">
										<h3 class="item-title">{item.h || item.q}</h3>
										<div class="item-desc">
											{@html sanitizeHtml(state.parseMarkdown(item.p || item.a))}
										</div>
									</div>
								{/each}
							</div>
						</div>
					{/each}

					<!-- Project slides -->
					{#each state.activeProjects as p, i}
						{@const data = t.portfolio.projects[p.id as keyof typeof t.portfolio.projects]}
						{@const Icon = p.icon}
						<!-- Клік по слайду — ДОДАТКОВИЙ вказівниковий шлях, а не єдиний: слайди
						     перемикаються з клавіатури на рівні вікна (`handleKeyDown`) —
						     ArrowUp/Down, W/S, Space, а вкладки цифрами 1–5. Дублювати ту саму
						     навігацію ще й обробником на кожному слайді означало б два джерела
						     одного поводження. Обґрунтування обов'язкове поруч із ignore
						     (ACCESSIBILITY-v8, SVELTE-UI-v8, анти-патерни). -->
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
						<div
							class="slide-wrapper"
							class:active={state.currentIndex === state.activeChunks.length + 1 + i}
							onclick={() => state.goToSlide(state.activeChunks.length + 1 + i)}
						>
							<div
								class="info-slide glass-panel info-block slide-project"
								use:fitCard={langState.current}
							>
								<div class="project-img">
									<!-- Слайди проєктів зсунуті за межі екрана (`translateY` на
									     трек), тож на першому кадрі жодне з цих зображень не
									     видно: `lazy` тут не компроміс, а точний опис
									     (PERFORMANCE-v8, анти-патерни). -->
									<img
										src="{resolve('/[[lang=lang]]', {})}images/{p.img}"
										alt={data.title}
										class="img-{p.id}"
										loading="lazy"
										decoding="async"
									/>
									<span class="tech-badge">{data.tech}</span>
								</div>
								<div class="project-content">
									<div class="title-row">
										<Icon size={32} class="accent-icon" />
										<h3>{data.title}</h3>
									</div>
									<p class="project-desc">{data.description}</p>
									<p class="project-feature">
										<strong>{t.portfolio.featureLabel}</strong>
										{data.feature}
									</p>
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- зовнішній URL проєкту -->
									<a href={p.link}
										target="_blank"
										rel="noopener noreferrer"
										class="btn-primary project-btn glass"
									>
										{data.linkText}
										<ExternalLink size={20} />
									</a>
								</div>
							</div>
						</div>
					{/each}
				{/if}
			</div>
		{/key}
	</div>

	<div class="nav-controls-container">
		<div class="sidebar-icons" style="--total-tabs: {state.tabsList.length};">
			{#each state.tabIcons as tab, index}
				<div class="sidebar-item">
					{#if state.currentTab === tab.id && state.totalSlides > 1}
						<div
							class="slide-dots"
							transition:fade={{ duration: 200 }}
							style="--dot-size: {Math.max(3, 8 - state.totalSlides * 0.4)}px; --dot-gap: {Math.max(
								4,
								10 - state.totalSlides * 0.5
							)}px;"
						>
							{#each Array(state.totalSlides) as _, i}
								<button
									class="slide-dot"
									class:active={state.currentIndex === i}
									onclick={() => state.goToSlide(i)}
									aria-label="Go to slide {i + 1}"
									data-testid="sea-slide-dot-{i}-btn"
								></button>
							{/each}
						</div>
					{/if}
					<button
						class="glass-icon tab-btn"
						class:active={state.currentTab === tab.id}
						style="--mask-url: url({squircleUrl}); --animation-order: {index};"
						aria-label={tab.id}
						data-testid="sea-tab-{tab.id}-btn"
						onmouseenter={() => (state.hoveredTab = tab.id)}
						onmouseleave={() => (state.hoveredTab = null)}
						onclick={() => state.setTab(tab.id)}
					>
						{@html sanitizeSvg(tab.icon)}
					</button>
				</div>
			{/each}
		</div>

		<!-- Bottom right buttons -->
		<div class="bottom-right-controls">
			<ContactDropdown isIconMode={true}>
				<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- зовнішнє посилання Telegram -->
				<a href={config.telegramUrl}
					target="_blank"
					rel="noopener noreferrer"
					class="glass-icon"
					class:bg-blue={state.currentIndex > 0}
					data-testid="sea-contact-btn"
					style="--mask-url: url({squircleUrl});"
					aria-label="Contact via Telegram"
				>
					{@html sanitizeSvg(iconMessage)}
				</a>
			</ContactDropdown>
		</div>
	</div>
</div>

<style>
	/* Вимикаємо глобальний блюр при зміні мови для цієї сторінки */
	:global(.theme-transition-overlay) {
		display: none !important;
	}

	.sea-container {
		position: fixed;
		top: 0;
		left: 0;
		width: 100vw;
		height: 100dvh;
		z-index: 10000;
		background-color: black;

		/*
		 * Базовий колір тексту для ВСЬОГО, що лежить над відео.
		 *
		 * Без нього спадковим коренем лишався `body { color: var(--text-primary) }`
		 * з `app.css` — тобто `light-dark(#1d1d1f, #f5f5f5)`. Будь-який елемент
		 * тут, який забув оголосити свій колір, отримував у СВІТЛІЙ темі майже
		 * чорний текст на морі. Один такий уже був: `.project-desc`.
		 *
		 * Це не дублювання: кожен видимий елемент над відео колір оголошує сам
		 * (заміряно — токенів теми в цьому піддереві немає жодного), тож рядок
		 * нічого не перефарбовує. Він прибирає САМУ МОЖЛИВІСТЬ падіння на тему
		 * там, де тла теми не видно взагалі.
		 */
		color: white;
		overflow: hidden;
		user-select: none;
		/* Повністю вимикаємо можливість клікнути по відео (навіть праву кнопку миші) */
		pointer-events: none;

		/* Перевизначаємо акцентний колір суто для сторінки моря (океанський синій) */
		--accent-primary: #0284c7;
	}

	/* Clock mode: all UI flies away (direction per breakpoint below), clock flies in from the top */
	.sea-container.clock-active .info-layout,
	.sea-container.clock-active .sidebar-icons,
	.sea-container.clock-active .bottom-right-controls,
	.sea-container.clock-active .nav-controls-container,
	.sea-container.clock-active :global(.left-carousel-wrapper),
	.sea-container.clock-active :global(.carousel-tooltip) {
		opacity: 0;
		pointer-events: none;
	}

	/* Disable blur animation on the main page while the clock is active.
	   When the clock closes, this rule is removed, causing the browser to natively restart the blurIn animation 
	   (which has a 0.8s delay, perfectly hiding the transform bug and then smoothly building up the blur). */
	.sea-container.clock-active .info-block::before {
		animation: none !important;
	}

	/* Desktop: side panels slide out sideways (right-hand UI right, carousel left) */
	@media (min-width: 769px) {
		.sea-container.clock-active .info-layout {
			transform: translateX(120%);
		}

		.sea-container.clock-active .sidebar-icons {
			transform: translate(120%, -50%);
		}

		.sea-container.clock-active .bottom-right-controls {
			transform: translateX(120%);
		}

		.sea-container.clock-active :global(.left-carousel-wrapper) {
			transform: translateX(-120%);
		}
	}

	.info-layout {
		position: absolute;
		right: calc(9rem - 60px);
		top: 0;
		height: 100dvh;
		width: calc(100vw - 12rem + 120px);
		max-width: 680px; /* Було 800px (-15%) */
		overflow: hidden; /* Вимикаємо нативний скрол */
		pointer-events: auto;
		box-sizing: border-box;
		touch-action: none; /* Забороняємо нативний скрол пальцем, щоб працювали наші свайпи */
		transition:
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.45s ease;
	}

	.slides-track {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		position: absolute;
		top: 0;
		left: 0;
		/* Відступ зверху і знизу, щоб ідеально центрувати слайд 75dvh у контейнері 100dvh */
		padding: 12.5dvh 0;
		/* Плавна і кінематографічна анімація на 1.2 секунд (1200ms) */
		transition: transform 1.2s cubic-bezier(0.25, 1, 0.5, 1);
	}

	.slide-wrapper {
		width: 100%;
		height: 75dvh; /* Менша висота для слайдів */
		flex-shrink: 0;
		position: relative; /* Додано для абсолютного позиціонування */
		box-sizing: border-box;

		/* Візуальне зменшення неактивних слайдів */
		transition:
			transform 0.8s cubic-bezier(0.25, 1, 0.5, 1),
			opacity 0.8s ease,
			filter 0.8s ease;
		transform: scale(0.9); /* Збільшили з 0.85 до 0.9 щоб більше стирчали */
		opacity: 0.4;
		filter: blur(2px);
		cursor: pointer; /* Вказує що на них можна клікнути */
	}

	/* Абсолютне позиціонування для динамічного вирівнювання висоти карток */
	.slide-wrapper > .info-slide,
	.slide-wrapper > .chunk-content {
		position: absolute;
		left: 50%;
		width: calc(100% - 20px);
		max-width: 510px; /* Було 600px */

		/* За замовчуванням (наступні слайди): притискаємо до верху (з відступом 40px) */
		top: 40px;
		transform: translate(-50%, 0);

		transition:
			top 0.8s cubic-bezier(0.25, 1, 0.5, 1),
			transform 0.8s cubic-bezier(0.25, 1, 0.5, 1);
	}

	/* Активний слайд: по центру */
	.slide-wrapper.active > .info-slide,
	.slide-wrapper.active > .chunk-content {
		top: 50%;
		transform: translate(-50%, -50%);
	}

	/* Попередні слайди (перед активним): притискаємо до низу (з відступом 40px) */
	.slide-wrapper:has(~ .slide-wrapper.active) > .info-slide,
	.slide-wrapper:has(~ .slide-wrapper.active) > .chunk-content {
		top: calc(100% - 40px);
		transform: translate(-50%, -100%);
	}

	/* Вимикаємо кліки всередині неактивних слайдів (щоб лінки не натискались випадково) */
	.slide-wrapper:not(.active) .info-slide {
		pointer-events: none;
	}

	.slide-wrapper.active {
		transform: scale(1);
		opacity: 1;
		filter: none; /* Забираємо filter повністю, щоб запрацював backdrop-filter */
		cursor: default;
		pointer-events: auto; /* Вмикаємо кліки для активного слайду */
		transition:
			transform 0.8s cubic-bezier(0.25, 1, 0.5, 1),
			opacity 0.8s ease; /* Прибираємо filter з транзиції, щоб він вимикався миттєво */
	}

	.info-slide {
		width: 100%;
		max-width: 510px; /* Було 600px */
	}

	/* Анімація для блюру, щоб вона спрацьовувала і при гортанні слайдів, і при зміні вкладок (монтуванні) */
	@keyframes blurIn {
		0% {
			backdrop-filter: blur(0px);
			-webkit-backdrop-filter: blur(0px);
		}
		100% {
			backdrop-filter: blur(20px);
			-webkit-backdrop-filter: blur(20px);
		}
	}

	.slide-wrapper.active .info-block {
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);

		/* Фон з'являється одразу (без затримки) */
		transition: box-shadow 0.4s ease;
	}

	.slide-wrapper.active .info-block::before {
		backdrop-filter: blur(20px);
		-webkit-backdrop-filter: blur(20px);
		background: rgba(0, 0, 0, 0.25);

		/* Використовуємо animation замість transition для блюру, щоб воно працювало при монтуванні (зміна вкладки) */
		animation: blurIn 5s ease 0.8s backwards;

		/* Фон з'являється одразу (без затримки) */
		transition: background 0.4s ease;
	}

	.info-block {
		border-radius: 20px; /* Було 24px */
		padding: 2.1rem; /* Було 2.5rem */
		flex-shrink: 0;
		display: flex;
		flex-direction: column;
		gap: 17px; /* Було 20px */
		position: relative; /* контейнер для ::before з фростом */

		box-shadow: 0 20px 50px rgba(0, 0, 0, 0);

		/* Апаратне прискорення для вирішення багів браузера з блюром під час анімації */
		transform: translateZ(0);
		-webkit-transform: translateZ(0);
		will-change: transform;

		/* Fix for hardware acceleration 1px edge artifact */
		outline: 1px solid transparent;

		/* При втраті фокусу (неактивний слайд) все зникає швидко без затримок */
		transition: box-shadow 0.3s ease;
	}

	/* Фрост панелі винесено на псевдоелемент, щоб сам .info-block НЕ був
	   "backdrop root". Інакше backdrop-filter кнопок-нащадків (.project-btn.glass)
	   не мав би чого розмивати. Тепер кнопка над морем розмиває море напряму. */
	.info-block::before {
		content: '';
		position: absolute;
		inset: 0;
		border-radius: inherit;
		z-index: -1;
		/* Початковий стан: прозорий, щоб не навантажувати неактивні слайди */
		background: rgba(0, 0, 0, 0);
		backdrop-filter: blur(0px);
		-webkit-backdrop-filter: blur(0px);
		will-change: backdrop-filter;
		transition:
			backdrop-filter 0.3s ease,
			-webkit-backdrop-filter 0.3s ease,
			background 0.3s ease;
	}

	.sea-container.clock-active .info-block::before {
		backdrop-filter: blur(0px);
		-webkit-backdrop-filter: blur(0px);
		transition:
			backdrop-filter 0.1s ease,
			-webkit-backdrop-filter 0.1s ease;
	}

	/* Блюр вмісту контейнера під час зміни мови */
	.sea-container.lang-changing .info-block {
		filter: blur(15px);
		opacity: 1; /* Контейнер залишається видимим, адаптуючи розмір */
	}

	.sea-container.lang-changing .info-block > * {
		opacity: 0; /* Плавно зникає тільки вміст */
		transition: opacity 0.25s ease-out;
	}

	.chunk-content {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 17px; /* Було 20px */
		max-width: 510px; /* Було 600px */
	}

	/* Hero Slide */
	.slide-hero {
		align-items: center;
		text-align: center;
		position: relative; /* Щоб абсолютно спозіціонувати фото та кнопку */
	}

	/* Виносимо кнопку за межі контейнера на перших слайдах */
	.slide-hero :global(.contact-dropdown-wrapper) {
		position: absolute;
		bottom: -68px; /* Було -80px */
		left: 50%;
		transform: translateX(-50%);
		margin-top: 0 !important;
		width: max-content;
		opacity: 1;
		transition:
			opacity 0.4s ease,
			transform 0.4s ease;
	}

	.slide-wrapper:not(.active) .slide-hero :global(.contact-dropdown-wrapper) {
		opacity: 0;
		pointer-events: none;
	}

	.slide-hero .project-btn:hover {
		transform: scale(1.05);
	}

	.photo-wrapper {
		width: 127px; /* Було 150px */
		height: 127px; /* Було 150px */
		border-radius: 50%;
		padding: 7px; /* Було 8px */
		background: rgba(255, 255, 255, 0.1);
		border: 2px solid rgba(255, 255, 255, 0.3);
		box-shadow: 0 4px 20px rgba(0, 0, 0, 0.2);
		overflow: hidden;
		flex-shrink: 0;

		/* Повертаємо у нормальний потік, але з від'ємним відступом, 
		   щоб воно стирчало на ~63px (97px - 34px padding) */
		margin-top: -98px; /* Було -115px */
		z-index: 10;
	}

	.profile-photo {
		width: 100%;
		height: 100%;
		object-fit: cover;
		border-radius: 50%;
	}

	.hero-text {
		font-size: 1rem;
		line-height: 1.6;
		color: rgba(255, 255, 255, 0.9);
	}

	:global(button.inline-badge) {
		background: rgba(255, 255, 255, 0.15);
		padding: 2px 8px; /* Було 2px 10px */
		border-radius: 10px; /* Було 12px */
		font-weight: 600;
		color: white;
		border: 1px solid rgba(255, 255, 255, 0.3);
		white-space: nowrap;
		cursor: pointer;
		font-family: inherit;
		font-size: inherit;
		transition: all 0.3s ease;
		display: inline-block;
		vertical-align: baseline;
	}

	:global(button.inline-badge:hover),
	.sea-container[data-hovered-tab='website'] :global(button.inline-badge[data-tab='website']),
	.sea-container[data-hovered-tab='apps'] :global(button.inline-badge[data-tab='apps']),
	.sea-container[data-hovered-tab='games'] :global(button.inline-badge[data-tab='games']),
	.sea-container[data-hovered-tab='promo'] :global(button.inline-badge[data-tab='promo']) {
		background: rgba(255, 255, 255, 0.25);
		transform: scale(1.1);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
	}

	:global(button.inline-badge:active) {
		transform: scale(0.95);
	}

	/* Project Slide */
	.slide-project {
		padding: 0; /* Remove padding to let image reach edges at top */
		overflow: hidden;
	}

	.project-img {
		height: 187px; /* Було 220px */
		width: 100%;
		position: relative;
	}

	.project-img img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.project-img img.img-cv_web {
		object-position: center 22%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-teatralo4ka {
		object-position: center 30%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-and_dvergr {
		object-position: center 10%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-as5 {
		object-position: center 40%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-slovko {
		object-position: center 45%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.tech-badge {
		position: absolute;
		top: 13px; /* Було 15px */
		right: 13px; /* Було 15px */
		background: var(--accent-primary, #646cff);
		color: white;
		padding: 5px 12px; /* Було 6px 14px */
		border-radius: 10px; /* Було 12px */
		font-size: 0.75rem; /* Було 0.9rem */
		font-weight: 600;
		box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);
	}

	.project-content {
		padding: 21px; /* Було 25px */
		display: flex;
		flex-direction: column;
		gap: 13px; /* Було 15px */
	}

	.title-row {
		display: flex;
		align-items: center;
		gap: 10px; /* Було 12px */
	}

	:global(.accent-icon) {
		color: white;
		flex-shrink: 0;
	}

	.project-content h3 {
		font-size: 1.5rem; /* Було 1.8rem */
		margin: 0;
		color: white;
	}

	/*
	 * Колір ТУТ обов’язковий, і його відсутність була дефектом, а не стилем.
	 *
	 * Ця картка стоїть НАД ВІДЕО, а не над тлом теми. Без власного `color`
	 * абзац успадковував `body { color: var(--text-primary) }` з `app.css`, а
	 * це `light-dark(#1d1d1f, #f5f5f5)` — тобто у СВІТЛІЙ темі майже чорний
	 * текст на морі. Сусіди в тій самій картці (`h3`, `.project-feature`,
	 * кнопка) свій білий оголошують, тож чорнів рівно один абзац із чотирьох:
	 * саме так це й виглядало у звіті — «частина тексту чорного кольору».
	 *
	 * На машині розробника з темною системною темою `--text-primary` віддає
	 * `#f5f5f5`, і дефекту не видно взагалі. Тому це не «баг Apple»: те саме
	 * дає будь-який пристрій зі світлою системною темою.
	 *
	 * Значення взяте з `LeftCarousel.svelte`, де та сама картка малюється
	 * другий раз і де цей рядок не загубився.
	 */
	.project-desc {
		color: rgba(255, 255, 255, 0.85);
	}

	.item-desc {
		font-size: 1.05rem; /* Було 1.2rem */
		color: rgba(255, 255, 255, 0.85);
		line-height: 1.6;
		margin: 0;
	}

	.item-desc :global(ul.custom-list) {
		margin: 0.5rem 0;
		padding-left: 1.5rem;
		list-style-type: disc;
	}

	.item-desc :global(ul.custom-list li) {
		margin-bottom: 0.25rem;
	}

	.item-desc :global(strong) {
		color: white;
		font-weight: 600;
	}

	.project-feature {
		font-size: 0.95rem; /* Було 1.1rem */
		padding: 10px; /* Було 12px */
		background: rgba(255, 255, 255, 0.05);
		border-radius: 10px; /* Було 12px */
		border-left: 3px solid white;
		color: white;
	}

	.project-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 7px; /* Було 8px */
		background: var(--accent-primary, #646cff);
		color: white;
		padding: 10px 20px; /* Було 12px 24px */
		border-radius: 14px; /* Було 16px */
		text-decoration: none;
		font-size: 0.95rem; /* Було 1.1rem */
		font-weight: 600;
		transition:
			transform 0.3s ease,
			box-shadow 0.3s ease,
			background 0.3s ease;
		border: none;
	}

	.project-btn:hover {
		transform: scale(1.05);
		box-shadow: 0 5px 15px rgba(100, 108, 255, 0.4);
	}

	.sidebar-icons {
		position: absolute;
		right: 2rem;
		top: 50%;
		transform: translateY(-50%);
		display: flex;
		flex-direction: column;
		gap: 1.3rem; /* Було 1.5rem */
		z-index: 10001;
		/* Дозволяємо клікати по іконках, незважаючи на pointer-events: none у контейнері */
		pointer-events: auto;
		transition:
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.45s ease;
	}

	.sidebar-item {
		display: flex;
		align-items: center;
		position: relative;
		justify-content: center;
	}

	.slide-dots {
		position: absolute;
		right: calc(100% + 15px);
		display: flex;
		flex-direction: column;
		gap: var(--dot-gap, 8px);
		align-items: center;
		justify-content: center;
	}

	.slide-dot {
		width: var(--dot-size, 8px);
		height: var(--dot-size, 8px);
		border-radius: 50%;
		background: rgba(255, 255, 255, 0.3);
		border: none;
		cursor: pointer;
		padding: 0;
		transition: all 0.3s ease;
	}

	.slide-dot:hover {
		background: rgba(255, 255, 255, 0.6);
		transform: scale(1.2);
	}

	.slide-dot.active {
		background: white;
		transform: scale(1.3);
		box-shadow: 0 0 8px rgba(255, 255, 255, 0.8);
	}

	.slide-nav-arrow.inactive {
		opacity: 0.1;
	}

	.glass-icon {
		width: 3.8rem; /* Було 4.5rem */
		height: 3.8rem; /* Було 4.5rem */
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(255, 255, 255, 0.1);
		backdrop-filter: blur(12px);
		-webkit-backdrop-filter: blur(12px);
		-webkit-mask-image: var(--mask-url);
		mask-image: var(--mask-url);
		-webkit-mask-size: contain;
		mask-size: contain;
		-webkit-mask-position: center;
		mask-position: center;
		-webkit-mask-repeat: no-repeat;
		mask-repeat: no-repeat;
		border: none;
		box-shadow:
			0 4px 6px rgba(0, 0, 0, 0.1),
			inset 0 0 10px rgba(255, 255, 255, 0.1);
		cursor: pointer;
		transition: all 0.3s cubic-bezier(0.25, 0.8, 0.25, 1);
		padding: 0;
	}

	/* Головні кнопки сторінки — вкладки розділів. `outline: none` стояв на них
	   безумовно, тож з клавіатури пройти головну було неможливо: місце фокуса
	   не показувалося ніде (ACCESSIBILITY-v8 § 3).
	   Відступ більший за типові 2px: іконка вирізана маскою й межа елемента не
	   збігається з видимою формою, тож кільце впритул читалося б як обрізане. */
	.glass-icon:focus-visible {
		outline: 3px solid var(--focus-ring);
		outline-offset: 4px;
	}

	.glass-icon:hover,
	.sea-container[data-hovered-tab='website'] .glass-icon[aria-label='website'],
	.sea-container[data-hovered-tab='apps'] .glass-icon[aria-label='apps'],
	.sea-container[data-hovered-tab='games'] .glass-icon[aria-label='games'],
	.sea-container[data-hovered-tab='promo'] .glass-icon[aria-label='promo'] {
		background: rgba(255, 255, 255, 0.2) !important;
		transform: scale(1.1) !important;
		box-shadow:
			0 8px 16px rgba(0, 0, 0, 0.2),
			inset 0 0 15px rgba(255, 255, 255, 0.3) !important;
	}

	/* Узгоджений стиль для активної вкладки (перебиває будь-які hover ефекти на мобільному/пк) */
	.glass-icon.active,
	.glass-icon.active:hover,
	.sea-container[data-hovered-tab] .glass-icon.active {
		background: rgba(
			109,
			177,
			240,
			0.694
		) !important; /* Трохи бірюзовий фон для вибраної вкладки */
		box-shadow:
			0 8px 16px rgba(0, 0, 0, 0.2),
			inset 0 0 15px rgba(73, 164, 220, 0.452) !important;
		transform: scale(1.1) !important; /* Завжди збільшена, коли активна */
	}

	.glass-icon:active {
		transform: scale(0.95) !important; /* !important щоб перебити hover/active масштабування */
	}

	/* Анімація привертання уваги "ланцюжком" кожні 15 секунд */
	@keyframes waveScale {
		0%,
		8%,
		100% {
			transform: scale(1);
			box-shadow:
				0 4px 6px rgba(0, 0, 0, 0.1),
				inset 0 0 10px rgba(255, 255, 255, 0.1);
		}
		4% {
			transform: scale(1.08); /* Слабіший зум (було 1.15) */
			box-shadow:
				0 8px 16px rgba(0, 0, 0, 0.2),
				inset 0 0 15px rgba(255, 255, 255, 0.3);
		}
	}

	/* Анімація працює завжди, щоб таймер не розсинхронізувався (хаотичність).
	   Але для :hover та .active вона візуально перекривається через !important вище */
	.glass-icon.tab-btn {
		animation: waveScale 15s infinite ease-in-out;
		/* На комп'ютері: з кінця в початок (знизу вгору) */
		animation-delay: calc((var(--total-tabs, 5) - 1 - var(--animation-order, 0)) * 0.25s);
	}

	.glass-icon.bg-blue {
		background: rgba(2, 132, 199, 0.5);
	}

	.glass-icon.bg-blue:hover {
		background: rgba(2, 132, 199, 0.7);
	}

	.glass-icon :global(svg) {
		width: 1.9rem; /* Було 2.25rem */
		height: 1.9rem; /* Було 2.25rem */
		stroke: rgba(255, 255, 255, 0.85);
		stroke-width: 1.5;
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
		transition: all 0.3s ease;
	}

	.glass-icon:hover :global(svg),
	.glass-icon.active :global(svg),
	.sea-container[data-hovered-tab='website'] .glass-icon[aria-label='website'] :global(svg),
	.sea-container[data-hovered-tab='apps'] .glass-icon[aria-label='apps'] :global(svg),
	.sea-container[data-hovered-tab='games'] .glass-icon[aria-label='games'] :global(svg),
	.sea-container[data-hovered-tab='promo'] .glass-icon[aria-label='promo'] :global(svg) {
		stroke: white;
		filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.6));
		transform: scale(1.1);
	}

	/* Таб контент */
	.tab-title {
		font-size: 2.1rem; /* Було 2.5rem */
		margin-bottom: 1.3rem; /* Було 1.5rem */
		color: white;
	}

	.tab-intro {
		font-size: 1rem;
		color: rgba(255, 255, 255, 0.9);
		line-height: 1.6;
	}

	/* Навігаційні стрілки */
	@keyframes bounceArrowUp {
		0%,
		100% {
			transform: translate(-50%, 0);
		}
		50% {
			transform: translate(-50%, -5px);
		}
	}
	@keyframes bounceArrowDown {
		0%,
		100% {
			transform: translate(-50%, 0);
		}
		50% {
			transform: translate(-50%, 5px);
		}
	}
	@keyframes bounceArrowLeft {
		0%,
		100% {
			transform: translate(-50%, 0);
		}
		50% {
			transform: translate(calc(-50% - 5px), 0);
		}
	}
	@keyframes bounceArrowRight {
		0%,
		100% {
			transform: translate(-50%, 0);
		}
		50% {
			transform: translate(calc(-50% + 5px), 0);
		}
	}

	.slide-nav-arrows {
		display: contents;
	}

	.slide-nav-arrow {
		position: absolute;
		left: 50%;
		z-index: 1000;
		background: transparent;
		border: none;
		width: 44px;
		height: 44px;
		display: flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		transition:
			opacity 0.3s ease,
			transform 0.3s ease;
		pointer-events: auto;
		padding: 0;
		opacity: 0.5;
	}

	.slide-nav-icon {
		display: flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		height: 100%;
		transform: rotate(0deg);
		transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
	}

	.slide-nav-icon.rotate-tab {
		transform: rotate(-90deg);
	}

	.slide-nav-arrow :global(svg) {
		width: 40px;
		height: 40px;
		stroke: rgba(255, 255, 255, 0.9);
		stroke-width: 1.5;
		filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
		transition:
			stroke 0.3s ease,
			transform 0.3s ease;
	}

	.slide-nav-arrow:hover {
		opacity: 1;
	}

	.slide-nav-arrow:hover :global(svg) {
		stroke: white;
	}

	.slide-nav-arrow.arrow-up {
		top: 8dvh; /* Зроблено ближче до центру (слайд починається на 12.5dvh) */
		animation: bounceArrowUp 2s infinite ease-in-out;
	}
	.slide-nav-arrow.arrow-up:hover {
		animation-play-state: paused;
		transform: translate(-50%, -2px) scale(1.1);
	}

	.slide-nav-arrow.arrow-prev-tab {
		top: 8dvh;
		animation: bounceArrowLeft 2s infinite ease-in-out;
	}
	.slide-nav-arrow.arrow-prev-tab:hover {
		animation-play-state: paused;
		transform: translate(calc(-50% - 2px), 0) scale(1.1);
	}

	.slide-nav-arrow.arrow-down {
		bottom: 8dvh;
		animation: bounceArrowDown 2s infinite ease-in-out;
	}
	.slide-nav-arrow.arrow-down:hover {
		animation-play-state: paused;
		transform: translate(-50%, 2px) scale(1.1);
	}

	.slide-nav-arrow.arrow-next-tab {
		bottom: 8dvh;
		animation: bounceArrowRight 2s infinite ease-in-out;
	}
	.slide-nav-arrow.arrow-next-tab:hover {
		animation-play-state: paused;
		transform: translate(calc(-50% + 2px), 0) scale(1.1);
	}

	.content-item {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.item-title {
		font-size: 1.3rem; /* Було 1.5rem */
		color: white;
		margin: 0;
	}

	.mobile-text {
		display: none;
	}

	.bottom-right-controls {
		position: absolute;
		bottom: 2rem; /* Було 2.5rem */
		right: 2rem;
		display: flex;
		gap: 1.25rem; /* Було 1.5rem */
		z-index: 10001;
		pointer-events: auto;
		transition:
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.45s ease;
	}

	.nav-controls-container {
		display: contents;
		transition:
			transform 0.55s cubic-bezier(0.22, 1, 0.36, 1),
			opacity 0.45s ease;
	}

	@media (max-width: 768px) {
		/* Clock mode on mobile: panels fly straight down */
		.sea-container.clock-active .info-layout,
		.sea-container.clock-active .nav-controls-container {
			transform: translate(-50%, 120%);
		}

		.desktop-text {
			display: none;
		}

		.mobile-text {
			display: inline;
		}

		/* На мобільному напрямок "з початку в кінець" (зліва направо) */
		.glass-icon.tab-btn {
			animation-delay: calc(var(--animation-order, 0) * 0.25s);
		}

		.nav-controls-container {
			display: flex;
			position: absolute;
			bottom: 1rem;
			left: 50%;
			transform: translateX(-50%);
			gap: 0.5rem; /* Відстань між групами кнопок */
			z-index: 1000;
			align-items: center;
			justify-content: center;
			width: max-content;
		}

		/* Зміщуємо бокову панель іконок вниз */
		.sidebar-icons {
			position: static;
			transform: none;
			flex-direction: row; /* Горизонтально */
			/*
			 * Проміжок плинний, і числа в ньому не декоративні (FLUID-SIZING-v9
			 * § 2: розмір від екрана через `clamp`, а не другий брейкпойнт).
			 *
			 * WCAG SC 1.4.10 вимагає 320 CSS px без горизонтального гортання
			 * (ACCESSIBILITY-v9 § 10.5 `A11Y-REFLOW`). Заміряно 2026-09-11
			 * Playwright'ом над ЗІБРАНИМ сайтом: при 320 px група керування
			 * важила 328 px і вилазила на 6 px ліворуч і 4 px праворуч — дев'ять
			 * елементів, серед них активна кнопка вкладки. Смуги прокрутки при
			 * цьому НЕ БУЛО (`scrollWidth === clientWidth === 320`), тобто
			 * відрізане не гортається, а недосяжне зовсім.
			 *
			 * П'ять вкладок дають чотири проміжки, тож потрібні 8 px економії
			 * знімаються звуженням кожного з 8 до 4 px. `20vw - 60px` — пряма
			 * через дві заміряні точки: 4 px при 320 і 8 px при 340. Верхня межа
			 * `clamp` тримає колишні 8 px на кожній ширині від 340 і вище, тож
			 * жоден поширений телефон (360, 375, 390, 414) не змінюється ні на
			 * піксель — це перевірено тим самим прогоном.
			 *
			 * Другим медіа-запитом це не зроблено свідомо: файл стоїть рівно на
			 * своїй стелі в `OVERSIZED` (`src/structure.test.ts`), і одинадцять
			 * доданих рядків CSS її пробивали. Ратчет не піднімають — знаходять
			 * спосіб не рости.
			 */
			gap: clamp(0.25rem, 20vw - 60px, 0.5rem);
		}

		.slide-dots {
			right: 50%;
			transform: translateX(50%);
			bottom: calc(100% + 10px);
			flex-direction: row;
		}

		.bottom-right-controls {
			position: static;
			transform: none;
		}

		/* Зменшуємо іконки внизу */
		.glass-icon {
			width: 3rem; /* Було 3.5rem */
			height: 3rem; /* Було 3.5rem */
		}

		.glass-icon :global(svg) {
			width: 1.5rem; /* Було 1.8rem */
			height: 1.5rem; /* Було 1.8rem */
		}

		/* Адаптуємо головний блок щоб звільнити місце знизу */
		.info-layout {
			right: 0;
			left: 50%;
			transform: translateX(-50%);
			width: 100vw;
			overflow: visible; /* Щоб не відрізати тіні слайдів */
			max-width: 100%;
			height: calc(100dvh - 6.5rem); /* Місце для іконок знизу */
		}

		.slide-wrapper {
			padding: 17px; /* Було 20px */
		}

		.info-block {
			padding: calc(1.3rem * var(--card-scale, 1));
			gap: calc(17px * var(--card-scale, 1));
		}
		.chunk-content {
			gap: calc(17px * var(--card-scale, 1));
			height: auto;
		}
		.content-item {
			gap: calc(0.5rem * var(--card-scale, 1));
		}
		.item-title {
			font-size: calc(1.3rem * var(--card-scale, 1));
		}
		.item-desc {
			font-size: calc(1rem * var(--card-scale, 1));
			line-height: 1.5;
		}
		.item-desc :global(ul.custom-list) {
			margin: calc(0.5rem * var(--card-scale, 1)) 0;
			padding-left: calc(1.3rem * var(--card-scale, 1));
		}
		.item-desc :global(ul.custom-list li) {
			margin-bottom: calc(0.25rem * var(--card-scale, 1));
		}
		.tab-title {
			font-size: calc(2.1rem * var(--card-scale, 1));
			margin-bottom: calc(1rem * var(--card-scale, 1));
		}
		.tab-intro {
			font-size: calc(1rem * var(--card-scale, 1));
			line-height: 1.6;
		}
		.project-img {
			height: calc(136px * var(--card-scale, 1));
		}

		/* Стрілки перемикання слайдів у хедері на мобільному */
		.slide-nav-arrows {
			position: absolute;
			top: 2rem;
			left: calc(2rem + 2.5rem);
			right: calc(2rem + 11.5rem);
			z-index: 10002;
			display: flex;
			align-items: center;
			justify-content: center;
			gap: 0.35rem;
			pointer-events: auto;
		}
		.slide-nav-arrows.is-ios {
			right: calc(2rem + 8.5rem);
		}
		.slide-nav-arrows.gallery-open {
			display: none;
		}
		.slide-nav-arrow {
			position: static;
			width: 36px;
			height: 36px;
			min-width: 36px;
			padding: 0;
			opacity: 1;
			flex-shrink: 0;
			display: flex;
			align-items: center;
			justify-content: center;
			background: transparent;
			border: none;
			cursor: pointer;
			transform: none;
			animation: none;
		}
		.slide-nav-arrow.arrow-up,
		.slide-nav-arrow.arrow-down,
		.slide-nav-arrow.arrow-next-tab,
		.slide-nav-arrow.arrow-prev-tab {
			top: auto;
			bottom: auto;
			animation: none;
			transform: none;
		}
		.slide-nav-arrow :global(svg) {
			width: 1.3rem;
			height: 1.3rem;
			stroke: white !important;
			stroke-width: 1.5;
			filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.4));
		}
		@media (hover: hover) and (pointer: fine) {
			.slide-nav-arrow:hover :global(svg) {
				stroke: white;
				filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.6));
				transform: scale(1.15);
			}
		}
		.slide-nav-arrow.arrow-up:hover,
		.slide-nav-arrow.arrow-down:hover,
		.slide-nav-arrow.arrow-next-tab:hover,
		.slide-nav-arrow.arrow-prev-tab:hover {
			transform: none;
		}
		.slide-nav-arrow:focus-visible {
			outline: 3px solid var(--focus-ring);
			outline-offset: 4px;
		}

		.hero-text {
			font-size: calc(0.9rem * var(--card-scale, 1));
		}
		.project-content h3 {
			font-size: calc(1.3rem * var(--card-scale, 1));
		}
		.project-desc {
			font-size: calc(0.9rem * var(--card-scale, 1));
		}
		.project-feature {
			font-size: calc(0.95rem * var(--card-scale, 1));
			padding: calc(10px * var(--card-scale, 1));
		}
	}
</style>
