import { browser } from '$app/env';
import { storage } from '#lib/services/storage.ts';

/** Мови, для яких у Zakon є всі літери. Той самий перелік — у lib/css/zakon.css. */
const ZAKON_LANGUAGES: readonly string[] = ['uk', 'en', 'en-us', 'pl', 'ga', 'kos', 'pon', 'yap'];

class FontState {
	/** Типовий шрифт — Zakon; «ні» лише тоді, коли людина сама його вимкнула. */
	zakon = $state(true);

	supports(language: string): boolean {
		return ZAKON_LANGUAGES.includes(language);
	}

	init(): void {
		this.zakon = storage.get('font') !== 'previous';
		this.apply();
	}

	toggle(): void {
		this.zakon = !this.zakon;
		storage.set('font', this.zakon ? 'zakon' : 'previous');
		this.apply();
	}

	private apply(): void {
		if (!browser) return;
		if (this.zakon) document.documentElement.removeAttribute('data-font');
		else document.documentElement.setAttribute('data-font', 'previous');
	}
}

export const font = new FontState();
