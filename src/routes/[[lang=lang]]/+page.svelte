<script lang="ts">
	import { asset } from '$app/paths';
	import { goto } from '$app/navigation';
	import { untrack, onMount } from 'svelte';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';
	import { fly } from 'svelte/transition';
	import { cubicOut, backIn } from 'svelte/easing';
	import { config } from '#lib/config.ts';

	import { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { getTheme } from '#lib/controllers/UiState.svelte.ts';
	import { AudioState } from '#lib/controllers/AudioState.svelte.ts';
	import { ClockState } from '#lib/controllers/ClockState.svelte.ts';

	import TopControls from '#lib/components/sea/TopControls.svelte';
	import LeftCarousel from '#lib/components/sea/LeftCarousel.svelte';
	import MobileProjectsGallery from '#lib/components/sea/MobileProjectsGallery.svelte';
	import SeaNavControls from '#lib/components/sea/SeaNavControls.svelte';
	import SeaBackdrop from '#lib/components/sea/SeaBackdrop.svelte';
	import HeroSlide from '#lib/components/sea/HeroSlide.svelte';
	import TabIntroSlide from '#lib/components/sea/TabIntroSlide.svelte';
	import TabDetailsSlide from '#lib/components/sea/TabDetailsSlide.svelte';
	import ProjectSlide from '#lib/components/sea/ProjectSlide.svelte';
	import SlideNavArrows from '#lib/components/sea/SlideNavArrows.svelte';

	const state = new SeaPageState();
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

		state.isIOS =
			/iPad|iPhone|iPod/.test(navigator.userAgent) &&
			!('MSStream' in window && Boolean((window as Window & { MSStream?: unknown }).MSStream));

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
	ontouchcancel={() => (state.isSwiping = false)}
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
	<h1 class="visually-hidden">DigitalWorkshop</h1>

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

	<!-- `tabindex="-1"` — ціль посилання «Перейти до вмісту» з кореневого макета. -->
	<div id="slides" class="info-layout" tabindex="-1">
		<!-- Стрілки: з боків від слайдів на комп'ютері, у шапці на телефоні -->
		<SlideNavArrows {state} />

		<!-- Slides track -->
		{#key state.currentTab}
			<div
				class="slides-track"
				style="transform: translateY(calc(-75dvh * {state.currentIndex}));"
				in:fly={{ x: state.slideDirection * 100, duration: 400, delay: 400, easing: cubicOut }}
				out:fly={{ x: state.slideDirection * -100, duration: 400, easing: backIn }}
			>
				{#if state.currentTab === 'anchor'}
					<HeroSlide {state} />
				{:else}
					<TabIntroSlide {state} />

					{#each state.activeChunks as chunk, i (`${state.currentTab}-chunk-${i}`)}
						<TabDetailsSlide {state} items={chunk} index={i + 1} />
					{/each}

					{#each state.activeProjects as project, i (project.id)}
						<ProjectSlide {state} {project} index={state.activeChunks.length + 1 + i} />
					{/each}
				{/if}
			</div>
		{/key}
	</div>

	<SeaNavControls {state} />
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
	.sea-container.clock-active :global(.sidebar-icons),
	.sea-container.clock-active :global(.bottom-right-controls),
	.sea-container.clock-active :global(.nav-controls-container),
	.sea-container.clock-active :global(.left-carousel-wrapper),
	.sea-container.clock-active :global(.carousel-tooltip) {
		opacity: 0;
		pointer-events: none;
	}

	/* Disable blur animation on the main page while the clock is active.
	   When the clock closes, this rule is removed, causing the browser to natively restart the blurIn animation 
	   (which has a 0.8s delay, perfectly hiding the transform bug and then smoothly building up the blur). */
	.sea-container.clock-active :global(.info-block)::before {
		animation: none !important;
	}

	/* Desktop: side panels slide out sideways (right-hand UI right, carousel left) */
	@media (min-width: 769px) {
		.sea-container.clock-active .info-layout {
			transform: translateX(120%);
		}

		.sea-container.clock-active :global(.sidebar-icons) {
			transform: translate(120%, -50%);
		}

		.sea-container.clock-active :global(.bottom-right-controls) {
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

	.sea-container.clock-active :global(.info-block)::before {
		backdrop-filter: blur(0px);
		transition:
			backdrop-filter 0.1s ease,
			-webkit-backdrop-filter 0.1s ease;
	}

	/* Блюр вмісту контейнера під час зміни мови */
	.sea-container.lang-changing :global(.info-block) {
		filter: blur(15px);
		opacity: 1; /* Контейнер залишається видимим, адаптуючи розмір */
	}

	.sea-container.lang-changing :global(.info-block > *) {
		opacity: 0; /* Плавно зникає тільки вміст */
		transition: opacity 0.25s ease-out;
	}

	@media (max-width: 768px) {
		/* Clock mode on mobile: panels fly straight down */
		.sea-container.clock-active .info-layout,
		.sea-container.clock-active :global(.nav-controls-container) {
			transform: translate(-50%, 120%);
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
	}
</style>
