import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	createGroup,
	getAllGroups,
	getGroupProfiles,
	isUserAdmin,
	saveGroupProfile
} from '#lib/server/database.ts';
import { toPathSegment } from '#lib/group-style.ts';

async function requireAdmin(uid: string | undefined) {
	if (!uid || !(await isUserAdmin(uid))) error(403, 'Accès réservé aux administrateurs.');
	return uid;
}

export const load: PageServerLoad = async ({ locals }) => {
	await requireAdmin(locals.user?.uid);
	const names = await getAllGroups();
	return { groups: await getGroupProfiles(names) };
};

export const actions: Actions = {
	createGroup: async ({ request, locals }) => {
		await requireAdmin(locals.user?.uid);
		const formData = await request.formData();
		const rawName = formData.get('name');
		if (typeof rawName !== 'string') {
			return fail(400, { message: 'Le nom du groupe est invalide.' });
		}
		const name = rawName.trim();
		const segment = toPathSegment(name);
		if (
			!name ||
			name.length > 60 ||
			!segment ||
			segment.length > 64 ||
			/[\u0000-\u001f]/.test(name)
		) {
			return fail(400, { message: 'Le nom du groupe est invalide ou trop long.' });
		}

		const existingNames = await getAllGroups();
		const existingSegments = new Set(existingNames.map(toPathSegment));
		if (existingSegments.has(segment)) {
			return fail(409, { message: 'Un groupe avec ce nom ou ce chemin existe déjà.' });
		}
		if (!(await createGroup(name))) {
			return fail(409, { message: 'Ce groupe existe déjà.' });
		}
		redirect(303, '/admin/groups');
	},

	saveProfile: async ({ request, locals }) => {
		await requireAdmin(locals.user?.uid);
		const formData = await request.formData();
		const name = formData.get('name');
		const rawLogo = formData.get('logo');
		const color = formData.get('color');

		if (
			typeof name !== 'string' ||
			typeof rawLogo !== 'string' ||
			rawLogo.length > 2048 ||
			typeof color !== 'string' ||
			!/^#[0-9a-fA-F]{6}$/.test(color)
		) {
			return fail(400, { message: 'Les données du groupe sont invalides.' });
		}

		const groups = new Set(await getAllGroups());
		if (!groups.has(name)) return fail(404, { message: 'Ce groupe n’existe plus.' });
		const logo = rawLogo.trim() || null;
		if (logo !== null && !(logo.startsWith('/') && !logo.startsWith('//'))) {
			try {
				const url = new URL(logo);
				if (url.protocol !== 'https:' && url.protocol !== 'http:') {
					return fail(400, { message: 'Le logo doit être une URL HTTP(S) ou un chemin local.' });
				}
			} catch {
				return fail(400, { message: 'Le logo doit être une URL HTTP(S) ou un chemin local.' });
			}
		}

		await saveGroupProfile(name, { logo, color: color.toLowerCase() });
		redirect(303, '/admin/groups');
	}
};
