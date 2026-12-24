import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Свайп по каруселі закінчується разом із дотиком — за будь-якого стану сторінки.
 *
 * `handleTouchEnd` виходив ДО скидання `isSwiping`, якщо сторінка саме гортала
 * слайд (`isScrolling`) або галерея була відкрита. Прапорець лишався піднятим, і
 * карусель їхала за вказівником, хоча ніхто нічого не тримав.
 */
vi.mock('#lib/i18n/LanguageState.svelte.ts', () => ({
	t: {
		current: { current: 'uk' },
		hero: { greeting: '', buttons: {} },
		tabs: {}
	}
}));

// Справжній перелік тягне весь набір іконок, а каруселі він тут не потрібен.
vi.mock('#lib/data/projects.ts', () => ({ PROJECTS: [] }));

// `svelte/motion` питає `prefers-reduced-motion` уже під час імпорту.
vi.stubGlobal('matchMedia', () => ({
	matches: false,
	addEventListener: () => {},
	removeEventListener: () => {}
}));

const { SeaPageState } = await import('./SeaPageState.svelte');

const mouse = (type: string, clientX: number, clientY: number, buttons: number) =>
	new MouseEvent(type, { clientX, clientY, buttons });

describe('перетягування каруселі', () => {
	let state: InstanceType<typeof SeaPageState>;
	const offset = () => state.manualCarouselOffset.target;

	beforeEach(() => {
		vi.useFakeTimers();
		state = new SeaPageState();
		state.windowWidth = 1000;
	});

	it('перевірка жива: із натиснутою кнопкою карусель рухається', () => {
		state.handleTouchStart(mouse('mousedown', 100, 100, 1));
		state.handleMove(mouse('mousemove', 100, 60, 1));
		expect(offset()).not.toBe(0);
	});

	it.each([
		['гортання слайда', () => (state.isScrolling = true)],
		['відкритої галереї', () => (state.isGalleryOpen = true)]
	])('відпускання під час %s закінчує свайп', (_name, block) => {
		state.handleTouchStart(mouse('mousedown', 100, 100, 1));
		block();
		state.handleTouchEnd(mouse('mouseup', 100, 100, 0));

		expect(state.isSwiping).toBe(false);
	});

	it('відпускання під час гортання слайда не перемикає вкладку', () => {
		state.handleTouchStart(mouse('mousedown', 900, 100, 1));
		state.isScrolling = true;
		state.handleTouchEnd(mouse('mouseup', 600, 100, 0));

		expect(state.currentTab).toBe('anchor');
	});

	it('рух без натиснутої кнопки не тягне карусель, навіть якщо mouseup не дійшов', () => {
		state.handleTouchStart(mouse('mousedown', 100, 100, 1));
		state.handleMove(mouse('mousemove', 100, 60, 0));

		expect(state.isSwiping).toBe(false);
		expect(offset()).toBe(0);
	});
});
