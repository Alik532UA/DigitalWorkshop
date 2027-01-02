import { browser } from '$app/env';
import { storage } from '#lib/services/storage.ts';

/** Мови, для яких у Zakon є всі літери. Той самий перелік — у lib/css/zakon.css. */
const ZAKON_LANGUAGES: readonly string[] = ['uk', 'en', 'en-us', 'pl', 'ga', 'kos', 'pon', 'yap'];

class FontState {
	/** Zakon замість типового шрифту: «так» лише тоді, коли людина сама увімкнула. */
	zakon = $state(false);

	supports(language: string): boolean {
		return ZAKON_LANGUAGES.includes(language);
	}

	init(): void {
		this.zakon = storage.get('font') === 'zakon';
		this.apply();
	}

	toggle(): void {
		this.zakon = !this.zakon;
		storage.set('font', this.zakon ? 'zakon' : 'default');
		this.apply();
	}

	private apply(): void {
		if (!browser) return;
		if (this.zakon) document.documentElement.setAttribute('data-font', 'zakon');
		else document.documentElement.removeAttribute('data-font');
	}
}

export const font = new FontState();
