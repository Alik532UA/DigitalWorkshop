<script lang="ts">
	import { onMount } from 'svelte';
	import { font } from '#lib/controllers/FontState.svelte.ts';

	let { language }: { language: string } = $props();

	/** Власна назва шрифту: вона однакова всіма мовами, тому не в словниках. */
	const FONT_NAME = 'Zakon';

	onMount(() => font.init());
</script>

<!-- Там, де мові бракує літер у Zakon, перемикати нічого — кнопки немає. -->
{#if font.supports(language)}
	<button
		type="button"
		class="font-btn"
		class:active={font.zakon}
		onclick={() => font.toggle()}
		title={FONT_NAME}
		aria-label={FONT_NAME}
		aria-pressed={font.zakon}
		data-testid="sea-font-btn"
	>
		Aa
	</button>
{/if}

<style>
	/* Поруч із іконками моря: те саме біле на відео, без власної плашки. */
	.font-btn {
		pointer-events: auto;
		background: transparent;
		border: none;
		cursor: pointer;
		padding: 7px;
		color: rgba(255, 255, 255, 0.85);
		font-size: 1.05rem;
		line-height: 1.3rem;
		text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
	}

	.font-btn:hover {
		color: white;
	}

	.font-btn.active {
		color: var(--accent-primary, #0284c7);
	}

	@media (max-width: 768px) {
		.font-btn {
			color: white;
		}

		.font-btn.active {
			text-decoration: underline;
			text-underline-offset: 3px;
		}
	}
</style>
