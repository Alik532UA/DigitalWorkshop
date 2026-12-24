<script lang="ts">
	import { asset } from '$app/paths';
	import SeaSlide from '#lib/components/sea/SeaSlide.svelte';
	import SlideCard from '#lib/components/sea/SlideCard.svelte';
	import SlideLink from '#lib/components/sea/SlideLink.svelte';
	import ContactDropdown from '#lib/components/ui/ContactDropdown.svelte';
	import { config } from '#lib/config.ts';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';
	import { sanitizeHtml } from '#lib/security/sanitize.ts';

	/** Перший слайд сторінки: фото, привітання з кнопками вкладок, контакт. */
	let { state }: { state: SeaPageState } = $props();
</script>

<SeaSlide {state} index={0}>
	<SlideCard {state} variant="slide-hero">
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
			<ContactDropdown customStyle="margin-top: 2rem;">
				<SlideLink href={config.telegramUrl} data-testid="sea-hero-cta-btn">
					{t.footer.ask}
				</SlideLink>
			</ContactDropdown>
		</div>
	</SlideCard>
</SeaSlide>

<style>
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
	:global(.sea-container[data-hovered-tab='website'] button.inline-badge[data-tab='website']),
	:global(.sea-container[data-hovered-tab='apps'] button.inline-badge[data-tab='apps']),
	:global(.sea-container[data-hovered-tab='games'] button.inline-badge[data-tab='games']),
	:global(.sea-container[data-hovered-tab='promo'] button.inline-badge[data-tab='promo']) {
		background: rgba(255, 255, 255, 0.25);
		transform: scale(1.1);
		box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
	}

	:global(button.inline-badge:active) {
		transform: scale(0.95);
	}

	.mobile-text {
		display: none;
	}

	@media (max-width: 768px) {
		.desktop-text {
			display: none;
		}

		.mobile-text {
			display: inline;
		}

		.hero-text {
			font-size: calc(0.9rem * var(--card-scale, 1));
		}
	}
</style>
