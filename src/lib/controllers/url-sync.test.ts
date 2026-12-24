import { flushSync, mount, unmount } from 'svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goto } from '$app/navigation';
import { setUiState } from './UiState.svelte';

/**
 * `?tab=` має одного власника на кожній сторінці.
 *
 * Синхронізація макета писала свою вкладку й на морській сторінці, де параметр
 * веде `SeaPageState`. Зміна теми там повертала в адресу вкладку, з якої
 * сторінку відкрили, — і перезавантаження відкривало не те, що було на екрані.
 */
vi.mock('$app/navigation', () => ({ goto: vi.fn() }));

/** Параметри адреси, яку записала синхронізація після зміни теми на `light`. */
async function paramsAfterThemeChange(ownsTab: boolean): Promise<URLSearchParams> {
	let ui!: ReturnType<typeof setUiState>;
	// `setUiState` ставить контекст, тож кличеться лише всередині компонента.
	const host = mount(
		() => {
			ui = setUiState(() => ownsTab);
			return {};
		},
		{ target: document.body, context: new Map() }
	);
	flushSync();
	ui.theme.set('light');
	flushSync();
	vi.runAllTimers();
	await unmount(host);

	expect(goto, 'синхронізація не відбулася').toHaveBeenCalled();
	return new URL(vi.mocked(goto).mock.lastCall![0] as string).searchParams;
}

describe('синхронізація адреси з макета', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		vi.mocked(goto).mockClear();
		window.history.replaceState({}, '', '/?tab=games');
	});

	afterEach(() => vi.useRealTimers());

	it('на сторінці з власними вкладками зміна теми не чіпає ?tab=', async () => {
		const params = await paramsAfterThemeChange(false);
		expect(params.get('theme')).toBe('light');
		expect(params.get('tab')).toBe('games');
	});

	it('там, де вкладки веде макет, ?tab= записується', async () => {
		const params = await paramsAfterThemeChange(true);
		expect(params.get('theme')).toBe('light');
		expect(params.get('tab')).toBe('about');
	});
});
