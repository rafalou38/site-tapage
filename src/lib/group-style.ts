const predefinedHues: Record<string, number> = {
	tapage: 160
};

export function getGroupStyle(group: string, color?: string | null): string {
	const hue = getGroupHue(group, color);
	return `color: hsl(${hue} 80% 78%); background-color: hsl(${hue} 65% 45% / 0.18); border-color: hsl(${hue} 55% 55% / 0.45);`;
}

export function getGroupSurfaceStyle(group: string, color?: string | null): string {
	const hue = getGroupHue(group, color);
	return `background-color: hsl(${hue} 75% 78%); color: hsl(${hue} 75% 22%);`;
}

export function getGroupShopStyle(group: string, color?: string | null): string {
	const hue = getGroupHue(group, color);
	return `background-color: hsl(${hue} 75% 45% / 0.2); color: hsl(${hue} 80% 22%); border-color: hsl(${hue} 65% 42% / 0.65);`;
}

export function getGroupHue(group: string, color?: string | null): number {
	if (color && /^#[0-9a-fA-F]{6}$/.test(color)) {
		const red = Number.parseInt(color.slice(1, 3), 16) / 255;
		const green = Number.parseInt(color.slice(3, 5), 16) / 255;
		const blue = Number.parseInt(color.slice(5, 7), 16) / 255;
		const maximum = Math.max(red, green, blue);
		const minimum = Math.min(red, green, blue);
		const difference = maximum - minimum;

		if (difference === 0) return 0;
		if (maximum === red) return Math.round(60 * (((green - blue) / difference) % 6) + 360) % 360;
		if (maximum === green) return Math.round(60 * ((blue - red) / difference + 2));
		return Math.round(60 * ((red - green) / difference + 4));
	}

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
