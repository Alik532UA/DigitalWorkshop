<script lang="ts">
	import type { Snippet } from 'svelte';
	import { fitCard } from '#lib/components/sea/fitCard.ts';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';

	interface Props {
		state: SeaPageState;
		variant: 'slide-hero' | 'slide-project' | 'content-item';
		children: Snippet;
	}

	/** Скляна картка слайда. */
	let { state, variant, children }: Props = $props();

	const langState = t.current;
</script>

<!-- Кілька `content-item` стоять на слайді разом, і підганяє їх спільний батько. -->
<div
	class="info-slide glass-panel info-block {variant}"
	{@attach variant !== 'content-item' && fitCard(state, langState.current)}
>
	{@render children()}
</div>

<style>
	.info-slide {
		width: 100%;
		max-width: 510px; /* Було 600px */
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
		will-change: backdrop-filter;
		transition:
			backdrop-filter 0.3s ease,
			-webkit-backdrop-filter 0.3s ease,
			background 0.3s ease;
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

	/* Project Slide */
	.slide-project {
		padding: 0; /* Remove padding to let image reach edges at top */
		overflow: hidden;
	}

	.content-item {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	@media (max-width: 768px) {
		.info-block {
			padding: calc(1.3rem * var(--card-scale, 1));
			gap: calc(17px * var(--card-scale, 1));
		}
		.content-item {
			gap: calc(0.5rem * var(--card-scale, 1));
		}
	}
</style>
