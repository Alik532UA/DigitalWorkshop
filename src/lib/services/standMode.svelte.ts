import { browser } from '$app/environment';
import { SvelteURL } from 'svelte/reactivity';
import { storage } from './storage';

export type ContactMode = 'messengers' | 'adaptive' | 'qr';

/** Ключ у сховищі. Префікс проєкту додає фасад (`digitalworkshop_`). */
const STORAGE_KEY = 'standMode';

/** Службові параметри, які не повинні потрапляти в QR-код для іншого пристрою. */
const STRIPPED_PARAMS = ['stand', 'debug', 'hotkeys'] as const;

/**
 * Будує URL для QR-коду на основі поточної адреси, зберігаючи мову, вкладку
 * та слайд, але прибираючи службові параметри стенда/налагодження.
 */
export function buildQrTargetUrl(rawUrl: string): string {
	try {
		const url = new SvelteURL(rawUrl);
		for (const param of STRIPPED_PARAMS) {
			url.searchParams.delete(param);
		}
		return url.toString();
	} catch {
		return rawUrl;
	}
}

/**
 * Визначає, чи пристрій є телефоном / сенсорним / вузьким екраном.
 * У режимі `adaptive` таким пристроям показуємо одразу месенджери,
 * а комп'ютерам із мишею — одразу QR-код.
 */
export function isMobileOrTouchDevice(): boolean {
	if (!browser) return false;
	const hasCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
	return hasCoarsePointer || window.innerWidth <= 768;
}

function parseStoredMode(raw: string | null): ContactMode {
	if (raw === 'messengers' || raw === '0') return 'messengers';
	if (raw === 'qr' || raw === '1') return 'qr';
	return 'adaptive';
}

class StandModeState {
	/**
	 * Режим роботи кнопок зв'язку:
	 * - `messengers`: всюди месенджери + кнопка QR
	 * - `adaptive` (типовий): на ПК одразу QR-код, на телефоні — месенджери + кнопка QR
	 * - `qr`: всюди одразу QR-код (режим демонстраційного стенда)
	 */
	mode = $state<ContactMode>('adaptive');
	modalOpen = $state(false);

	constructor() {
		if (browser) {
			this.mode = parseStoredMode(storage.get(STORAGE_KEY));
		}
	}

	/** Чи має зараз натискання «Написати» одразу відкривати QR-модалку. */
	get enabled(): boolean {
		if (this.mode === 'qr') return true;
		if (this.mode === 'messengers') return false;
		return !isMobileOrTouchDevice();
	}

	/**
	 * Застосовує `?stand=` (`messengers` | `adaptive` | `qr` | `1` | `0`) з URL
	 * і зберігає вибір у `localStorage`.
	 */
	applyParam(value: string | null): void {
		if (value === '1' || value === 'qr') this.setMode('qr');
		else if (value === '0' || value === 'messengers') this.setMode('messengers');
		else if (value === 'adaptive') this.setMode('adaptive');
	}

	setMode(mode: ContactMode): void {
		this.mode = mode;
		storage.set(STORAGE_KEY, mode);
	}

	openModal(): void {
		this.modalOpen = true;
	}

	closeModal(): void {
		this.modalOpen = false;
	}

	/**
	 * Перехоплює клік по кнопці зв'язку: якщо активний QR-пріоритет
	 * (`qr` або `adaptive` на ПК), відкриває QR-модалку замість переходу в Telegram.
	 */
	handleContactClick(event: MouseEvent): boolean {
		if (!this.enabled) return false;
		event.preventDefault();
		event.stopPropagation();
		this.openModal();
		return true;
	}
}

export const standMode = new StandModeState();
