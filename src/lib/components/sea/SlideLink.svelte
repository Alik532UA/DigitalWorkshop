<script lang="ts">
	import type { HTMLAnchorAttributes } from 'svelte/elements';

	/** Головна дія слайда: зовнішнє посилання у вигляді кнопки. */
	let { href, children, ...rest }: HTMLAnchorAttributes = $props();
</script>

<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- лише зовнішні адреси: Telegram і сайти проєктів -->
<a {href} target="_blank" rel="noopener noreferrer" class="btn-primary project-btn glass" {...rest}>
	{@render children?.()}
</a>

<style>
	:global(.slide-hero) .project-btn:hover {
		transform: scale(1.05);
	}

	.project-btn {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 7px; /* Було 8px */
		background: var(--accent-primary, #646cff);
		color: white;
		padding: 10px 20px; /* Було 12px 24px */
		border-radius: 14px; /* Було 16px */
		text-decoration: none;
		font-size: 0.95rem; /* Було 1.1rem */
		font-weight: 600;
		transition:
			transform 0.3s ease,
			box-shadow 0.3s ease,
			background 0.3s ease;
		border: none;
	}

	.project-btn:hover {
		transform: scale(1.05);
		box-shadow: 0 5px 15px rgba(100, 108, 255, 0.4);
	}
</style>
