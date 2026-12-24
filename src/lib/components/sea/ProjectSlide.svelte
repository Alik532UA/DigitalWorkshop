<script lang="ts">
	import { resolve } from '$app/paths';
	import { ExternalLink } from '@lucide/svelte';
	import SeaSlide from '#lib/components/sea/SeaSlide.svelte';
	import SlideCard from '#lib/components/sea/SlideCard.svelte';
	import SlideLink from '#lib/components/sea/SlideLink.svelte';
	import type { SeaPageState } from '#lib/controllers/SeaPageState.svelte.ts';
	import { t } from '#lib/i18n/LanguageState.svelte.ts';

	interface Props {
		state: SeaPageState;
		project: SeaPageState['projects'][number];
		index: number;
	}

	/** Слайд одного проєкту: знімок, опис, особливість і посилання. */
	let { state, project, index }: Props = $props();

	const data = $derived(t.portfolio.projects[project.id as keyof typeof t.portfolio.projects]);
	const Icon = $derived(project.icon);
</script>

<SeaSlide {state} {index}>
	<SlideCard {state} variant="slide-project">
		<div class="project-img">
			<!-- Слайди проєктів зсунуті за межі екрана (`translateY` на
			     трек), тож на першому кадрі жодне з цих зображень не
			     видно: `lazy` тут не компроміс, а точний опис
			     (PERFORMANCE-v8, анти-патерни). -->
			<img
				src="{resolve('/[[lang=lang]]', {})}images/{project.img}"
				alt={data.title}
				class="img-{project.id}"
				loading="lazy"
				decoding="async"
			/>
			<span class="tech-badge">{data.tech}</span>
		</div>
		<div class="project-content">
			<div class="title-row">
				<Icon size={32} class="accent-icon" />
				<h3>{data.title}</h3>
			</div>
			<p class="project-desc">{data.description}</p>
			<p class="project-feature">
				<strong>{t.portfolio.featureLabel}</strong>
				{data.feature}
			</p>
			<SlideLink href={project.link}>
				{data.linkText}
				<ExternalLink size={20} />
			</SlideLink>
		</div>
	</SlideCard>
</SeaSlide>

<style>
	.project-img {
		height: 187px; /* Було 220px */
		width: 100%;
		position: relative;
	}

	.project-img img {
		width: 100%;
		height: 100%;
		object-fit: cover;
	}

	.project-img img.img-cv_web {
		object-position: center 22%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-teatralo4ka {
		object-position: center 30%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-and_dvergr {
		object-position: center 10%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-as5 {
		object-position: center 40%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.project-img img.img-slovko {
		object-position: center 45%; /* Зсуваємо зображення трохи вниз, щоб взяти вищу частину кадру */
	}

	.tech-badge {
		position: absolute;
		top: 13px; /* Було 15px */
		right: 13px; /* Було 15px */
		background: var(--accent-primary, #646cff);
		color: white;
		padding: 5px 12px; /* Було 6px 14px */
		border-radius: 10px; /* Було 12px */
		font-size: 0.75rem; /* Було 0.9rem */
		font-weight: 600;
		box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);
	}

	.project-content {
		padding: 21px; /* Було 25px */
		display: flex;
		flex-direction: column;
		gap: 13px; /* Було 15px */
	}

	.title-row {
		display: flex;
		align-items: center;
		gap: 10px; /* Було 12px */
	}

	:global(.accent-icon) {
		color: white;
		flex-shrink: 0;
	}

	.project-content h3 {
		font-size: 1.5rem; /* Було 1.8rem */
		margin: 0;
		color: white;
	}

	/*
	 * Колір ТУТ обов’язковий, і його відсутність була дефектом, а не стилем.
	 *
	 * Ця картка стоїть НАД ВІДЕО, а не над тлом теми. Без власного `color`
	 * абзац успадковував `body { color: var(--text-primary) }` з `app.css`, а
	 * це `light-dark(#1d1d1f, #f5f5f5)` — тобто у СВІТЛІЙ темі майже чорний
	 * текст на морі. Сусіди в тій самій картці (`h3`, `.project-feature`,
	 * кнопка) свій білий оголошують, тож чорнів рівно один абзац із чотирьох:
	 * саме так це й виглядало у звіті — «частина тексту чорного кольору».
	 *
	 * На машині розробника з темною системною темою `--text-primary` віддає
	 * `#f5f5f5`, і дефекту не видно взагалі. Тому це не «баг Apple»: те саме
	 * дає будь-який пристрій зі світлою системною темою.
	 *
	 * Значення взяте з `LeftCarousel.svelte`, де та сама картка малюється
	 * другий раз і де цей рядок не загубився.
	 */
	.project-desc {
		color: rgba(255, 255, 255, 0.85);
	}

	.project-feature {
		font-size: 0.95rem; /* Було 1.1rem */
		padding: 10px; /* Було 12px */
		background: rgba(255, 255, 255, 0.05);
		border-radius: 10px; /* Було 12px */
		border-left: 3px solid white;
		color: white;
	}

	@media (max-width: 768px) {
		.project-img {
			height: calc(136px * var(--card-scale, 1));
		}
		.project-content h3 {
			font-size: calc(1.3rem * var(--card-scale, 1));
		}
		.project-desc {
			font-size: calc(0.9rem * var(--card-scale, 1));
		}
		.project-feature {
			font-size: calc(0.95rem * var(--card-scale, 1));
			padding: calc(10px * var(--card-scale, 1));
		}
	}
</style>
