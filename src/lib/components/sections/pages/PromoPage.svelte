<script lang="ts">
	import { config } from '#lib/config.ts';
	import { standMode } from '#lib/services/standMode.svelte.ts';
	import { CircleHelp, WandSparkles } from '@lucide/svelte';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';
	import SectionContainer from '../../ui/SectionContainer.svelte';
	import { sanitizeHtml } from '#lib/security/sanitize.ts';

	function processMarkdown(text: string): string {
		return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
	}
</script>

<!-- The special offer ships only in the Ukrainian locale -->
{#if t.tabs.promo}
	{@const promo = t.tabs.promo}
	<div class="page-container" data-testid="page-promo-panel">
		<SectionContainer id="promo" title={promo.pageTitle || promo.title}>
			{#snippet icon()}<WandSparkles size={24} />{/snippet}

			<div class="content-wrapper">
				<p class="intro-text">{promo.intro}</p>

				<div class="faq-list">
					{#each promo.faq as item (item.q)}
						<div class="faq-item glass card">
							<div class="faq-q">
								<CircleHelp size={22} class="accent-icon" />
								<h4>{item.q}</h4>
							</div>
							<div class="faq-a">
								{#each item.a.split('\n') as line, idx (`${item.q}-${idx}`)}
									{#if line.trim().startsWith('*')}
										<div class="faq-list-item">
											<span class="bullet">•</span>
											<span
												>{@html sanitizeHtml(
													processMarkdown(line.trim().substring(1).trim())
												)}</span
											>
										</div>
									{:else if line.trim() === ''}
										<div class="faq-spacer"></div>
									{:else}
										<p class="faq-text-line">{@html sanitizeHtml(processMarkdown(line))}</p>
									{/if}
								{/each}
							</div>
						</div>
					{/each}
				</div>

				<div class="cta-section">
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- зовнішнє посилання Telegram -->
					<a href={config.telegramUrl}
						target="_blank"
						rel="noopener noreferrer"
						class="btn-primary large-btn glass"
						data-testid="promo-cta-btn"
						onclick={(e) => standMode.handleContactClick(e)}
					>
						{promo.cta}
					</a>
				</div>
			</div>
		</SectionContainer>
	</div>
{/if}

<style>
	.content-wrapper {
		display: flex;
		flex-direction: column;
		gap: 40px;
	}
	.intro-text {
		font-size: 1.4rem;
		line-height: 1.6;
		color: var(--text-secondary);
		max-width: 900px;
		margin: 0 auto;
		text-align: center;
	}
	.faq-list {
		columns: 3 300px;
		column-gap: 20px;
		width: 100%;
		height: fit-content;
	}
	.faq-item {
		break-inside: avoid;
		margin-bottom: 20px;
		padding: 30px;
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.2), rgba(255, 255, 255, 0.1));
		position: relative;
		display: flex;
		flex-direction: column;
		border: 1px solid var(--border-color);
		border-radius: 20px;
	}

	:global([data-theme='dark']) .faq-item {
		background: linear-gradient(135deg, rgba(255, 255, 255, 0.12), rgba(255, 255, 255, 0.05));
	}
	.faq-q {
		display: flex;
		align-items: flex-start;
		gap: 15px;
		margin-bottom: 15px;
	}
	.faq-q h4 {
		font-size: 1.3rem;
		color: var(--text-primary);
		line-height: 1.4;
	}
	.faq-a {
		color: var(--text-secondary);
		line-height: 1.7;
		padding-left: 37px;
		font-size: 1.1rem;
	}
	.faq-text-line {
		margin-bottom: 8px;
	}
	.faq-list-item {
		display: flex;
		gap: 10px;
		margin-bottom: 5px;
		padding-left: 5px;
	}
	.bullet {
		color: var(--accent-primary);
		font-weight: 600;
	}
	.faq-spacer {
		height: 10px;
	}
	:global(.accent-icon) {
		color: var(--accent-primary);
		flex-shrink: 0;
		margin-top: 3px;
	}
	.cta-section {
		display: flex;
		justify-content: center;
	}
	.large-btn {
		padding: 20px 40px;
		font-size: 1.2rem;
	}

	/* Двох медіазапитів із `grid-template-columns` тут більше немає: `.faq-list` —
       багатоколонковий блок (`columns: 3 300px`), а не сітка, і властивості
       сітки на ньому не діють. Обидва правила виглядали як обробка вузького
       екрана, а не робили нічого. Кількість колонок спадає сама: 300px — це
       оголошена МІНІМАЛЬНА ширина колонки, тож при 1200px в'юпорта (мінус
       відступи макета) їх уже дві, а на телефоні одна (FLUID-SIZING-v8 § 3). */
</style>
