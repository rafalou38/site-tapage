const predefinedHues: Record<string, number> = {
	tapage: 160
};

export function getGroupStyle(group: string): string {
	let hash = 0;
	for (const character of group) {
		hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
	}

	const hue = predefinedHues[group] ?? hash % 360;
	return `color: hsl(${hue} 80% 78%); background-color: hsl(${hue} 65% 45% / 0.18); border-color: hsl(${hue} 55% 55% / 0.45);`;
}

export function getGroupHue(group: string): number {
	let hash = 0;
	for (const character of group) {
		hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
	}

	return predefinedHues[group] ?? hash % 360;
}

export function toPathSegment(value: string): string {
	return value
		.normalize('NFKD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.trim()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-+|-+$/g, '');
}
