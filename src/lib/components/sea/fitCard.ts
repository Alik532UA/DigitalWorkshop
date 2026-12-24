import type { Attachment } from 'svelte/attachments';

/**
 * Зменшує картку на телефоні, коли вона вища за місце під неї (`--card-scale`).
 *
 * `_language` не читається: довжина тексту залежить від мови, і саме зміна цього
 * аргументу перезапускає підгонку. `state` читається під час самої підгонки, а
 * не тут, — інакше зміна ширини вікна знімала б і ставила слухача заново.
 */
export function fitCard(
	state: { readonly isMobile: boolean },
	_language: string
): Attachment<HTMLElement> {
	return (node) => {
		const check = () => {
			if (!state.isMobile && window.innerWidth > 768) {
				node.style.removeProperty('--card-scale');
				return;
			}
			node.style.setProperty('--card-scale', '1');
			const h = node.offsetHeight,
				winH = window.innerHeight,
				max = Math.min(winH * 0.85, winH - 160);
			if (h > max && h > 0) {
				let s = Math.max(0.65, Math.min(1, max / h));
				node.style.setProperty('--card-scale', s.toFixed(3));
				if (node.offsetHeight > max) {
					s = Math.max(0.62, Math.min(s, s * (max / node.offsetHeight)));
					node.style.setProperty('--card-scale', s.toFixed(3));
				}
			}
		};
		requestAnimationFrame(check);
		window.addEventListener('resize', check, { passive: true });
		if (document.fonts) document.fonts.ready.then(check);
		return () => window.removeEventListener('resize', check);
	};
}
