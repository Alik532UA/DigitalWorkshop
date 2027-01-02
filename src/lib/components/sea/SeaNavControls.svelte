<script lang="ts">
	import { fade } from 'svelte/transition';
	import squircleUrl from '#lib/assets/squircle.svg';
	import iconMessage from '#lib/assets/tabler/message.svg?raw';
	import ContactDropdown from '#lib/components/ui/ContactDropdown.svelte';
	import { config } from '#lib/config.ts';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { sanitizeSvg } from '#lib/security/sanitize.ts';

	/** Іконки вкладок із крапками слайдів і кнопка контактів. */
	let { state }: { state: SeaPageState } = $props();
</script>

<div class="nav-controls-container">
	<div class="sidebar-icons" style="--total-tabs: {state.tabsList.length};">
		{#each state.tabIcons as tab, index (tab.id)}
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
						{#each Array(state.totalSlides) as _, i (i)}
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

<style>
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

	.glass-icon {
		width: 3.8rem; /* Було 4.5rem */
		height: 3.8rem; /* Було 4.5rem */
		display: flex;
		align-items: center;
		justify-content: center;
		background: rgba(255, 255, 255, 0.1);
		backdrop-filter: blur(12px);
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
	:global(.sea-container[data-hovered-tab='website']) .glass-icon[aria-label='website'],
	:global(.sea-container[data-hovered-tab='apps']) .glass-icon[aria-label='apps'],
	:global(.sea-container[data-hovered-tab='games']) .glass-icon[aria-label='games'],
	:global(.sea-container[data-hovered-tab='promo']) .glass-icon[aria-label='promo'] {
		background: rgba(255, 255, 255, 0.2) !important;
		transform: scale(1.1) !important;
		box-shadow:
			0 8px 16px rgba(0, 0, 0, 0.2),
			inset 0 0 15px rgba(255, 255, 255, 0.3) !important;
	}

	/* Узгоджений стиль для активної вкладки (перебиває будь-які hover ефекти на мобільному/пк) */
	.glass-icon.active,
	.glass-icon.active:hover,
	:global(.sea-container[data-hovered-tab]) .glass-icon.active {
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
	:global(.sea-container[data-hovered-tab='website'])
		.glass-icon[aria-label='website']
		:global(svg),
	:global(.sea-container[data-hovered-tab='apps']) .glass-icon[aria-label='apps'] :global(svg),
	:global(.sea-container[data-hovered-tab='games']) .glass-icon[aria-label='games'] :global(svg),
	:global(.sea-container[data-hovered-tab='promo']) .glass-icon[aria-label='promo'] :global(svg) {
		stroke: white;
		filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.6));
		transform: scale(1.1);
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
	}
</style>
