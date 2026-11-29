<script lang="ts">
    import { config } from '$lib/config';
    import { standMode } from '$lib/services/standMode.svelte';
    import { ChevronRight, CircleHelp, Gamepad2 } from "lucide-svelte";
    import { t } from "$lib/i18n/LanguageState.svelte";
    import SectionContainer from "../../ui/SectionContainer.svelte";
</script>
<div class="page-container" data-testid="page-games-panel">
    <SectionContainer id="games" title={t.tabs.games.title}>
        {#snippet icon()}<Gamepad2 size={24} />{/snippet}

        <div class="content-wrapper">
            <p class="intro-text">{t.tabs.games.intro}</p>

            <div class="faq-list">
                {#each t.tabs.games.faq as item}
                    <div class="faq-card glass card">
                        <div class="faq-q">
                            <CircleHelp size={22} class="accent-icon" />
                            <h4>{item.q}</h4>
                        </div>
                        <p class="faq-a">{item.a}</p>
                    </div>
                {/each}
            </div>

            <div class="cta-section">
                <a href={config.telegramUrl} target="_blank" rel="noopener noreferrer" class="btn-primary large-btn glass" data-testid="games-cta-btn" onclick={(e) => standMode.handleContactClick(e)}>
                    {t.tabs.games.cta} <ChevronRight size={20} />
                </a>
            </div>
        </div>
    </SectionContainer>
</div>

<style>
    .content-wrapper { display: flex; flex-direction: column; gap: 40px; }
    .intro-text { font-size: 1.4rem; line-height: 1.6; color: var(--text-secondary); max-width: 900px; margin: 0 auto; text-align: center; }
    .faq-list { 
        columns: 2 400px;
        column-gap: 20px;
        width: 100%;
        height: fit-content;
    }
    .faq-card { 
        break-inside: avoid;
        margin-bottom: 20px;
        display: block;
    }
    .faq-q { display: flex; align-items: flex-start; gap: 15px; margin-bottom: 15px; }
    .faq-q h4 { font-size: 1.3rem; color: var(--text-primary); line-height: 1.4; }
    .faq-a { color: var(--text-secondary); line-height: 1.7; padding-left: 37px; font-size: 1.1rem; }
    :global(.accent-icon) { color: var(--accent-primary); flex-shrink: 0; margin-top: 3px; }
    .cta-section { display: flex; justify-content: center; }
    .large-btn { padding: 20px 40px; font-size: 1.2rem; }

    /* Медіазапиту з `grid-template-columns: 1fr` тут більше немає: `.faq-list` —
       багатоколонковий блок (`columns: 2 400px`), а не сітка, і властивість
       сітки на ньому не діє взагалі. Правило виглядало як обробка вузького
       екрана, а не робило нічого — і саме тому не викликало питань. Кількість
       колонок і без нього спадає до однієї сама: 400px — це оголошена
       МІНІМАЛЬНА ширина колонки (FLUID-SIZING-v8 § 3). */
</style>
