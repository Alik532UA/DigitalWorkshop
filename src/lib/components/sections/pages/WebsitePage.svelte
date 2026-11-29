<script lang="ts">
    import { config } from '$lib/config';
    import { standMode } from '$lib/services/standMode.svelte';
    import { ChevronRight, CircleCheck, Globe } from "lucide-svelte";
    import { t } from "$lib/i18n/LanguageState.svelte";
    import SectionContainer from "../../ui/SectionContainer.svelte";
</script>

<div class="page-container" data-testid="page-website-panel">
    <SectionContainer id="website" title={t.tabs.website.title}>
        {#snippet icon()}<Globe size={24} />{/snippet}

        <div class="content-wrapper">
            <p class="intro-text">{t.tabs.website.intro}</p>
            
            <div class="benefits-grid">
                {#each t.tabs.website.benefits as benefit}
                    <div class="benefit-card glass card">
                        <div class="benefit-icon"><CircleCheck size={24} /></div>
                        <h3>{benefit.h}</h3>
                        <p>{benefit.p}</p>
                    </div>
                {/each}
            </div>

            <div class="cta-section">
                <a href={config.telegramUrl} target="_blank" rel="noopener noreferrer" class="btn-primary large-btn glass" data-testid="website-cta-btn" onclick={(e) => standMode.handleContactClick(e)}>
                    {t.tabs.website.cta} <ChevronRight size={20} />
                </a>
            </div>
        </div>
    </SectionContainer>
</div>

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

    .benefits-grid {
        display: grid;
        /* min(): 280px — поріг переносу, а не мінімальна ширина колонки. */
        grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
        gap: 25px;
    }

    .benefit-card {
        padding: 30px;
        text-align: left;
    }

    .benefit-icon {
        color: var(--accent-primary);
        margin-bottom: 15px;
    }

    .benefit-card h3 {
        font-size: 1.4rem;
        margin-bottom: 12px;
        color: var(--text-primary);
    }

    .benefit-card p {
        color: var(--text-secondary);
        line-height: 1.6;
    }

    .cta-section {
        display: flex;
        justify-content: center;
        margin-top: 20px;
    }

    .large-btn {
        padding: 20px 40px;
        font-size: 1.2rem;
    }
</style>
