import type { Handle } from '@sveltejs/kit/hooks';
import { SESSION_COOKIE, verifySessionToken } from './lib/server/auth';

export const handle: Handle = async ({ event, resolve }) => {
	const token = event.cookies.get(SESSION_COOKIE);
	console.log('token', token);
	event.locals.user = token ? await verifySessionToken(token) : null;

	if (token && !event.locals.user) {
		event.cookies.delete(SESSION_COOKIE, { path: '/' });
	}

	return resolve(event);
};
