import type { HandleClientError } from '@sveltejs/kit/hooks';
import { logService } from '#lib/services/logService.svelte.ts';
import { errorToMessageKey } from '#lib/errors/index.ts';

/**
 * Неперехоплені помилки клієнта (ERROR-HANDLING-v8 § 2.4).
 *
 * Гачок спрацьовує лише на НЕОЧІКУВАНІ помилки: `error()` і `redirect()` через
 * нього не проходять, тож 404 сюди не потрапляє. Перевірка статусу нижче —
 * дешева перестраховка, і прибирати її не варто: без неї кожна помилкова
 * адреса крутить `errorCount` і фарбує службове табло червоним, тобто сигнал
 * «щось зламалося» починає означати «хтось помилився посиланням».
 *
 * **Тут НЕМАЄ Sentry, і це рішення, а не пропуск.** Блок ініціалізації
 * `@sentry/sveltekit` тут стояв і не працював жодного разу: пакета немає в
 * залежностях, тож імпорт писався через змінну з `@vite-ignore`, аби збірка не
 * впала на нерозв'язному модулі. У браузері голий специфікатор не резолвиться
 * в принципі, а `.catch(() => null)` ковтав це мовчки. DSN при цьому не
 * заданий ніде. OBSERVABILITY-v8 має «Пріоритет: optional» і «Скіп-якщо:
 * хобі-проєкт без активних користувачів», тож правильна відповідь — не
 * імітувати трекінг, а не мати його. Збір звітів робить `logService` і кнопка
 * копіювання на службовому таблі.
 */
export const handleError: HandleClientError = ({ error, event, kind }) => {
	if (kind === 'framework' && error.status === 404) return;

	const normalized = error instanceof Error ? error : new Error(String(error));
	if (normalized.message.includes('ResizeObserver loop')) return;
	const key = errorToMessageKey(error);
	logService.error(
		'app',
		`Unhandled client error at ${event?.url?.pathname ?? 'unknown route'} (${key}): ${normalized.message}`
	);

	/*
	 * Порожній рядок НАВМИСНО, а не недогляд. `+error.svelte` показує власний
	 * локалізований текст (`text.genericMessage`), а `error.message` виводить
	 * окремим рядком «деталі» — і лише коли він непорожній. Підставити сюди
	 * текст рантайму означало б показати відвідувачу нутрощі застосунку;
	 * підставити ще одне узагальнене речення — надрукувати два рядки про те
	 * саме.
	 */
	return { message: '' };
};
