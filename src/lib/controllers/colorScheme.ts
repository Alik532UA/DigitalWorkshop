/**
 * Спільні константи тем без рун (UI-UX-v11 § 1.1, PROJECT-STRUCTURE-v11 § 5.1):
 * їх імпортують контролер `UiState.svelte.ts`, кореневий макет (мета-тег
 * `theme-first-frame`) і тести.
 */
export type ThemeType = 'dark' | 'light' | 'colorful';

export const THEMES: readonly ThemeType[] = ['dark', 'light', 'colorful'];

/** Ключ сховища без префікса (префікс додає фасад або `themeFirstFrame`). */
export const THEME_KEY = 'theme';

/**
 * SECURITY-v11 § 1.3: перевіряє вхідне значення теми й відкидає непридатне
 * замість небезпечного `as ThemeType`.
 */
export function isTheme(value: unknown): value is ThemeType {
	return typeof value === 'string' && (THEMES as readonly string[]).includes(value);
}

/**
 * Мапа `data-theme` → значення `<meta name="color-scheme">`.
 * `only light` запобігає примусовому Auto Dark Theme у Chrome на Android.
 */
export const THEME_SCHEME: Readonly<Record<ThemeType, 'only light' | 'dark'>> = {
	dark: 'dark',
	light: 'only light',
	colorful: 'only light'
};

export function themeFirstFrame(storagePrefix: string) {
	return { key: `${storagePrefix}${THEME_KEY}`, fontKey: `${storagePrefix}font`, scheme: THEME_SCHEME };
}
