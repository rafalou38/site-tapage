// src/routes/login/+server.ts
import { SESSION_COOKIE } from '#lib/server/auth.js';
import { redirect, type RequestHandler } from '@sveltejs/kit';

const CAS_URL = 'https://cascad.ensta.fr';
const SERVICE_URL = 'https://tapage.data-ensta.fr/auth/callback';

export const GET: RequestHandler = ({ cookies }) => {
  const token = cookies.get(SESSION_COOKIE);
  if(token !== undefined) {
    redirect(302, '/');
  }
  
  const loginUrl = `${CAS_URL}/login?service=${encodeURIComponent(SERVICE_URL)}`;
  redirect(302, loginUrl, { external: true });
}