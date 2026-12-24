<script lang="ts">
	import SeaSlide from '#lib/components/sea/SeaSlide.svelte';
	import SlideCard from '#lib/components/sea/SlideCard.svelte';
	import SlideLink from '#lib/components/sea/SlideLink.svelte';
	import ContactDropdown from '#lib/components/ui/ContactDropdown.svelte';
	import { config } from '#lib/config.ts';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';
	import { sanitizeHtml } from '#lib/security/sanitize.ts';

	/** Перший слайд вкладки: назва, вступ і кнопка замовлення. */
	let { state }: { state: SeaPageState } = $props();

	const tabData = $derived(t.tabs[state.currentTab as keyof typeof t.tabs]);
</script>

<SeaSlide {state} index={0}>
	<SlideCard {state} variant="slide-hero">
		<div class="hero-text">
			<h2 class="tab-title">{tabData?.title}</h2>
			<p class="tab-intro">
				{@html sanitizeHtml(tabData?.intro.replace(/\n/g, '<br />') ?? '')}
			</p>
			<ContactDropdown customStyle="margin-top: 2rem;">
				<SlideLink href={config.telegramUrl} data-testid="sea-tab-cta-btn">
					{tabData?.cta}
				</SlideLink>
			</ContactDropdown>
		</div>
	</SlideCard>
</SeaSlide>

<style>
	.hero-text {
		font-size: 1rem;
		line-height: 1.6;
		color: rgba(255, 255, 255, 0.9);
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

	@media (max-width: 768px) {
		.hero-text {
			font-size: calc(0.9rem * var(--card-scale, 1));
		}

		.tab-title {
			font-size: calc(2.1rem * var(--card-scale, 1));
			margin-bottom: calc(1rem * var(--card-scale, 1));
		}
		.tab-intro {
			font-size: calc(1rem * var(--card-scale, 1));
			line-height: 1.6;
		}
	}
</style>
