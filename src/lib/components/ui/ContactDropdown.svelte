<script lang="ts">
    import { fly } from 'svelte/transition';
    import { config } from '$lib/config';
    import { getLanguage } from '$lib/i18n/LanguageState.svelte';
    import { getQrStrings } from '$lib/data/qrStrings';
    import { standMode } from '$lib/services/standMode.svelte';
    import telegramIcon from '$lib/assets/social/message_telegram_512.svg';
    import viberIcon from '$lib/assets/social/message_viber_512.svg';
    import whatsappIcon from '$lib/assets/social/message_whatsapp_512.svg';
    import linkedinIcon from '$lib/assets/social/message_linkedin_512.svg';

    /**
     * Розкривач із чотирма способами зв'язку.
     *
     * ## Що тут було недосяжним із клавіатури
     *
     * Тригер — `<div role="button" tabindex="0">` з одним лише `onclick`, і
     * попередження `a11y_click_events_have_key_events` було просто заглушене.
     * Тобто елемент оголошував себе кнопкою, ставав у порядок обходу, і на
     * Enter/Space не робив НІЧОГО. Viber, WhatsApp і LinkedIn існують у DOM лише
     * коли розкривач відкритий, тож три способи зв'язку з чотирьох були
     * недосяжні з клавіатури зовсім (ACCESSIBILITY-v8, анти-патерни, HIGH;
     * WCAG 2.1.1).
     *
     * Тригер лишається `div`, а не стає `<button>`, навмисно: у нього
     * підставляють `<a>` (кнопка «написати»), а посилання всередині кнопки — це
     * невалідна розмітка й гірша доступність, ніж була.
     *
     * ## Чому пішов і `role="button"`
     *
     * Міркування вище правильне щодо `<button>` — і рівно тією ж мірою стосується
     * РОЛІ. `role="button"` разом із `tabindex="0"` відтворював ту саму проблему
     * на рівні ARIA: елемент оголошував себе кнопкою й містив focusable `<a>`.
     * axe називає це `nested-interactive` (serious, WCAG 4.1.2) і знайшов рівно
     * два таких вузли першим прогоном гейта 2026-08-23.
     *
     * Наслідок для читача екрана був не теоретичний: кнопка, що містить
     * посилання, віддається як один вузол із невизначеною поведінкою, і
     * пробитися до самого посилання буває неможливо.
     *
     * Разом із роллю пішов і `aria-expanded`: на елементі без ролі (тобто
     * `generic`) цей атрибут заборонений специфікацією, і axe називає це
     * `aria-allowed-attr`. Тобто зняти лише роль було недосить — і другий прогін
     * гейта це показав одразу, замість того щоб лишити напівзроблену правку.
     *
     * ЦІНА, і вона справжня: стан «розкрито / згорнуто» більше не оголошується
     * читачем екрана. Додаткові способи зв'язку при цьому досяжні — вони
     * з'являються у фокусі й у порядку обходу, — але про сам факт розкриття
     * повідомлення немає. Правильний повний розв'язок — окрема справжня
     * `<button aria-expanded>` ПОРУЧ із посиланням, а не навколо нього; це
     * зміна розмітки в місцях виклику, і вона свідомо лишена окремою задачею.
     * Пункт про це стоїть у чеклисті бета-тестування.
     *
     * Тепер обгортка тригера — звичайний контейнер без ролі й без власної
     * зупинки в порядку обходу. Клавіатурний шлях від цього не втратив нічого:
     * фокус іде ПРЯМО на підставлене посилання (воно й було головною дією), а
     * `onkeydown` лишився на контейнері — події з посилання доходять до нього
     * бульбашкою, тож Enter і Space так само розкривають решту способів зв'язку.
     * Escape і вихід фокуса працюють як раніше.
     *
     * ## Куди дівається фокус
     *
     * Відкритий розкривач ховає тригер (`opacity: 0; pointer-events: none`), і
     * фокус на невидимому елементі — це «фокус зник» для того, хто ним
     * користується. Тому при відкритті з клавіатури фокус переходить на перше
     * посилання, а сам тригер стає `inert`: не `aria-hidden`, бо всередині нього
     * є focusable `<a>`, і `aria-hidden` на такому елементі — окремий
     * анти-патерн того ж файлу канону.
     *
     * Escape закриває й повертає фокус на тригер. Вихід фокуса за межі
     * розкривача теж закриває його — інакше він лишався б відкритим назавжди:
     * `mouseleave` для клавіатури не настає ніколи.
     */
    let { children, isIconMode = false, customStyle = '' } = $props();

    const language = getLanguage();
    const qrStrings = $derived(getQrStrings(language.current));

    let isHovered = $state(false);
    let isTouch = $state(false);

    let wrapperEl: HTMLDivElement | undefined = $state();
    let triggerEl: HTMLDivElement | undefined = $state();

    function handleMouseEnter() {
        if (!isTouch && !standMode.enabled) isHovered = true;
    }

    function handleMouseLeave() {
        if (!isTouch) isHovered = false;
    }

    function handleTouchStart() {
        isTouch = true;
    }

    function toggle() {
        if (standMode.enabled) {
            isHovered = false;
            standMode.openModal();
            return;
        }
        isHovered = !isHovered;
    }

    /** Відкриття з клавіатури: слідом за станом переїжджає й фокус. */
    function openWithKeyboard() {
        if (standMode.enabled) {
            isHovered = false;
            standMode.openModal();
            return;
        }
        isHovered = true;
        // Після оновлення DOM — посилань до цього моменту ще не існує.
        requestAnimationFrame(() => {
            wrapperEl?.querySelector<HTMLAnchorElement>('.social-icon')?.focus();
        });
    }

    function closeAndReturnFocus() {
        if (!isHovered) return;
        isHovered = false;
        // Фокус повертається на ПОСИЛАННЯ всередині тригера, а не на сам тригер:
        // після зняття `role="button"`/`tabindex` контейнер більше не focusable,
        // і `focus()` на ньому тихо не робив би нічого — фокус лишався б на
        // зникаючій іконці, тобто «фокус зник» для того, хто ним користується.
        requestAnimationFrame(() => {
            const target =
                triggerEl?.querySelector<HTMLElement>('a, button, [tabindex]:not([tabindex="-1"])') ??
                triggerEl;
            target?.focus();
        });
    }

    function handleTriggerKeydown(event: KeyboardEvent) {
        if (event.key === 'Enter' || event.key === ' ') {
            // Space інакше прокрутить сторінку — елемент не є справжньою кнопкою.
            event.preventDefault();
            openWithKeyboard();
        }
    }

    function handleKeydown(event: KeyboardEvent) {
        if (event.key === 'Escape') closeAndReturnFocus();
    }

    function handleFocusOut(event: FocusEvent) {
        // На сенсорних пристроях дотик викликає втрату фокуса тригером через
        // `inert`, проте на телефоні розкривач закривається тапом поза межами,
        // а не втратою фокуса клавіатури.
        if (isTouch) return;
        const next = event.relatedTarget;
        if (next instanceof Node && wrapperEl?.contains(next)) return;
        // Фокус пішов геть — без цього розкривач лишався б відкритим назавжди.
        isHovered = false;
    }
</script>

<svelte:window onclick={() => { if (isHovered && isTouch) isHovered = false; }} />

<!-- Наведення й дотик на обгортці, а не на тригері: тригер при відкритті
     ховається, і слухачі на ньому перестали б працювати саме тоді, коли
     потрібні. Ролі в обгортки немає — вона не інтерактивна, роль несе тригер,
     тому попередження про статичний елемент тут не про дефект. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div 
    bind:this={wrapperEl}
    class="contact-dropdown-wrapper" 
    class:is-icon-mode={isIconMode}
    class:hovered={isHovered}
    onmouseenter={handleMouseEnter} 
    onmouseleave={handleMouseLeave}
    ontouchstart={handleTouchStart}
    onkeydown={handleKeydown}
    onfocusout={handleFocusOut}
    style={customStyle}
>
    {#if isHovered}
        <div class="social-options" transition:fly={{ 
            y: (isIconMode && !isTouch) ? 0 : 15, 
            x: (isIconMode && !isTouch) ? 15 : 0, 
            duration: 200 
        }} class:icon-mode={isIconMode}>
            <!-- Адреси прийшли з `$lib/config`, і саме тому правило їх не пропускає:
                 у літералі `https://…` воно бачить зовнішнє посилання, у виразі —
                 не бачить нічого й вимагає `resolve()`. А `resolve()` призначений
                 для маршрутів ЦЬОГО сайту (SEO-v8 § 1.5) і для t.me чи wa.me
                 неправильний. Виняток вузький — рівно на цю групу посилань, тож
                 внутрішнє посилання, додане в цьому файлі поза нею, правило
                 побачить. -->
            <!-- `loading="eager"` названо явно, а не пропущено: значки існують у
                 DOM лише поки розкривач відкритий, тобто з'являються вже після
                 дії користувача й мусять бути видні одразу. `lazy` тут дав би
                 порожні квадрати в момент відкриття (PERFORMANCE-v8 § 3.1). -->
            <!-- eslint-disable svelte/no-navigation-without-resolve -->
            <a href={config.telegramUrl} target="_blank" rel="noopener noreferrer" class="social-icon" aria-label="Telegram" onclick={(e) => e.stopPropagation()}>
                <img src={telegramIcon} alt="Telegram" loading="eager" decoding="async" />
            </a>
            <a href={config.viberUrl} target="_blank" rel="noopener noreferrer" class="social-icon" aria-label="Viber" onclick={(e) => e.stopPropagation()}>
                <img src={viberIcon} alt="Viber" loading="eager" decoding="async" />
            </a>
            <a href={config.whatsappUrl} target="_blank" rel="noopener noreferrer" class="social-icon" aria-label="WhatsApp" onclick={(e) => e.stopPropagation()}>
                <img src={whatsappIcon} alt="WhatsApp" loading="eager" decoding="async" />
            </a>
            <a href={config.linkedinUrl} target="_blank" rel="noopener noreferrer" class="social-icon" aria-label="LinkedIn" onclick={(e) => e.stopPropagation()}>
                <img src={linkedinIcon} alt="LinkedIn" loading="eager" decoding="async" />
            </a>
            <button
                type="button"
                class="social-icon qr-trigger-btn"
                aria-label={qrStrings.qrIconLabel}
                data-testid="contact-qr-btn"
                onclick={(e) => {
                    e.stopPropagation();
                    isHovered = false;
                    standMode.openModal();
                }}
            >
                <span class="qr-icon-circle" aria-hidden="true">
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="5" height="5" x="3" y="3" rx="1" />
                        <rect width="5" height="5" x="16" y="3" rx="1" />
                        <rect width="5" height="5" x="3" y="16" rx="1" />
                        <path d="M21 16h-3a2 2 0 0 0-2 2v3" />
                        <path d="M21 21v.01" />
                        <path d="M12 7v3a2 2 0 0 1-2 2H7" />
                        <path d="M3 12h.01" />
                        <path d="M12 3h.01" />
                        <path d="M12 16v.01" />
                        <path d="M16 12h1" />
                        <path d="M21 12v.01" />
                        <path d="M12 21v-1" />
                    </svg>
                </span>
            </button>
            <!-- eslint-enable svelte/no-navigation-without-resolve -->
        </div>
    {/if}

    <!-- `aria-label` тут немає навмисно: доступне ім'я тригера складається з
         його вмісту — підставленого посилання «написати», текст якого вже
         приходить з i18n. Прибитий тут підпис перекрив би його прибитою мовою. -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
        bind:this={triggerEl}
        onclick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(); }}
        onkeydown={handleTriggerKeydown}
        inert={isHovered}
        class="trigger-wrapper"
    >
        {@render children()}
    </div>
</div>

<style>
    .contact-dropdown-wrapper {
        position: relative;
    }

    /* Стандартний режим (соцмережі замість кнопки) */
    .contact-dropdown-wrapper:not(.is-icon-mode) {
        display: inline-flex;
    }

    .contact-dropdown-wrapper.is-icon-mode {
        display: inline-flex;
    }

    .trigger-wrapper {
        display: block;
        transition: opacity 0.3s ease;
    }

    .contact-dropdown-wrapper.hovered .trigger-wrapper {
        opacity: 0;
        pointer-events: none;
    }

    .social-options {
        display: flex;
        gap: 16px;
        z-index: 100;
    }

    /* Стандартний режим (соцмережі замість кнопки) */
    .contact-dropdown-wrapper:not(.is-icon-mode) .social-options {
        position: absolute;
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        min-width: 100%;
        width: max-content;
        height: 100%;
        justify-content: center;
        align-items: center;
        gap: 12px;
    }

    /* Режим іконки на комп'ютері (горизонтально, замість кнопки) */
    .contact-dropdown-wrapper.is-icon-mode .social-options {
        position: absolute;
        top: 0;
        right: 0;
        height: 100%;
        flex-direction: row-reverse; /* Telegram справа, решта зліва */
        justify-content: flex-start;
        align-items: center;
        gap: 12px;
    }

    .social-icon {
        width: 40px;
        height: 40px;
        display: flex;
        align-items: center;
        justify-content: center;
        text-decoration: none;
        flex-shrink: 0;
        transition: transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1); /* Додано транзицію для зуму */
    }

    .contact-dropdown-wrapper.is-icon-mode .social-icon {
        width: 56px; /* Розмір оригінальної кнопки на десктопі */
        height: 56px;
    }

    .social-icon img {
        width: 32px;
        height: 32px;
        object-fit: contain;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
        transition: filter 0.2s ease;
    }

    .social-icon:hover {
        transform: scale(1.1); /* Тільки збільшення на 10% */
    }

    .social-icon:hover img {
        filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3)); /* Тільки посилення тіні без підняття */
    }

    .qr-trigger-btn {
        border: none;
        background: transparent;
        padding: 0;
        cursor: pointer;
    }

    .qr-icon-circle {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid rgba(255, 255, 255, 0.42);
        background: rgba(255, 255, 255, 0.22);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
        color: #ffffff;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.16);
        transition: box-shadow 0.2s ease, background 0.2s ease;
    }

    .qr-trigger-btn:hover .qr-icon-circle {
        background: rgba(255, 255, 255, 0.32);
        box-shadow: 0 4px 10px rgba(0, 0, 0, 0.24);
    }

    /* Режим іконки на телефоні (вертикально вверх, замість кнопки) */
    @media (max-width: 768px) {
        .contact-dropdown-wrapper.is-icon-mode .social-options {
            top: auto;
            bottom: 0;
            right: 0;
            width: 100%;
            height: auto;
            flex-direction: column-reverse; /* Telegram знизу, решта зверху */
        }
        
        .contact-dropdown-wrapper.is-icon-mode .social-icon {
            width: 48px; /* Розмір оригінальної кнопки на мобільному */
            height: 48px;
        }
    }
</style>
