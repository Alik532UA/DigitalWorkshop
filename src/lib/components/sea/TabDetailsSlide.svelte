<script lang="ts">
	import SeaSlide from '#lib/components/sea/SeaSlide.svelte';
	import SlideCard from '#lib/components/sea/SlideCard.svelte';
	import { fitCard } from '#lib/components/sea/fitCard.ts';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';
	import { sanitizeHtml } from '#lib/security/sanitize.ts';

	interface Props {
		state: SeaPageState;
		/** Переваги (`h`/`p`) або питання з відповідями (`q`/`a`). */
		items: { h?: string; p?: string; q?: string; a?: string }[];
		index: number;
	}

	/** Слайд вкладки з перевагами чи питаннями — по дві картки, довгі по одній. */
	let { state, items, index }: Props = $props();

	const langState = t.current;
</script>

<SeaSlide {state} {index}>
	<div class="chunk-content" {@attach fitCard(state, langState.current)}>
		{#each items as item, idx (`${index}-${idx}-${item.h ?? item.q ?? ''}`)}
			<SlideCard {state} variant="content-item">
				<h3 class="item-title">{item.h || item.q}</h3>
				<div class="item-desc">
					{@html sanitizeHtml(state.parseMarkdown(item.p || item.a || ''))}
				</div>
			</SlideCard>
		{/each}
	</div>
</SeaSlide>

<style>
	.chunk-content {
		width: 100%;
		display: flex;
		flex-direction: column;
		gap: 17px; /* Було 20px */
		max-width: 510px; /* Було 600px */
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

	.item-title {
		font-size: 1.3rem; /* Було 1.5rem */
		color: white;
		margin: 0;
	}

	@media (max-width: 768px) {
		.chunk-content {
			gap: calc(17px * var(--card-scale, 1));
			height: auto;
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
	}
</style>
