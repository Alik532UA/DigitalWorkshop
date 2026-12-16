// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Префікс `-webkit-backdrop-filter` руками не пишемо.
 *
 * Lightning CSS (мініфікатор Vite 8), побачивши пару «без префікса, потім
 * з префіксом», лишав у збірці тільки `-webkit-` — і Chrome із Firefox не
 * розмивали нічого. На dev-сервері при цьому все працювало. Префікс для
 * старих Safari збирач додає сам.
 */
function styles(dir: string): string[] {
	return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
		const path = join(dir, e.name);
		if (e.isDirectory()) return styles(path);
		return /\.(css|svelte)$/.test(e.name) ? [path] : [];
	});
}

describe('backdrop-filter без ручного префікса', () => {
	it('жоден стиль не оголошує -webkit-backdrop-filter', () => {
		const files = styles('src');
		expect(files.length).toBeGreaterThan(10);
		const bad = files.filter((f) =>
			/^\s*-webkit-backdrop-filter\s*:/m.test(readFileSync(f, 'utf8'))
		);
		expect(bad).toEqual([]);
	});
});
