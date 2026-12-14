/**
 * Чеклист бета-тестування як ДАНІ (BETA-CHECKLIST-v8).
 *
 * Автотести перевіряють те, що вміє перевірити машина. Половину роботи вони не
 * роблять і не зроблять: чи не темніє сторінка через мить після появи, чи
 * натискається кнопка пальцем, чи чути шум моря на iPhone, чи не інвертує
 * кольори системний темний режим на чужому телефоні. Ця половина не має
 * власника — і доброзичлива людина, яка згодилася потикати сайт, вигадує собі
 * роботу сама.
 *
 * Тут вона описана списком. Не текстовим файлом: текст ніхто не звіряє з кодом,
 * він застаріває мовчки й починає казати «перевірено» про те, чого вже немає.
 * Інваріанти — у `src/beta-checklist.test.ts`.
 *
 * ## Чому тексти НЕ в словниках інтерфейсу
 *
 * Їх десятки, вони змінюються іншим циклом, а паритет 42 мов зробив би кожну
 * правку сорокадвократною (I18N-v8 § 3.4 називає масовий машинний переклад
 * окремою сутністю). Тому дві мови в даних, і тип не дає забути англійську;
 * решта мов бачить англійський текст.
 *
 * ## Чому подвійні лапки в частині рядків
 *
 * Апостроф в українському тексті — U+0027, один вид на весь проєкт (§ 5.4:
 * `об'єкт` і `об’єкт` для пошуку різні рядки, а шукати пункт за словом зі звіту
 * доводиться щоразу). Всередині одинарних лапок він закрив би рядок, тому такі
 * рядки — у подвійних. `prettier` із `singleQuote: true` їх такими й лишає.
 */

/** Два тексти в ОДНОМУ об'єкті: відповідність вимагає тип, а не окреме правило. */
export interface Localized {
	uk: string;
	en: string;
}

export interface LocalizedSteps {
	uk: readonly string[];
	en: readonly string[];
}

/**
 * Чи може цей пункт перевірити машина.
 *
 * Рівень визначається тим, що тест СПРАВДІ доводить, а не темою. «Жоден напис не
 * зливається з тлом» не є `covered` через тест «у кожної теми повний набір
 * токенів»: набір токенів і контраст їхніх ЗНАЧЕНЬ — різні твердження.
 */
export type Coverage =
	/** Око, палець, друга людина, справжній телефон. Машиною не міряється. */
	| 'manual'
	/** Покрити можна, покриття НЕМА. Це готовий беклог перевірок із назвами. */
	| 'testable'
	/** Покрито; файл названий, і його існування перевіряється. */
	| 'covered';

export type Vote = 'ok' | 'fail' | 'unclear' | 'skip';

/** Позначка несе версію збірки — інакше список стає звітом про минуле. */
export interface Mark {
	vote: Vote;
	version: string;
}

export interface BetaCheck {
	/**
	 * Форма `{вкладка}_{номер}`, стабільна НАЗАВЖДИ: у ній лежить прогрес людини.
	 * Перейменувати `sea_7` означає стерти комусь позначку. Нові пункти
	 * дописуються з новим номером; перенумеровувати наявні не можна навіть тоді,
	 * коли порядок змінився. Номер, який видно на сторінці, малюється з позиції.
	 */
	id: string;
	/** Розділ у межах вкладки. Непорожній: пункт мусить кудись належати. */
	category: Localized;
	text: Localized;
	steps?: LocalizedSteps;
	coverage: Coverage;
	/** Обов'язковий для `covered`, заборонений для решти. */
	test?: string;
	/** Обов'язковий там, де в тексті є «натисн»: інакше пункт неперевірний. */
	testid?: string;
	/** Перевірка МЕЖІ — «не мусить». Обов'язкова хоча б одна в кожній вкладці. */
	negative?: true;
}

export interface BetaTab {
	id: string;
	title: Localized;
	/**
	 * Теки маршрутів, які ця вкладка заявляє. Саме маршрути, а не сторінка
	 * словами: перелік маршрутів у проєкті вже є — це `src/routes/` — і його
	 * ніхто не забуде поповнити, бо без нього сторінки просто не буде. Другий
	 * список, узгоджений руками, розійшовся б із першим на першій же адресі.
	 */
	routes: readonly string[];
}

/**
 * Маршрути, яким вкладка не потрібна — явним переліком, а не відсутністю рядка.
 * Інакше «забули» і «вирішили не перевіряти» виглядають однаково.
 */
export const BETA_UNCOVERED_ROUTES: readonly string[] = [
	// Сама сторінка чеклиста. Пункт «відкрийте чеклист і подивіться, чи він
	// відкрився» не додає нічого: якщо вона не відкрилася, читати його ніде.
	'beta-test-checklists'
];

export const BETA_TABS: readonly BetaTab[] = [
	{
		id: 'common',
		title: { uk: 'Спільне для сайту', en: 'Site-wide' },
		// Теми, мова, клавіатура й сховище живуть на обох сторінках, тому вкладка
		// не заявляє жодного маршруту: інакше вона відібрала б його в тієї, що
		// перевіряє саму сторінку.
		routes: []
	},
	{
		id: 'sea',
		title: { uk: 'Головна сторінка', en: 'Main page' },
		routes: ['[[lang=lang]]']
	},
	{
		id: 'archive',
		title: { uk: 'Архів 2026-04', en: 'Archive 2026-04' },
		routes: ['2026-04']
	}
];

/**
 * Пункти. Порядок оголошення всередині рівня покриття — тематичний, і сортування
 * його зберігає.
 *
 * Кожен пункт написаний після читання коду, а не замість (§ 7.2): вигаданий
 * пункт коштує двічі — його перевіряють, а потім розбирають звіт про справний
 * код.
 */
export const BETA_CHECKS: readonly BetaCheck[] = [
	// ---------------------------------------------------------------- common
	{
		id: 'common_1',
		category: { uk: 'Теми', en: 'Themes' },
		text: {
			uk: 'Відкрийте сайт у новому приватному вікні на пристрої, де в системі вибрано СВІТЛУ тему. Сторінка мусить бути світлою — і НЕ мусить потемніти через мить після появи.',
			en: 'Open the site in a fresh private window on a device whose system theme is LIGHT. The page must come up light — and must NOT turn dark a moment after it appears.'
		},
		coverage: 'covered',
		test: 'src/lib/controllers/theme-init.test.ts',
		negative: true
	},
	{
		id: 'common_9',
		category: { uk: 'Теми', en: 'Themes' },
		/*
		 * Локатора тут немає, бо й дії немає: пункт просить НАВЕСТИ курсор і
		 * нічого не чіпати. Саме в цьому й суть перевірки — показ теми мусить
		 * статися без вибору й безслідно зникнути, щойно курсор піде.
		 */
		text: {
			uk: "На комп'ютері наведіть курсор на кнопку теми, якою ЗАРАЗ не користуєтесь, і нічого не чіпайте. Сторінка мусить показати цю тему цілком, а щойно курсор піде — повернутися до попередньої. Самі кнопки мусять бути пофарбовані кожна під СВОЮ тему, а не всі під поточну.",
			en: 'On a desktop, hover the button of a theme you are NOT using and touch nothing. The page must show that theme in full and return to the previous one as soon as the pointer leaves. The buttons themselves must each be coloured in THEIR OWN theme, not all in the current one.'
		},
		steps: {
			uk: [
				'Відкрийте сторінку «/2026-04/» та натисніть кнопку налаштувань (шестірня) у верхній шапці.',
				'Зверніть увагу на три кнопки в групі «Тема»: кожна має бути пофарбована у кольори власної теми.',
				'Наведіть курсор миші на неактивну кнопку теми без натискання і заберіть курсор, перевіряючи повернення попередньої теми.'
			],
			en: [
				'Open the «/2026-04/» page and press the settings (gear) button in the top header.',
				'Check that each of the three buttons under «Theme» is styled in its own theme colours.',
				'Hover an inactive theme button without clicking, then move the pointer away to confirm the previous theme returns.'
			]
		},
		coverage: 'manual'
	},
	{
		id: 'common_2',
		category: { uk: 'Теми', en: 'Themes' },
		text: {
			uk: 'Перемкніть тему тричі підряд: темна, світла, кольорова. У кожній із трьох прочитайте дрібний сірий текст під заголовками — жоден напис не мусить зливатися з тлом.',
			en: 'Switch the theme three times over: dark, light, colourful. In each one read the small grey text under the headings — no text may blend into the background.'
		},
		steps: {
			uk: [
				'На сторінці «/2026-04/» відкрийте налаштування (шестірня в шапці) й по черзі оберіть темну, світлу та кольорову теми.',
				'У кожній темі прочитайте дрібний другорядний текст під заголовками та на картках, переконуючись у достатньому контрасті.'
			],
			en: [
				'On «/2026-04/» open settings (gear icon in header) and switch across dark, light, and colourful themes.',
				'In each theme, read the secondary muted text beneath headings and cards to ensure none blends into the background.'
			]
		},
		coverage: 'manual'
	},
	{
		id: 'common_3',
		category: { uk: 'Теми', en: 'Themes' },
		text: {
			uk: 'Змініть тему в системі, поки сайт відкритий і ви ще НЕ натискали кнопку теми на сторінці. Сайт мусить перемкнутися разом із системою. Після того, як ви обрали тему на сторінці самі, він більше НЕ мусить слухати систему.',
			en: 'Change the system theme while the site is open and you have NOT yet picked a theme on the page. The site must follow the system. Once you have picked a theme yourself, it must NOT follow the system any more.'
		},
		steps: {
			uk: [
				'У чистому приватному вікні відкрийте сайт (або очистьте сховище сторінки), не чіпаючи кнопок теми.',
				'Змініть тему оформлення в налаштуваннях ОС і перевірте, що сайт одразу підхопив зміну.',
				'Потім виберіть іншу тему на сторінці «/2026-04/» у налаштуваннях шапки і ще раз змініть системну тему — сайт має лишитися на ручному виборі.'
			],
			en: [
				'Open the site in a fresh private window without clicking any theme control.',
				'Toggle the OS light/dark theme and verify the site follows automatically.',
				'Pick a theme manually via header settings on «/2026-04/», then toggle the OS theme again and verify the site ignores the OS change.'
			]
		},
		coverage: 'covered',
		test: 'src/lib/controllers/theme-init.test.ts',
		negative: true
	},
	{
		id: 'common_4',
		category: { uk: 'Клавіатура', en: 'Keyboard' },
		text: {
			uk: 'Пройдіть сторінку клавішею Tab від початку до кінця. На кожному кроці мусить бути ВИДНО, що саме вибрано — рамка або світла обводка. Кроків, де вибір стає невидимим, бути не мусить.',
			en: 'Walk the page with Tab from start to end. At every step it must be VISIBLE what is selected — a ring or an outline. There must be no step where the selection becomes invisible.'
		},
		coverage: 'testable',
		negative: true
	},
	{
		id: 'common_5',
		category: { uk: 'Клавіатура', en: 'Keyboard' },
		text: {
			uk: 'Кільце вибору мусить бути помітним у кожній із трьох тем — і на сторінці помилки теж (додайте до адреси /такої-сторінки-немає/).',
			en: 'The selection ring must be visible in each of the three themes — including on the error page (append /no-such-page/ to the address).'
		},
		steps: {
			uk: [
				'Перемкніть по черзі світлу, темну та кольорову теми (у налаштуваннях шапки на «/2026-04/») і пройдіться кнопками через Tab.',
				'Додайте до адреси сайту «/такої-сторінки-немає/» та переконайтеся клавішею Tab, що рамка фокуса помітна на кнопці повернення.'
			],
			en: [
				'Switch across light, dark, and colourful themes (via header settings on «/2026-04/») and Tab through controls.',
				'Append «/no-such-page/» to the URL and press Tab to verify the focus ring on the home link.'
			]
		},
		coverage: 'covered',
		test: 'src/focus-visible.test.ts'
	},
	{
		id: 'common_6',
		category: { uk: 'Помилки', en: 'Errors' },
		text: {
			uk: "Додайте до адреси сайту /такої-сторінки-немає/. Мусить з'явитися сторінка з великим числом 404, заголовком вашою мовою (українською або англійською) і посиланням на головну. Технічного тексту англійською там бути НЕ мусить.",
			en: 'Append /no-such-page/ to the site address. A page must appear with a large 404, a heading in your language (Ukrainian or English) and a link home. There must be NO technical English text on it.'
		},
		coverage: 'testable',
		negative: true
	},
	{
		id: 'common_7',
		category: { uk: 'Помилки', en: 'Errors' },
		text: {
			uk: 'Заборонте цьому сайту зберігати дані (у Chrome: «Файли cookie та дані сайтів» → заблокувати) і перезавантажте. Сайт мусить працювати далі: мова, тема й розділи мусять перемикатися, хоча вибір і не переживе перезавантаження.',
			en: 'Block this site from storing data (in Chrome: cookies and site data → block) and reload. The site must keep working: language, theme and sections must still switch, even though the choice will not survive a reload.'
		},
		steps: {
			uk: [
				'У параметрах сайту в адресному рядку браузера заблокуйте збереження даних/cookie й оновіть сторінку.',
				'На головній відкрийте меню мов у правому верхньому куті, перемкніть мову та розділ у лівій колонці (або тему на «/2026-04/»).',
				'Переконайтеся, що перемикачі працюють без помилок і зависань.'
			],
			en: [
				'Block site storage/cookies in browser site settings and reload the page.',
				'Switch language in top-right controls and sections in the side column (plus theme on «/2026-04/»).',
				'Confirm everything switches cleanly without errors or freezes.'
			]
		},
		coverage: 'covered',
		test: 'src/lib/services/storageMigration.test.ts'
	},
	{
		/*
		 * common_10 … common_12 дописані при переході на канон 9.3 (§ 3.4).
		 *
		 * Вкладка мала 2 пункти для людини проти 5 покритих — тобто людина
		 * відкривала її заради двох рядків, а решту часу витрачала на контрольну
		 * групу. Пункти нижче написані ПІСЛЯ читання `src/app.css` (рядки з
		 * `prefers-reduced-motion` і `html.theme-shifting`) та `i18n/routing.ts`,
		 * а не вигадані під потрібне число: кожен називає вияв, який справді є в
		 * коді, і жоден не дублює наявних.
		 */
		id: 'common_10',
		category: { uk: 'Рух', en: 'Motion' },
		text: {
			uk: 'Увімкніть у системі «зменшити рух» (Windows: Параметри → Спеціальні можливості → Візуальні ефекти → Ефекти анімації вимкнути; macOS: Універсальний доступ → Дисплей → Зменшити рух) і перемкніть тему на сайті. Кольори мусять змінитися ОДРАЗУ, без плавного переливу, — але сама тема змінитися мусить.',
			en: 'Turn on reduced motion in your system (Windows: Settings → Accessibility → Visual effects → Animation effects off; macOS: Accessibility → Display → Reduce motion) and switch the theme on the site. The colours must change AT ONCE, with no fade — but the theme itself must still change.'
		},
		coverage: 'manual'
	},
	{
		id: 'common_11',
		category: { uk: 'Рух', en: 'Motion' },
		text: {
			uk: 'З увімкненим «зменшити рух» пройдіть головну сторінку згори донизу. Нічого не мусить саме собою рухатися, блимати чи плисти — ні тло, ні картки, ні кнопки.',
			en: 'With reduced motion on, go through the main page from top to bottom. Nothing may move, blink or drift by itself — not the background, not the cards, not the buttons.'
		},
		coverage: 'manual',
		negative: true
	},
	{
		id: 'common_12',
		category: { uk: 'Мова', en: 'Language' },
		text: {
			uk: 'Виберіть тему, відмінну від початкової, потім змініть мову, а тоді поверніться кнопкою «назад» у браузері. Мова мусить повернутися на попередню, а вибрана вами тема — залишитися тією, яку ви обрали.',
			en: 'Pick a theme other than the starting one, then change the language, then press the browser Back button. The language must return to the previous one, while the theme you picked must stay the one you picked.'
		},
		steps: {
			uk: [
				'Оберіть тему, відмінну від початкової (через налаштування на «/2026-04/» або гарячою клавішею теми).',
				'Перейдіть на головну й через меню мов у правому верхньому куті оберіть іншу мову.',
				'Натисніть «Назад» у браузері й переконайтеся, що повернулася попередня мова, а обрана тема збереглася.'
			],
			en: [
				'Select a theme different from the default.',
				'Open the main page and switch language via the top-right language menu.',
				'Press the browser Back button and verify the prior language returns while the selected theme stays active.'
			]
		},
		coverage: 'manual'
	},
	{
		id: 'common_8',
		category: { uk: 'Мова', en: 'Language' },
		text: {
			uk: 'Виберіть мову, якої ви не знаєте — наприклад японську або гебрейську. Сторінка мусить бути цією мовою ЦІЛКОМ: жодного абзацу українською чи англійською серед неї.',
			en: 'Pick a language you do not know — Japanese or Hebrew, say. The page must be in that language ENTIRELY: not one paragraph left in Ukrainian or English.'
		},
		steps: {
			uk: [
				'На головній натисніть іконку мови у правому верхньому куті та введіть у пошуку «ja» або «he».',
				'Оберіть знайдену мову і прогляньте заголовки, слайди й підказки: жодного абзацу українською чи англійською лишитися не має.'
			],
			en: [
				'Click the language icon in the top right on the main page and search for «ja» or «he».',
				'Select the language and inspect headings, slides, and labels to verify zero untranslated Ukrainian or English paragraphs remain.'
			]
		},
		coverage: 'covered',
		test: 'src/i18n-canon.test.ts'
	},

	// ------------------------------------------------------------------- sea
	{
		id: 'sea_1',
		category: { uk: 'Перший екран', en: 'First view' },
		text: {
			uk: 'Відкрийте головну на телефоні з мобільним інтернетом. Відео з морем мусить початися саме, без дотику, і не мусить лишити чорний прямокутник замість себе.',
			en: 'Open the main page on a phone over mobile data. The sea video must start on its own, without a tap, and must not leave a black rectangle in its place.'
		},
		coverage: 'manual',
		negative: true
	},
	{
		id: 'sea_2',
		category: { uk: 'Перший екран', en: 'First view' },
		text: {
			uk: "Подивіться на фотографію в першому блоці на повільному зв'язку (у Chrome: DevTools → Network → Slow 4G). Вона мусить прийти одною з перших, а не після знімків, яких на екрані ще не видно.",
			en: 'Watch the photo in the first block over a slow connection (Chrome DevTools → Network → Slow 4G). It must arrive among the first, not after images that are not even on screen yet.'
		},
		coverage: 'covered',
		test: 'src/image-loading.test.ts'
	},
	{
		id: 'sea_3',
		category: { uk: 'Розділи', en: 'Sections' },
		text: {
			uk: "Натисніть по черзі всі п'ять круглих значків розділів у стовпчику. Кожен мусить змінити вміст і колір підсвітки, а тло — на власне для цього розділу.",
			en: 'Press each of the five round section icons in the column in turn. Each must change the content and the accent colour, and the background to the one belonging to that section.'
		},
		steps: {
			uk: [
				'На головній знайдіть вертикальний стовпчик із 5 круглих значків розділів.',
				'По черзі натисніть кожен значок і переконайтеся, що змінюються текст, колір підсвітки й фон сторінки.'
			],
			en: [
				'On the main page locate the vertical column of 5 round section icons.',
				'Click each icon in turn and confirm content, accent colour, and background update per section.'
			]
		},
		coverage: 'manual',
		testid: 'sea-tab-website-btn'
	},
	{
		id: 'sea_4',
		category: { uk: 'Розділи', en: 'Sections' },
		text: {
			uk: 'Натисніть значок розділу, який уже вибраний. Нічого НЕ мусить статися: ні миготіння, ні прокрутки на початок, ні зміни тла.',
			en: 'Press the icon of the section that is already selected. Nothing must happen: no flicker, no scroll to the top, no background change.'
		},
		coverage: 'manual',
		testid: 'sea-tab-apps-btn',
		negative: true
	},
	{
		id: 'sea_5',
		category: { uk: 'Слайди', en: 'Slides' },
		text: {
			uk: 'Натисніть стрілку вниз, щоб пройти всі слайди розділу до останнього. На останньому стрілка вниз мусить зникнути, а не вести в порожнє.',
			en: 'Press the down arrow to walk all the slides of a section to the last one. On the last one the down arrow must disappear rather than lead into nothing.'
		},
		steps: {
			uk: [
				'У будь-якому розділі головної натискайте кнопку зі стрілкою вниз (або гортайте вниз), доки не дійдете до останнього слайда.',
				'Переконайтеся, що на останньому слайді стрілка вниз зникає.'
			],
			en: [
				'In any section on the main page, press the down arrow button until reaching the final slide.',
				'Confirm the down arrow disappears on the final slide.'
			]
		},
		coverage: 'manual',
		testid: 'sea-slide-next-btn',
		negative: true
	},
	{
		id: 'sea_6',
		category: { uk: 'Слайди', en: 'Slides' },
		text: {
			uk: 'Проведіть пальцем по екрану вгору й вниз на телефоні. Слайди мусять перемикатися по одному за жест, а не проскакувати два.',
			en: 'Swipe up and down on a phone. Slides must move one per gesture rather than skipping two.'
		},
		coverage: 'manual'
	},
	{
		id: 'sea_7',
		category: { uk: 'Слайди', en: 'Slides' },
		text: {
			uk: 'Пройдіть слайди клавішами: стрілка вниз, стрілка вгору, пробіл. Те саме мусить працювати клавішами W і S.',
			en: 'Walk the slides with the keys: arrow down, arrow up, space. The same must work with W and S.'
		},
		coverage: 'testable'
	},
	{
		id: 'sea_8',
		category: { uk: 'Звук', en: 'Sound' },
		text: {
			uk: "Натисніть значок звуку у верхньому правому куті. Мусить з'явитися шум моря. Наведіть на значок — мусить виїхати повзунок гучності, і він мусить справді змінювати гучність.",
			en: 'Press the sound icon in the top right. The sea should start. Hover the icon — a volume slider must slide out, and it must actually change the volume.'
		},
		steps: {
			uk: [
				'У верхньому правому куті головної сторінки натисніть значок звуку (музична нота) і переконайтеся, що почався звук моря.',
				'Наведіть курсор на значок звуку та пересувайте повзунок гучності — гучність повинна плавно змінюватися.'
			],
			en: [
				'Click the sound icon in the top-right controls on the main page and verify sea audio starts.',
				'Hover over the icon to reveal the volume slider and drag it to confirm actual volume change.'
			]
		},
		coverage: 'manual',
		testid: 'sea-audio-btn'
	},
	{
		id: 'sea_9',
		category: { uk: 'Звук', en: 'Sound' },
		text: {
			uk: 'Увімкніть звук і перейдіть в іншу вкладку браузера. Звук мусить стишитися або спинитися, а не грати з вкладки, на яку ви не дивитеся. Повернетеся — мусить продовжитися.',
			en: 'Turn the sound on and switch to another browser tab. The sound must fade or stop rather than playing from a tab you are not looking at. On return it must resume.'
		},
		steps: {
			uk: [
				'Увімкніть шум моря кнопкою звуку у правому верхньому куті.',
				'Перемкніться на іншу вкладку браузера — звук має стихнути або зупинитися.',
				'Поверніться на вкладку сайту і переконайтеся, що звук відновився.'
			],
			en: [
				'Turn on the sea sound using the top-right audio button.',
				'Switch to another browser tab and confirm audio fades/pauses.',
				'Return to the site tab and confirm audio resumes.'
			]
		},
		coverage: 'manual',
		negative: true
	},
	{
		id: 'sea_10',
		category: { uk: 'Мова', en: 'Language' },
		text: {
			uk: 'Натисніть значок мови у верхньому правому куті. Мусить відкритися список із полем пошуку; наберіть кілька літер назви мови — список мусить звузитися до неї.',
			en: 'Press the language icon in the top right. A list with a search field must open; type a few letters of a language name and the list must narrow to it.'
		},
		steps: {
			uk: [
				'Натисніть значок мови у панелі верхнього правого кута (поруч із годинником).',
				'У полі пошуку «Search language...» наберіть кілька літер (наприклад, «de» або «fr») і перевірте фільтрацію списку.'
			],
			en: [
				'Click the language icon in the top-right toolbar.',
				'Type a few letters (e.g. «de» or «fr») in the «Search language...» field and verify the list narrows immediately.'
			]
		},
		coverage: 'manual',
		testid: 'sea-lang-search-input'
	},
	{
		id: 'sea_11',
		category: { uk: 'Годинник', en: 'Clock' },
		text: {
			uk: "Натисніть значок годинника у верхньому правому куті. Годинник мусить з'явитися поверх сторінки; потягніть його пальцем або мишею — мусить переміщатися; прокрутіть коліщатко над ним — мусить змінювати розмір.",
			en: 'Press the clock icon in the top right. The clock must appear over the page; drag it with a finger or mouse — it must move; scroll the wheel over it — it must change size.'
		},
		steps: {
			uk: [
				'Натисніть перший значок (годинник) у верхньому правому куті головної.',
				'Потягніть цифри годинника мишею чи пальцем по екрану, потім прокрутіть коліщатко миші над годинником для зміни розміру.'
			],
			en: [
				'Click the clock icon in the top-right toolbar on the main page.',
				'Drag the overlay clock around the viewport, then scroll the mouse wheel over it to verify resizing.'
			]
		},
		coverage: 'manual',
		testid: 'sea-clock-btn'
	},
	{
		id: 'sea_12',
		category: { uk: 'Контакти', en: 'Contact' },
		text: {
			uk: "Наведіть на кнопку контактів у правому нижньому куті. Замість неї мусять з'явитися чотири значки: Telegram, Viber, WhatsApp, LinkedIn. Кожен мусить відкривати свій застосунок або сторінку.",
			en: 'Hover the contact button in the bottom right. Four icons must appear in its place: Telegram, Viber, WhatsApp, LinkedIn. Each must open its own app or page.'
		},
		steps: {
			uk: [
				'Наведіть курсор на кнопку контактів у правому нижньому куті екрана.',
				'Перевірте появу чотирьох значків (Telegram, Viber, WhatsApp, LinkedIn) та відкрийте кожен для перевірки посилання.'
			],
			en: [
				'Hover the contact button in the bottom-right corner.',
				'Confirm four icons appear (Telegram, Viber, WhatsApp, LinkedIn) and check each link opens its destination.'
			]
		},
		coverage: 'manual',
		testid: 'sea-contact-btn'
	},
	{
		id: 'sea_13',
		category: { uk: 'Контакти', en: 'Contact' },
		text: {
			uk: "Дійдіть до кнопки контактів клавішею Tab і натисніть Enter. Чотири значки мусять з'явитися, і мусить бути видно, на якому з них ви стоїте. Escape мусить закрити їх і повернути вибір на кнопку.",
			en: 'Reach the contact button with Tab and press Enter. The four icons must appear, and it must be visible which one you are on. Escape must close them and return the selection to the button.'
		},
		steps: {
			uk: [
				'Перейдіть клавішею Tab до кнопки контактів у правому нижньому куті та натисніть Enter.',
				'Пройдіться Tab по чотирьох значках, потім натисніть Escape і перевірте повернення фокуса на початкову кнопку.'
			],
			en: [
				'Tab to the bottom-right contact button and press Enter.',
				'Tab across the four revealed icons, then press Escape and verify focus returns to the contact trigger.'
			]
		},
		coverage: 'testable',
		testid: 'sea-contact-btn'
	},
	{
		id: 'sea_14',
		category: { uk: 'На весь екран', en: 'Fullscreen' },
		text: {
			uk: "Натисніть значок розгортання у верхньому правому куті на комп'ютері. Сторінка мусить зайняти весь екран, а значок — змінитися на згортання. На iPhone цього значка бути НЕ мусить узагалі.",
			en: 'Press the expand icon in the top right on a desktop. The page must fill the screen and the icon must change to collapse. On an iPhone that icon must NOT be there at all.'
		},
		coverage: 'manual',
		testid: 'sea-fullscreen-btn',
		negative: true
	},

	/*
	 * ─── ДОСТУПНІСТЬ: РІВНО ТЕ, ЧОГО axe НЕ БАЧИТЬ ───────────────────────────
	 *
	 * З 2026-08-23 у проєкті є `tests/a11y.spec.ts` — axe над зібраним сайтом,
	 * головна й чеклист, у світлій і темній темі. Він ловить приблизно третину
	 * проблем доступності: те, що видно з атрибутів і обчислених кольорів.
	 *
	 * Пункти нижче — друга половина. Перший із них не «про всяк випадок»: це
	 * ПРЯМИЙ наслідок правки, зробленої тим самим комітом. Розкривач контактів
	 * мав `role="button"` на `div`, який містить посилання
	 * (`nested-interactive`, WCAG 4.1.2); роль знято, а разом із нею —
	 * `aria-expanded`, бо на елементі без ролі він заборонений. Ціна: стан
	 * «розкрито / згорнуто» більше не оголошується читачем екрана, хоч самі
	 * способи зв'язку досяжні. Повний розв'язок — окрема справжня
	 * `<button aria-expanded>` ПОРУЧ із посиланням; це зміна розмітки в місцях
	 * виклику, і саме її й треба оцінити руками, перш ніж робити.
	 */
	{
		id: 'sea_15',
		category: { uk: 'Доступність', en: 'Accessibility' },
		text: {
			uk: "Увімкніть екранний читач (Windows: Ctrl+Win+Enter), дійдіть Tab-ом до кнопки «написати» й натисніть Enter. Чотири способи зв'язку мусять стати досяжними Tab-ом. Оцініть, чи зрозуміло БЕЗ ЗОРУ, що список розкрився: якщо ні — потрібна окрема кнопка з `aria-expanded` поруч із посиланням.",
			en: 'Turn on a screen reader (Windows: Ctrl+Win+Enter), Tab to the «write to me» button and press Enter. The four contact options must become reachable by Tab. Judge whether it is clear WITHOUT SIGHT that the list opened: if not, a separate button with `aria-expanded` next to the link is needed.'
		},
		coverage: 'manual',
		testid: 'sea-hero-cta-btn'
	},
	{
		id: 'sea_16',
		category: { uk: 'Доступність', en: 'Accessibility' },
		text: {
			uk: 'Не торкаючись мишки, пройдіть головну лише клавішею Tab від початку до кінця. Рамка фокуса мусить бути видною на КОЖНОМУ кроці, а порядок — іти зверху вниз, як читається сторінка, без стрибків назад.',
			en: 'Without touching the mouse, walk the home page with Tab alone from start to finish. The focus ring must be visible at EVERY step, and the order must go top to bottom the way the page reads, without jumping back.'
		},
		coverage: 'manual'
	},
	{
		id: 'sea_17',
		category: { uk: 'Доступність', en: 'Accessibility' },
		text: {
			uk: 'Подивіться на кнопку «Надіслати звіт» на сторінці чеклиста в кожній із трьох тем. Підпис мусить читатися на будь-якому акценті: до 2026-08-23 він був білим на пастельному градієнті (1.08–1.81:1), тобто фактично невидимим.',
			en: 'Look at the «Send report» button on the checklist page in each of the three themes. The label must be readable on any accent: before 2026-08-23 it was white on a pastel gradient (1.08–1.81:1), that is, effectively invisible.'
		},
		coverage: 'manual'
	},

	// --------------------------------------------------------------- archive
	{
		id: 'archive_1',
		category: { uk: 'Сторінка', en: 'Page' },
		text: {
			uk: "Відкрийте адресу архіву /2026-04/. Мусить з'явитися попередній вигляд сайту — з шапкою, дугами по краях і підвалом. Мова мусить бути українською незалежно від того, яку ви обрали на головній.",
			en: 'Open the archive address /2026-04/. The previous design must appear — with a header, arcs at the edges and a footer. The language must be Ukrainian regardless of what you chose on the main page.'
		},
		coverage: 'testable'
	},
	{
		id: 'archive_2',
		category: { uk: 'Сторінка', en: 'Page' },
		text: {
			uk: 'На архівній сторінці перемкніть мову. Адреса НЕ мусить змінитися, і вас НЕ мусить викинути на головну.',
			en: 'Switch the language on the archive page. The address must NOT change, and you must NOT be thrown back to the main page.'
		},
		coverage: 'covered',
		test: 'src/lib/i18n/LanguageState.test.ts',
		negative: true
	},
	{
		id: 'archive_3',
		category: { uk: 'Розділи', en: 'Sections' },
		text: {
			uk: 'Натисніть кнопку розділу «Сайти» в архіві. Мусить показатися перелік проєктів картками, і кожна картка мусить мати знімок, назву й позначку технології.',
			en: 'Press the archive section button for websites. A list of projects as cards must show, and each card must carry a screenshot, a title and a technology badge.'
		},
		steps: {
			uk: [
				'Відкрийте сторінку «/2026-04/» та натисніть «Меню» в шапці (або оберіть розділ «Сайти» в навігації архіву).',
				'Перевірте наявність карток проєктів зі знімком, назвою та бейджем технології.'
			],
			en: [
				'Open «/2026-04/», open «Menu» in the header (or select the websites section in archive nav).',
				'Verify project cards show a screenshot, title, and technology badge.'
			]
		},
		coverage: 'manual',
		testid: 'website-cta-btn'
	},
	{
		id: 'archive_4',
		category: { uk: 'Розділи', en: 'Sections' },
		text: {
			uk: 'Звузьте вікно архіву до ширини телефона. Картки проєктів мусять стати в один стовпчик, а перелік питань і відповідей — в одну колонку. Горизонтальної прокрутки сторінки бути НЕ мусить.',
			en: 'Narrow the archive window to phone width. Project cards must stack into one column and the question list into one column. There must be NO horizontal page scroll.'
		},
		coverage: 'manual',
		negative: true
	},
	{
		id: 'archive_5',
		category: { uk: 'Пошук', en: 'Search' },
		text: {
			uk: 'Знайдіть архівну сторінку в Google за її текстом. Її там бути НЕ мусить — вона навмисно поза індексом, щоб не конкурувати з чинним сайтом.',
			en: 'Look for the archive page in Google by its text. It must NOT be there — it is deliberately out of the index so it does not compete with the live site.'
		},
		coverage: 'covered',
		test: 'scripts/check-build.mjs',
		negative: true
	}
];

/**
 * Текст самої сторінки — теж тут, а не в розмітці.
 *
 * Причина та сама, що й для пунктів (§ 2.4): він двомовний і живе окремим від
 * інтерфейсу циклом. Плюс друга, механічна: `src/i18n-canon.test.ts` забороняє
 * кирилицю в `src/routes/**` і `src/lib/components/**` — і забороняє слушно, бо
 * там зашитий рядок означав би 41 мову без перекладу. Ця сторінка — законний
 * виняток за каноном, і оформлений він переїздом тексту в дані, а не
 * послабленням гейта.
 *
 * `{version}` у `staleHint` — параметризоване повідомлення, а не склейка рядків
 * (I18N-v8 § 4.1): у різних мовах число стоїть у різних місцях речення.
 */
export const BETA_UI = {
	pageTitle: { uk: 'Чеклист бета-тестування', en: 'Beta test checklist' },
	intro: {
		uk: 'Дякую, що згодилися потикати сайт. Нижче — те, чого машина перевірити не вміє. Пройдіть скільки встигнете, у будь-якому порядку, і натисніть кнопку звіту в кінці: вона складе текст, який лишиться тільки надіслати.',
		en: 'Thank you for agreeing to poke at this site. Below is what a machine cannot check. Go through as many as you have time for, in any order, then press the report button at the end: it builds a text you only need to send.'
	},
	build: { uk: 'Збірка', en: 'Build' },
	marked: { uk: 'Позначено', en: 'Marked' },
	staleCount: { uk: 'З інших збірок: {n}', en: 'From other builds: {n}' },
	emptyTab: {
		uk: 'Тут поки нічого — перевірок у цьому розділі ще немає.',
		en: 'Nothing here yet — there are no checks in this tab yet.'
	},
	stepsLabel: { uk: 'Кроки перевірки', en: 'Verification steps' },
	sections: { uk: 'Розділи чеклиста', en: 'Checklist sections' },
	boundary: { uk: 'межа', en: 'boundary' },
	staleHint: {
		uk: 'Позначено на іншій збірці ({version}) — у поступ цієї не рахується',
		en: 'Marked on another build ({version}) — not counted for this one'
	},
	answer: { uk: 'Ваша відповідь', en: 'Your answer' },
	copyReport: { uk: 'Скопіювати звіт', en: 'Copy the report' },
	copied: { uk: 'Скопійовано', en: 'Copied' },
	clearMarks: { uk: 'Стерти мої позначки', en: 'Clear my marks' },
	/**
	 * Другий крок стирання (§ 6.3). Напис мусить казати, що станеться при
	 * НАСТУПНОМУ натисканні, а не описувати стан кнопки: «зведено» людина
	 * прочитала б як «уже стерто».
	 */
	clearConfirm: { uk: 'Точно стерти? Натисніть ще раз', en: 'Really clear? Press again' },
	screens: { uk: 'Екрани цієї вкладки:', en: 'Screens on this tab:' },
	coveredBy: { uk: 'Перевіряє тест:', en: 'Checked by:' },
	screenHome: { uk: 'Головна сторінка', en: 'Main page' },
	backHome: { uk: 'На головну', en: 'Home' },
	/**
	 * Підпис кнопки мови ЧЕКЛИСТА (§ 8.3, `BETA-OWN-LANG-BTN`).
	 *
	 * Не переклад одного напису, а назви мов: кнопка називає ту мову, НА ЯКУ
	 * перемикає, і людина, яка мови сторінки не розуміє, мусить прочитати саме
	 * це слово.
	 */
	langSwitch: { uk: 'English', en: 'Українська' },
	clipboardFailed: {
		uk: 'Буфер обміну недоступний. Виділіть текст нижче і скопіюйте вручну — нічого не втрачено.',
		en: 'The clipboard is unavailable. Select the text below and copy it by hand — nothing is lost.'
	},
	reportText: { uk: 'Текст звіту', en: 'Report text' },
	levelTitle: {
		manual: {
			uk: 'Лише людина — машина цього не перевіряє',
			en: 'Human only — no machine checks this'
		},
		testable: {
			uk: 'Можна покрити тестом, покриття ще немає',
			en: 'Coverable by a test, not covered yet'
		},
		covered: {
			uk: 'Покрито тестом — тут ви контрольна група',
			en: 'Covered by a test — here you are the control group'
		}
	} satisfies Record<Coverage, Localized>,
	levelNote: {
		manual: {
			uk: 'Починайте звідси: саме тут від вас найбільше користі.',
			en: 'Start here: this is where you help the most.'
		},
		testable: {
			uk: 'Якщо тут щось не працює — бракує перевірки, і її треба написати.',
			en: 'If something fails here, a check is missing and needs writing.'
		},
		covered: {
			uk: 'Якщо тут щось не працює — помилився ТЕСТ. Це важливіша знахідка за звичайну.',
			en: 'If something fails here, the TEST was wrong. That is a bigger find than a normal bug.'
		}
	} satisfies Record<Coverage, Localized>,
	voteLabel: {
		ok: { uk: 'Працює', en: 'Works' },
		fail: { uk: 'Не працює', en: 'Broken' },
		unclear: { uk: 'Не зрозуміло', en: 'Unclear' },
		skip: { uk: 'Пропустити', en: 'Skip' }
	} satisfies Record<Vote, Localized>
};

/** Порядок кнопок відповіді: від найгіршого до найкращого, як у звіті. */
export const VOTE_ORDER: readonly Vote[] = ['ok', 'fail', 'unclear', 'skip'];
