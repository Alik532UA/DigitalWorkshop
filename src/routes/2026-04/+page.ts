import { experienceData } from '#lib/data/experience.ts';
import { educationData } from '#lib/data/education.ts';
import { skillsData } from '#lib/data/skills.ts';
import type { PageLoad } from './$types';

export const load: PageLoad = () => {
	return {
		experience: experienceData,
		education: educationData,
		skills: skillsData
	};
};
