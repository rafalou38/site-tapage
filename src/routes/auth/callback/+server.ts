// src/routes/auth/callback/+server.ts
import { error, redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { XMLParser } from 'fast-xml-parser';
import {
	createSessionToken,
	SESSION_COOKIE,
	SESSION_MAX_AGE_SECONDS
} from '../../../lib/server/auth';
import { upsertUser } from '../../../lib/server/database';

interface CasAttributes {
	last_name?: string;
	uid?: string;
	'LdapAuthenticationHandler.dn'?: string;
	first_name?: string;
	email?: string;
	longTermAuthenticationRequestTokenUsed?: string;
	isFromNewLogin?: string;
	authenticationDate?: string;
}

interface CasServiceValidateResponse {
	serviceResponse: {
		authenticationSuccess: {
			user: string;
			attributes: CasAttributes;
		};
	};
}

const parser = new XMLParser({
	removeNSPrefix: true,
	trimValues: true
});

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseCasResponse(xml: string): CasServiceValidateResponse | null {
	const parsed: unknown = parser.parse(xml) as unknown;
	if (!isRecord(parsed) || !isRecord(parsed.serviceResponse)) return null;

	const success = parsed.serviceResponse.authenticationSuccess;
	if (!isRecord(success) || typeof success.user !== 'string' || !isRecord(success.attributes)) {
		return null;
	}

	const rawAttributes = success.attributes;
	const attributes: CasAttributes = {};
	for (const key of [
		'last_name',
		'uid',
		'LdapAuthenticationHandler.dn',
		'first_name',
		'email',
		'longTermAuthenticationRequestTokenUsed',
		'isFromNewLogin',
		'authenticationDate'
	] as const) {
		const value = rawAttributes[key];
		if (typeof value === 'string') attributes[key] = value;
	}

	return {
		serviceResponse: {
			authenticationSuccess: {
				user: success.user,
				attributes
			}
		}
	};
}

const CAS_URL = 'https://cascad.ensta.fr/';
const SERVICE_URL = 'https://tapage.data-ensta.fr/auth/callback';

export const GET: RequestHandler = async ({ url, cookies }) => {
	const ticket = url.searchParams.get('ticket');
	if (!ticket) redirect(302, '/login');

	const validateUrl = `${CAS_URL}/p3/serviceValidate?service=${encodeURIComponent(SERVICE_URL)}&ticket=${encodeURIComponent(ticket)}`;
	const res = await fetch(validateUrl);
	if (!res.ok) error(502, `Erreur CAS : ${res.status}`);

	const xml = await res.text();
	const data = parseCasResponse(xml);
	if (!data) error(401, "Échec de l'authentification CAS.");

	const attributes = data.serviceResponse?.authenticationSuccess?.attributes;
	const uid = attributes?.uid;
	const firstName = attributes?.first_name;
	const lastName = attributes?.last_name;
	const email = attributes?.email;

	if (!uid || !firstName || !lastName || !email) {
		error(401, "Échec de l'authentification CAS ou attributs utilisateur manquants.");
	}

	const user = { uid, firstName, lastName, email };
	await upsertUser(user);

	const token = await createSessionToken(user);
	cookies.set(SESSION_COOKIE, token, {
		path: '/',
		httpOnly: true,
		secure: true,
		sameSite: 'lax',
		maxAge: SESSION_MAX_AGE_SECONDS
	});

	redirect(302, '/');
};
