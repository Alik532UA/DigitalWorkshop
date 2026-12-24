<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';

	/** Місце слайда на доріжці: активний по центру, сусіди зменшені й притишені. */
	let { state, index, children }: { state: SeaPageState; index: number; children: Snippet } =
		$props();
</script>

<!-- Клік по слайду — ДОДАТКОВИЙ вказівниковий шлях, а не єдиний: слайди
     перемикаються з клавіатури на рівні вікна (`handleKeyDown`) —
     ArrowUp/Down, W/S, Space, а вкладки цифрами 1–5. Дублювати ту саму
     навігацію ще й обробником на кожному слайді означало б два джерела
     одного поводження. Обґрунтування обов'язкове поруч із ignore
     (ACCESSIBILITY-v8, SVELTE-UI-v8, анти-патерни). -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	class="slide-wrapper"
	class:active={state.currentIndex === index}
	onclick={() => state.goToSlide(index)}
>
	{@render children()}
</div>

<style>
	.slide-wrapper {
		width: 100%;
		height: 75dvh; /* Менша висота для слайдів */
		flex-shrink: 0;
		position: relative; /* Додано для абсолютного позиціонування */
		box-sizing: border-box;

		/* Візуальне зменшення неактивних слайдів */
		transition:
			transform 0.8s cubic-bezier(0.25, 1, 0.5, 1),
			opacity 0.8s ease,
			filter 0.8s ease;
		transform: scale(0.9); /* Збільшили з 0.85 до 0.9 щоб більше стирчали */
		opacity: 0.4;
		filter: blur(2px);
		cursor: pointer; /* Вказує що на них можна клікнути */
	}

	/* Абсолютне позиціонування для динамічного вирівнювання висоти карток */
	.slide-wrapper > :global(.info-slide),
	.slide-wrapper > :global(.chunk-content) {
		position: absolute;
		left: 50%;
		width: calc(100% - 20px);
		max-width: 510px; /* Було 600px */

		/* За замовчуванням (наступні слайди): притискаємо до верху (з відступом 40px) */
		top: 40px;
		transform: translate(-50%, 0);

		transition:
			top 0.8s cubic-bezier(0.25, 1, 0.5, 1),
			transform 0.8s cubic-bezier(0.25, 1, 0.5, 1);
	}

	/* Активний слайд: по центру */
	.slide-wrapper.active > :global(.info-slide),
	.slide-wrapper.active > :global(.chunk-content) {
		top: 50%;
		transform: translate(-50%, -50%);
	}

	/* Попередні слайди (перед активним): притискаємо до низу (з відступом 40px) */
	.slide-wrapper:has(~ :global(.slide-wrapper.active)) > :global(.info-slide),
	.slide-wrapper:has(~ :global(.slide-wrapper.active)) > :global(.chunk-content) {
		top: calc(100% - 40px);
		transform: translate(-50%, -100%);
	}

	/* Вимикаємо кліки всередині неактивних слайдів (щоб лінки не натискались випадково) */
	.slide-wrapper:not(.active) :global(.info-slide) {
		pointer-events: none;
	}

	.slide-wrapper.active {
		transform: scale(1);
		opacity: 1;
		filter: none; /* Забираємо filter повністю, щоб запрацював backdrop-filter */
		cursor: default;
		pointer-events: auto; /* Вмикаємо кліки для активного слайду */
		transition:
			transform 0.8s cubic-bezier(0.25, 1, 0.5, 1),
			opacity 0.8s ease; /* Прибираємо filter з транзиції, щоб він вимикався миттєво */
	}

	/* Анімація для блюру, щоб вона спрацьовувала і при гортанні слайдів, і при зміні вкладок (монтуванні) */
	@keyframes blurIn {
		0% {
			backdrop-filter: blur(0px);
		}
		100% {
			backdrop-filter: blur(20px);
		}
	}

	.slide-wrapper.active :global(.info-block) {
		box-shadow: 0 20px 50px rgba(0, 0, 0, 0.5);

		/* Фон з'являється одразу (без затримки) */
		transition: box-shadow 0.4s ease;
	}

	.slide-wrapper.active :global(.info-block)::before {
		backdrop-filter: blur(20px);
		background: rgba(0, 0, 0, 0.25);

		/* Використовуємо animation замість transition для блюру, щоб воно працювало при монтуванні (зміна вкладки) */
		animation: blurIn 5s ease 0.8s backwards;

		/* Фон з'являється одразу (без затримки) */
		transition: background 0.4s ease;
	}

	.slide-wrapper:not(.active) :global(.slide-hero .contact-dropdown-wrapper) {
		opacity: 0;
		pointer-events: none;
	}

	@media (max-width: 768px) {
		.slide-wrapper {
			padding: 17px; /* Було 20px */
		}
	}
</style>
