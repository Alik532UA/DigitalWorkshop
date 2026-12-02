import type { Language } from '#lib/i18n/LanguageState.svelte.ts';
import type { ContactMode } from '#lib/services/standMode.svelte.ts';

export interface QrStrings {
	title: string;
	subtitle: string;
	messengersLabel: string;
	close: string;
	modeLabel: string;
	modeOptions: Record<ContactMode, string>;
	modeHints: Record<ContactMode, string>;
	qrIconLabel: string;
}

const uk: QrStrings = {
	title: 'Відкрити на іншому пристрої',
	subtitle:
		'Відскануйте QR-код камерою іншого пристрою, щоб відкрити сайт і написати нам у зручному месенджері',
	messengersLabel: 'Або напишіть із цього пристрою',
	close: 'Закрити',
	modeLabel: 'Режим кнопки «Написати»',
	modeOptions: {
		messengers: 'Месенджери',
		adaptive: 'Авто',
		qr: 'QR-код'
	},
	modeHints: {
		messengers: 'На всіх пристроях спочатку показуються месенджери та кнопка QR',
		adaptive: 'На комп’ютері одразу відкривається QR-код, на телефоні — месенджери',
		qr: 'На всіх пристроях одразу відкривається QR-код (режим стенда)'
	},
	qrIconLabel: 'QR-код для іншого пристрою'
};

const en: QrStrings = {
	title: 'Open on another device',
	subtitle:
		'Scan the QR code with another device’s camera to open the site and message us in your preferred app',
	messengersLabel: 'Or message from this device',
	close: 'Close',
	modeLabel: '«Contact» button mode',
	modeOptions: {
		messengers: 'Messengers',
		adaptive: 'Auto',
		qr: 'QR code'
	},
	modeHints: {
		messengers: 'Always shows messengers first with a QR button on all devices',
		adaptive: 'Opens QR code first on desktop, messengers on mobile',
		qr: 'Always opens QR code first on all devices (demo stand mode)'
	},
	qrIconLabel: 'QR code for another device'
};

export function getQrStrings(lang: Language): QrStrings {
	return lang === 'uk' ? uk : en;
}
