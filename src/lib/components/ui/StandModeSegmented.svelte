<script lang="ts">
	import type { QrStrings } from '#lib/data/qrStrings.ts';
	import { standMode, type ContactMode } from '#lib/services/standMode.svelte.ts';

	const MODE_OPTIONS: ContactMode[] = ['messengers', 'adaptive', 'qr'];

	let { qrStrings }: { qrStrings: QrStrings } = $props();
	const groupName = $props.id();
</script>

<fieldset class="stand-menu" data-testid="qr-stand-menu">
	<legend class="stand-menu-label">{qrStrings.modeLabel}</legend>
	<div class="ios-segmented">
		{#each MODE_OPTIONS as modeOption (modeOption)}
			<label class="ios-segmented-btn" class:active={standMode.mode === modeOption}>
				<input
					type="radio"
					name={groupName}
					value={modeOption}
					checked={standMode.mode === modeOption}
					data-testid="qr-mode-{modeOption}-option"
					onchange={() => standMode.setMode(modeOption)}
				/>
				<span>{qrStrings.modeOptions[modeOption]}</span>
			</label>
		{/each}
	</div>
	<p class="stand-hint">{qrStrings.modeHints[standMode.mode]}</p>
</fieldset>

<style>
	.stand-menu {
		width: 100%;
		margin: 0;
		padding: 12px;
		border-radius: 16px;
		background: rgba(128, 128, 128, 0.14);
		border: 1px solid var(--border-color, rgba(255, 255, 255, 0.16));
		display: flex;
		flex-direction: column;
		gap: 8px;
		text-align: center;
		min-inline-size: 0;
	}

	.stand-menu-label {
		float: left;
		width: 100%;
		padding: 0;
		font-size: 0.82rem;
		font-weight: 600;
		color: var(--text-secondary);
	}

	.ios-segmented {
		display: flex;
		flex-wrap: wrap;
		gap: 3px;
		padding: 3px;
		border-radius: 12px;
		background: rgba(120, 120, 128, 0.24);
	}

	.ios-segmented-btn {
		position: relative;
		flex: 1 1 auto;
		min-width: 0;
		display: inline-flex;
		align-items: center;
		justify-content: center;
		border: 1px solid transparent;
		background: transparent;
		color: var(--text-primary);
		font-size: 0.78rem;
		font-weight: 600;
		line-height: 1.2;
		white-space: nowrap;
		padding: 7px 10px;
		border-radius: 9px;
		cursor: pointer;
		transition:
			background 0.2s ease,
			color 0.2s ease,
			box-shadow 0.2s ease;
	}

	.ios-segmented-btn input {
		position: absolute;
		inset: 0;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	.ios-segmented-btn:has(:focus-visible) {
		outline: 2px solid var(--focus-ring);
		outline-offset: 2px;
	}

	.ios-segmented-btn.active {
		background: rgba(255, 255, 255, 0.92);
		color: #111827;
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
	}

	@media (pointer: coarse) {
		.ios-segmented-btn {
			min-block-size: 44px;
		}
	}

	.stand-hint {
		margin: 0;
		font-size: 0.78rem;
		line-height: 1.35;
		color: var(--text-secondary);
	}
</style>
