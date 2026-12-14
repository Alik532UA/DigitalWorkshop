import { browser } from '$app/env';
import { storage } from '#lib/services/storage.ts';
import { logService } from '#lib/services/logService.svelte.ts';
import {
	BETA_CHECKS,
	BETA_TABS,
	type BetaCheck,
	type Coverage,
	type Mark,
	type Vote
} from '#lib/data/betaChecklist.ts';

/**
 * Стан чеклиста бета-тестування (BETA-CHECKLIST-v8 § 3, § 6).
 *
 * Відповіді лежать у сховищі браузера, кнопка складає з них текст. Збирати на
 * сервер означало б таблицю, правила доступу до неї й чужі імена в ній — заради
 * даних, яких поки ніхто не читає. Рішення дешево скасувати: агрегація
 * доклеюється пізніше, не переписуючи сторінку.
 */
const STORAGE_KEY = 'beta_marks';

/** Скільки кнопка тримає підпис «скопійовано». Читає й тест поводження таймера. */
const COPIED_LABEL_MS = 2000;

/**
 * Версія збірки, якою підписується кожна позначка (§ 3.1).
 *
 * Без підпису галочка «працює» з-перед сорока комітів виглядає точно так само,
 * як сьогоднішня, і список поступово стає звітом про минуле, який читають як
 * звіт про теперішнє. Значення інжектує Vite з `package.json`; хардкод тут
 * заборонений і його стежить `src/version.test.ts`.
 */
const CURRENT_VERSION = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : 'unknown';

/**
 * Порядок рівнів покриття, і він не косметичний (§ 3):
 *
 *  - людина витрачається спершу там, де машини немає;
 *  - середній рівень — готовий беклог перевірок, а не «треба більше тестів»;
 *  - останній лишається як КОНТРОЛЬНА ГРУПА: помилка, знайдена в покритому
 *    місці, — це звіт про дефект ТЕСТА, і новина гірша за звичайний баг, бо
 *    знецінює всі зелені прогони.
 */
export const COVERAGE_ORDER: readonly Coverage[] = ['manual', 'testable', 'covered'];

/**
 * Підписи станів у ЗВІТІ — лише українською, і це не забутий переклад.
 *
 * Звіт читає той, хто розбирає збій, тобто автор проєкту; інтерфейс сторінки
 * двомовний, а текст звіту — ні, інакше та сама позначка приїжджала б двома
 * різними словами залежно від того, якою мовою тестувальник відкрив сторінку, і
 * шукати її в пачці звітів стало б неможливо.
 */
const VOTE_LABEL: Record<Vote, string> = {
	fail: 'НЕ ПРАЦЮЄ',
	unclear: 'НЕ ЗРОЗУМІЛО',
	skip: 'ПРОПУЩЕНО',
	ok: 'ПРАЦЮЄ'
};

const REPORT_ORDER: Record<Vote, number> = { fail: 0, unclear: 1, skip: 2, ok: 3 };

/**
 * Поламане вгорі: звіт читають зверху, і найдорожче в ньому — перші рядки.
 */
const weightOf = (vote: Vote): number => REPORT_ORDER[vote] ?? 99;

export const tabOf = (check: BetaCheck): string => check.id.split('_')[0];

/**
 * Локатор пункта — з його `id`, у kebab-case (§ 5.6, TESTID-AND-NAMING-v9 § 1.2).
 *
 * До 9.3 канон радив СТАЛІ назви — `beta-check-item`, `beta-vote-ok-btn`, — і цей
 * проєкт їх послухався. Рядок чеклиста малюється по разу на пункт, тож на вкладці
 * з 19 пунктами під одним локатором опинялося 19 елементів: `getByTestId` кидає
 * `strict mode violation`, і перевірку доводилося писати через `.nth()`, тобто
 * прив'язаною до порядку, який змінюється першою ж вставкою. Тут це навіть
 * встигло вирости у власний ALLOWLIST «законних дублікатів» у
 * `tests/testid-runtime.spec.ts` — шість імен, які гейт мусив пробачати.
 *
 * `id` пункта при цьому НЕ змінюється (§ 2.2), тобто нікому не стирається
 * прогрес: міняється лише атрибут у розмітці.
 */
export const tidOf = (id: string): string => id.replace(/_/g, '-');

/**
 * Прочитане зі сховища — НЕДОВІРЕНИЙ ВВІД (§ 8.6).
 *
 * Ключ переживає і зміну чеклиста, і зміну формату позначки, і сусідні проєкти
 * на тому самому origin. Найчастіший випадок безневинний і найгірший: пункт
 * ПРИБРАЛИ з чеклиста, а позначка лишилася — вона рахувалася б у знаменнику
 * `Object.keys(this.marks).length` у звіті й давала б «MARKED: 40 of 37», число,
 * яке не означає нічого й не має де виправитися.
 *
 * Фільтрується і склад (`id` мусить бути в чеклисті), і форма: у сховищі може
 * лежати позначка старого формату або чужий ключ.
 */
const VOTES: readonly Vote[] = ['ok', 'fail', 'unclear', 'skip'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === 'object' && value !== null && !Array.isArray(value);

function readMarks(): Record<string, Mark> {
	const raw = storage.getJSON(STORAGE_KEY, isRecord);
	if (!raw) return {};

	const known = new Set(BETA_CHECKS.map((check) => check.id));
	const out: Record<string, Mark> = {};
	for (const [id, value] of Object.entries(raw)) {
		if (!known.has(id)) continue;
		if (typeof value === 'object' && value !== null) {
			const m = value as Record<string, unknown>;
			const vote = m.vote === 'weird' ? 'unclear' : m.vote;
			if (VOTES.includes(vote as Vote) && typeof m.version === 'string') {
				out[id] = { vote: vote as Vote, version: m.version };
			}
		}
	}
	return out;
}

export class BetaChecklistState {
	marks = $state<Record<string, Mark>>({});
	activeTab = $state<string>(BETA_TABS[0].id);

	/**
	 * Звіт текстом у полі — запасний шлях, коли буфер обміну відмовив (§ 6.2).
	 * `navigator.clipboard.writeText` відмовляє буденно: вкладка не у фокусі,
	 * сторінка не через https, немає дозволу. Порожній рядок означає «поля не
	 * показуємо».
	 */
	fallbackReport = $state('');
	copied = $state(false);

	/**
	 * Таймер, що гасить підпис «скопійовано» (PERFORMANCE-v8 § 6, SVELTE-CORE-v8
	 * § 1.4: скидання гасить не лише значення, а й усе, що стан запустив).
	 *
	 * Доти `setTimeout` викликався без збереження дескриптора, і це давало два
	 * різні дефекти, а не один:
	 *
	 *  1. **Другий клік гасив власне підтвердження достроково.** Натиснути двічі
	 *     протягом двох секунд — звичайна річ, коли не помітив реакції. Перший
	 *     таймер лишався живим і збивав `copied` у `false` через 2 с ПІСЛЯ
	 *     ПЕРШОГО кліку, тобто підпис від другого зникав майже одразу. Виглядало
	 *     це як «кнопка блимнула і нічого не сталося» — саме той стан, через який
	 *     людина тисне втретє.
	 *  2. **Таймер переживав сторінку.** Пішовши з чеклиста одразу після
	 *     копіювання, відвідувач лишав спрацювання, яке пише в поле знищеного
	 *     контролера.
	 */
	private copiedTimer: ReturnType<typeof setTimeout> | undefined;

	/**
	 * Чи зведена кнопка стирання (§ 6.3).
	 *
	 * «Стерти позначки» — ЄДИНА незворотна дія на сторінці, і вона стоїть у тому
	 * самому рядку, що й «скопіювати звіт», до якого тягнуться щоразу. Ціна
	 * помилки несиметрична: година роботи проти одного зайвого кліка.
	 *
	 * Не `confirm()`: нативний діалог блокує потік, виглядає чужим у будь-якій
	 * темі, не перекладається на 42 мови й у headless вимагає окремого обробника,
	 * тобто ускладнює e2e § 5.7 на рівному місці.
	 */
	clearArmed = $state(false);

	/**
	 * МОВА ЧЕКЛИСТА, обрана на самій сторінці (§ 8.3, `BETA-OWN-LANG-BTN`).
	 *
	 * Живе в контролері, а не в сторінці, з двох причин. Перша технічна:
	 * `+page.svelte` уже тримає локальну змінну `state`, і `$state` поруч із нею
	 * дає `store_rune_conflict`. Друга по суті: вибір мови — такий самий стан
	 * чеклиста, як активна вкладка, і місце йому тут.
	 *
	 * `null` означає «як на сайті»: доки кнопку не натиснули, поведінка та сама,
	 * що була.
	 */
	checklistLanguage = $state<'uk' | 'en' | null>(null);

	constructor() {
		// Фасад сам має guard на browser і не кидає, тож зайвої перевірки тут не
		// треба; зіпсоване значення він віддає як відсутнє (UI-UX-v8 § 1.1). А от
		// СКЛАД прочитаного фасад не знає — його звіряє `readMarks()` (§ 8.6).
		this.marks = readMarks();
	}

	/** Пункти вкладки в порядку показу: рівень покриття, далі порядок оголошення. */
	checksOf(tabId: string): BetaCheck[] {
		const own = BETA_CHECKS.filter((check) => tabOf(check) === tabId);
		// Стабільне сортування зберігає порядок оголошення всередині рівня — він
		// тематичний, і без цього розділи вкладки розсипалися б.
		return [...own].sort(
			(a, b) => COVERAGE_ORDER.indexOf(a.coverage) - COVERAGE_ORDER.indexOf(b.coverage)
		);
	}

	markOf(id: string): Mark | undefined {
		return this.marks[id];
	}

	/**
	 * Позначка з іншої версії НЕ зникає — вона все ще щось означає, — але
	 * підписується як стороння й не рахується в поступі цієї версії (§ 3.1).
	 */
	isStale(id: string): boolean {
		const mark = this.marks[id];
		return mark !== undefined && mark.version !== CURRENT_VERSION;
	}

	/** Повторне натискання того самого стану знімає позначку — це «не перевірено». */
	vote(id: string, vote: Vote): void {
		const next = { ...this.marks };
		if (next[id]?.vote === vote && next[id]?.version === CURRENT_VERSION) {
			delete next[id];
		} else {
			next[id] = { vote, version: CURRENT_VERSION };
		}
		this.marks = next;
		this.persist();
	}

	/**
	 * Стирання у два кроки (§ 6.3): перший виклик лише зводить кнопку, другий
	 * стирає. Повертає `true`, коли позначки справді зникли, — сторінці це
	 * потрібно, щоб не гасити підпис звіту на першому натисканні.
	 */
	requestClear(): boolean {
		if (!this.clearArmed) {
			this.clearArmed = true;
			this.rearm();
			return false;
		}
		this.clear();
		return true;
	}

	/**
	 * Зведення знімається САМО через п'ять секунд (§ 6.3.1, `BETA-CLEAR-DISARM`).
	 *
	 * `disarmClear()` існував і його не кликав ніхто: кнопка лишалася зведеною
	 * до перезавантаження, тобто наступний прихід на сторінку починався з того,
	 * що між усією роботою і порожнім списком стоїть ОДНЕ натискання — і вигляд
	 * кнопки про це вже не кричав, бо людина не бачила, як вона зводилася.
	 */
	private armTimer: ReturnType<typeof setTimeout> | undefined;

	private rearm(): void {
		clearTimeout(this.armTimer);
		this.armTimer = setTimeout(() => (this.clearArmed = false), 5000);
	}

	/** Знімає зведення, не стираючи нічого: кнопка не лишається зарядженою. */
	disarmClear(): void {
		clearTimeout(this.armTimer);
		this.clearArmed = false;
	}

	clear(): void {
		this.marks = {};
		this.fallbackReport = '';
		clearTimeout(this.armTimer);
		this.clearArmed = false;
		storage.remove(STORAGE_KEY);
	}

	/**
	 * Знімає все, що контролер запустив. Кличе сторінка з `onDestroy`.
	 *
	 * Окремий метод, а не `clear()`: скидання відповідей і знищення сторінки —
	 * різні події, і `clear()` не має права гасити підтвердження копіювання, яке
	 * саме зараз показане.
	 */
	dispose(): void {
		clearTimeout(this.copiedTimer);
		this.copiedTimer = undefined;
		clearTimeout(this.armTimer);
		this.armTimer = undefined;
	}

	/** Скільки пунктів вкладки позначено ЦІЄЮ версією збірки. */
	progressOf(tabId: string): { done: number; total: number } {
		const own = BETA_CHECKS.filter((check) => tabOf(check) === tabId);
		const done = own.filter((check) => this.marks[check.id]?.version === CURRENT_VERSION).length;
		return { done, total: own.length };
	}

	get progress(): { done: number; total: number } {
		const done = BETA_CHECKS.filter(
			(check) => this.marks[check.id]?.version === CURRENT_VERSION
		).length;
		return { done, total: BETA_CHECKS.length };
	}

	get staleCount(): number {
		return Object.values(this.marks).filter((mark) => mark.version !== CURRENT_VERSION).length;
	}

	get version(): string {
		return CURRENT_VERSION;
	}

	/**
	 * Текст звіту: версія, час в ISO, пристрій, мова, тема — і ЛИШЕ позначені
	 * пункти. Перелік недивленого зробив би звіт нечитним (§ 6.1).
	 *
	 * Час в ISO, а не `toLocaleString()`: звіт читає той, хто розбирає збій, а не
	 * відвідувач, який його скопіював. Голий `toLocaleString()` форматує в локалі
	 * БРАУЗЕРА, і на сайті з 42 мовами 03.08 чи 08.03 нічим не розрізнити.
	 */
	buildReport(language: string): string {
		const theme = browser ? (document.documentElement.dataset.theme ?? 'unknown') : 'unknown';

		const header = [
			'--- BETA CHECKLIST REPORT ---',
			`VERSION: ${CURRENT_VERSION}`,
			// Одноразова позначка часу, а не реактивний стан: значення читається
			// один раз при складанні тексту й нікуди більше не потрапляє. Правило
			// стежить за мутабельним `Date` у стані компонента, і тут його
			// спрацювання — хибне; борг у `eslint.config.js` від цього не росте.
			// eslint-disable-next-line svelte/prefer-svelte-reactivity
			`DATE: ${new Date().toISOString()}`,
			`LANGUAGE: ${language}`,
			`THEME: ${theme}`,
			`DEVICE: ${browser ? navigator.userAgent : 'SSR'}`,
			`MARKED: ${Object.keys(this.marks).length} of ${BETA_CHECKS.length}`,
			'---'
		].join('\n');

		const marked = BETA_CHECKS.filter((check) => this.marks[check.id]).sort(
			(a, b) => weightOf(this.marks[a.id].vote) - weightOf(this.marks[b.id].vote)
		);

		if (marked.length === 0) {
			return `${header}\n(нічого не позначено)`;
		}

		const lines = marked.map((check) => {
			const mark = this.marks[check.id];
			const tab = BETA_TABS.find((t) => t.id === tabOf(check));
			const stale =
				mark.version === CURRENT_VERSION ? '' : ` [позначено на версії ${mark.version}]`;

			const block = [
				`[${VOTE_LABEL[mark.vote]}] ${check.id} (${tab?.title.uk ?? tabOf(check)})${stale}`,
				`    ${check.text.uk}`
			];

			// Контрольна група: збій у покритому місці — це звіт про дефект ТЕСТА, і
			// у звіті він мусить бути видний окремим рядком, бо знецінює зелені
			// прогони, а не лише цей пункт.
			if (check.coverage === 'covered' && mark.vote !== 'ok') {
				block.push(
					`    !!! ПУНКТ ПОКРИТО АВТОТЕСТОМ ${check.test} —`,
					'        тест не побачив цієї помилки'
				);
			}

			return block.join('\n');
		});

		return `${header}\n${lines.join('\n\n')}`;
	}

	/**
	 * Копіює звіт у буфер; при відмові показує його текстом у полі поруч.
	 *
	 * Перша версія в такому разі лише писала в лог — кнопка виглядала натиснутою,
	 * а звіту не було НІДЕ, тобто вся робота тестувальника зникала на останньому
	 * кроці (§ 6.2). Тому запасний шлях не «краще б мати», а обов'язковий.
	 */
	async copyReport(language: string): Promise<void> {
		const report = this.buildReport(language);

		try {
			// Гард на сам API: поза https `navigator.clipboard` не існує, і звертання
			// до `.writeText` кинуло б TypeError, а не відмову в дозволі.
			if (!navigator.clipboard?.writeText) throw new Error('clipboard unavailable');
			await navigator.clipboard.writeText(report);
			this.fallbackReport = '';
			this.copied = true;
			// Перевзвід, а не другий таймер: інакше попередній гасить підпис, який
			// поставив цей клік.
			clearTimeout(this.copiedTimer);
			this.copiedTimer = setTimeout(() => {
				this.copied = false;
				this.copiedTimer = undefined;
			}, COPIED_LABEL_MS);
		} catch (error) {
			// `warn`, не `error`: відсутній буфер обміну — стан середовища, а не збій
			// застосунку (DEBUGGING-v8 § 1.3).
			logService.warn(
				'ui',
				'Clipboard write for the beta report failed; showing text instead',
				error
			);
			this.fallbackReport = report;
		}
	}

	private persist(): void {
		// Фасад повертає false, якщо не зберіг (приватний режим, квота). Втратити
		// збереження прийнятно; втратити сторінку — ні, тому виняток сюди не летить.
		// `$state.snapshot`, а не сам проксі (SVELTE-CORE-v9 § 1.6
		// `SC-SNAPSHOT-BOUNDARY`): `setJSON` — це `JSON.stringify` у фасаді, тобто
		// межа серіалізації. `stringify` проксі пробачає, решта стоків — ні, і
		// звичка мусить бути одна на всі.
		if (!storage.setJSON(STORAGE_KEY, $state.snapshot(this.marks))) {
			logService.warn('storage', 'Beta checklist progress was not saved: storage is unavailable');
		}
	}
}
