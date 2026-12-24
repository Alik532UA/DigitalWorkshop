<script lang="ts">
	import { t } from '#lib/i18n/LanguageState.svelte.ts';

	/**
	 * «Перейти до вмісту» для клавіатури й читалки (A11Y-SKIP-LINK, WCAG SC 2.4.1).
	 * Видно лише у фокусі.
	 */
	let { target }: { target: string } = $props();

	// Фокус переносимо самі: перехід за хешем додав би запис в історію й `#…` в
	// адресу, яку сторінка переписує під вкладку й слайд. Без JS працює `href`.
	function skip(event: MouseEvent) {
		event.preventDefault();
		document.getElementById(target)?.focus();
	}
</script>

<a class="skip-link" href="#{target}" onclick={skip} data-testid="skip-link">
	{t.nav.skipToContent}
</a>

<style>
	/* За краєм екрана, а не `display: none`: схованого так Tab не бачить.
	   Шар — над `.sea-container` і оверлеєм теми. */
	.skip-link {
		position: fixed;
		top: 0.5rem;
		left: 0.5rem;
		z-index: 10002;
		padding: 0.75rem 1.25rem;
		border-radius: 0.5rem;
		background: var(--bg-color);
		color: var(--text-primary);
		text-decoration: none;
		transform: translateY(-200%);
	}

	.skip-link:focus {
		transform: none;
	}

	/* Ціль — точка відліку для наступного Tab, а не елемент керування. Кільце
	   навколо цілого екрана читалося б як дві випадкові лінії. */
	:global(#slides:focus-visible),
	:global(#main-content:focus-visible) {
		outline: none;
	}
</style>
