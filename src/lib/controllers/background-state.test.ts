import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BackgroundState, TabState } from './UiState.svelte';

/**
 * Вибір фону живе в адресі, а не у сховищі.
 *
 * Читання збереженого фону прибрали свідомо (вкладка відкривається зі своїм
 * типовим), а запис лишився: ключ `backgroundType` писали й не читав ніхто.
 */
describe('фон сторінки', () => {
	const setItem = vi.fn();

	beforeEach(() => {
		setItem.mockClear();
		vi.stubGlobal('localStorage', { getItem: () => null, setItem, removeItem: () => {} });
		window.history.replaceState({}, '', '/');
	});

	afterEach(() => vi.unstubAllGlobals());

	it('вибір застосовується й нічого не пише у сховище', () => {
		const background = new BackgroundState();
		background.set(1);

		expect(background.type).toBe(1);
		expect(setItem).not.toHaveBeenCalled();
	});

	it('фон з адреси має перевагу над типовим для вкладки', () => {
		window.history.replaceState({}, '', '/?bg=particles');
		const background = new BackgroundState();
		background.init(new TabState());

		expect(background.type).toBe(1);
	});

	it('без параметра береться типовий фон вкладки', () => {
		const background = new BackgroundState();
		background.init(new TabState());

		expect(background.type).toBe(2);
	});
});
