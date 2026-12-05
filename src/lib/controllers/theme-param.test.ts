import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isTheme, themeFirstFrame } from './UiState.svelte';

/**
 * SECURITY-v8 § 1.3 — зовнішнє значення теми відкидається, а не підставляється.
 *
 * До 2026-08-14 `?theme=` читався так:
 *
 *     const themeParam = params.get('theme') as ThemeType;
 *     const saved = themeParam || storage.get('theme') as ThemeType || 'dark';
 *
 * `as` нічого не звіряє. Посилання `?theme=zzz` доводило довільний рядок до
 * `setAttribute('data-theme', …)` і до `storage.set('theme', …)`. Записане
 * значення переживає перезавантаження, тому один клік ламав тему відвідувачу
 * назавжди: під неіснуючий `data-theme` немає жодного CSS-правила.
 */
describe('тема з зовнішнього джерела', () => {
	it.each(['dark', 'light', 'colorful'])('«%s» приймається', (value) => {
		expect(isTheme(value)).toBe(true);
	});

	it.each([
		['zzz', 'довільний рядок із ?theme='],
		['', 'порожній параметр'],
		['DARK', 'інший регістр — у CSS селектор регістрозалежний'],
		['dark light', 'два значення в одному параметрі'],
		['__proto__', "ключ, небезпечний для об'єктного доступу"]
	])('«%s» відкидається (%s)', (value) => {
		expect(isTheme(value)).toBe(false);
	});

	it.each([null, undefined, 0, {}, []])('%o відкидається', (value) => {
		expect(isTheme(value)).toBe(false);
	});
});

/**
 * Інлайн-скрипт першого кадру працює до модулів, тому бере ключ і мапу теми
 * з метаданих layout та не дублює перелік тем.
 */
describe('інлайн-скрипт першого кадру (app.html)', () => {
	const html = readFileSync('src/app.html', 'utf8');

	it('читає ключ і схему теми з метаданих, не складаючи ключ у скрипті', () => {
		expect(html).toContain('meta[name="theme-first-frame"]');
		expect(html).toContain('localStorage.getItem(data.key)');
		expect(html).toContain('Object.prototype.hasOwnProperty.call(data.scheme, saved)');
		expect(html).not.toContain('const THEMES =');
	});

	it('metadata scheme matches the ThemeType guard', () => {
		const firstFrame = themeFirstFrame('digitalworkshop-dev_');
		expect(Object.keys(firstFrame.scheme).sort()).toEqual(['colorful', 'dark', 'light']);
		for (const theme of Object.keys(firstFrame.scheme)) {
			expect(isTheme(theme), `«${theme}» у схемі не є валідною темою`).toBe(true);
		}
		expect(firstFrame.key).toBe('digitalworkshop-dev_theme');
	});
});
