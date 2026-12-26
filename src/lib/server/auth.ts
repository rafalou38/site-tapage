import { env } from 'node:process';
import { errors, jwtVerify, SignJWT, type JWTPayload } from 'jose';

export const SESSION_COOKIE = 'tapage_session';
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export interface AuthenticatedUser {
	uid: string;
	firstName: string;
	lastName: string;
	email: string;
}

function getJwtSecret(): Uint8Array {
	const secret = env.JWT_SECRET;
	if (!secret || new TextEncoder().encode(secret).byteLength < 32) {
		throw new Error('JWT_SECRET must contain at least 32 bytes.');
	}

	return new TextEncoder().encode(secret);
}

export function createSessionToken(user: AuthenticatedUser): Promise<string> {
	return new SignJWT({
		email: user.email,
		firstName: user.firstName,
		lastName: user.lastName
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

	if (
		typeof payload.sub !== 'string' ||
		typeof payload.firstName !== 'string' ||
		typeof payload.lastName !== 'string' ||
		typeof payload.email !== 'string'
	) {
		return null;
	}

	return {
		uid: payload.sub,
		firstName: payload.firstName,
		lastName: payload.lastName,
		email: payload.email
	};
}
