import { env } from 'node:process';
import { errors, jwtVerify, SignJWT, type JWTPayload } from 'jose';

export const SESSION_COOKIE = 'tapage_session';
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export interface AuthenticatedUser {
	uid: string;
	firstName: string;
	lastName: string;
	email: string;
	roles: string[];
	groups: string[];
}

function getJwtSecret(): Uint8Array {
	const secret = env.JWT_SECRET;
	if (!secret || new TextEncoder().encode(secret).byteLength < 32) {
		throw new Error('JWT_SECRET must contain at least 32 bytes.');
	}

	return new TextEncoder().encode(secret);
}

function isStringArray(value: unknown): value is string[] {
	return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function createSessionToken(user: AuthenticatedUser): Promise<string> {
	return new SignJWT({
		email: user.email,
		firstName: user.firstName,
		lastName: user.lastName,
		roles: user.roles,
		groups: user.groups
	})
		.setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
		.setSubject(user.uid)
		.setIssuer('tapage')
		.setAudience('tapage')
		.setIssuedAt()
		.setExpirationTime('7d')
		.sign(getJwtSecret());
}

export async function verifySessionToken(token: string): Promise<AuthenticatedUser | null> {
	let payload: JWTPayload;
	try {
		({ payload } = await jwtVerify(token, getJwtSecret(), {
			algorithms: ['HS256'],
			issuer: 'tapage',
			audience: 'tapage'
		}));
	} catch (cause) {
		if (cause instanceof errors.JOSEError) return null;
		throw cause;
	}

	const roles =
		payload.roles === undefined ? [] : isStringArray(payload.roles) ? payload.roles : null;
	const groups =
		payload.groups === undefined ? [] : isStringArray(payload.groups) ? payload.groups : null;

	if (
		typeof payload.sub !== 'string' ||
		typeof payload.firstName !== 'string' ||
		typeof payload.lastName !== 'string' ||
		typeof payload.email !== 'string' ||
		roles === null ||
		groups === null
	) {
		return null;
	}

	return {
		uid: payload.sub,
		firstName: payload.firstName,
		lastName: payload.lastName,
		email: payload.email,
		roles,
		groups
	};
}
