<script lang="ts">
	import iconArrowUp from '#lib/assets/tabler/arrow-big-up.svg?raw';
	import iconArrowDown from '#lib/assets/tabler/arrow-big-down.svg?raw';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { sanitizeSvg } from '#lib/security/sanitize.ts';

	/** Дві стрілки гортання: між слайдами, а на краю вкладки — між вкладками. */
	let { state }: { state: SeaPageState } = $props();

	const slot1Label = $derived(state.currentIndex > 0 ? 'Previous slide' : 'Previous tab');
	const slot2Label = $derived(
		state.currentIndex < state.totalSlides - 1 ? 'Next slide' : 'Next tab'
	);
</script>

<div class="slide-nav-arrows" class:gallery-open={state.isGalleryOpen} class:is-ios={state.isIOS}>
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
		<span class="slide-nav-icon" class:rotate-tab={state.currentIndex === state.totalSlides - 1}>
			{@html sanitizeSvg(iconArrowDown)}
		</span>
	</button>
</div>

<style>
	.slide-nav-arrow.inactive {
		opacity: 0.1;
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
		animation: none;
	}
	.slide-nav-arrow.arrow-up:hover {
		animation-play-state: paused;
		transform: translate(-50%, -2px) scale(1.1);
	}

	.slide-nav-arrow.arrow-prev-tab {
		top: 8dvh;
		animation: none;
	}
	.slide-nav-arrow.arrow-prev-tab:hover {
		animation-play-state: paused;
		transform: translate(calc(-50% - 2px), 0) scale(1.1);
	}

	.slide-nav-arrow.arrow-down {
		bottom: 8dvh;
		animation: none;
	}
	.slide-nav-arrow.arrow-down:hover {
		animation-play-state: paused;
		transform: translate(-50%, 2px) scale(1.1);
	}

	.slide-nav-arrow.arrow-next-tab {
		bottom: 8dvh;
		animation: none;
	}
	.slide-nav-arrow.arrow-next-tab:hover {
		animation-play-state: paused;
		transform: translate(calc(-50% + 2px), 0) scale(1.1);
	}

	@media (max-width: 768px) {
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
	}
</style>
