import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-bun';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, loadEnv } from 'vite';
import path from 'path';
import { readFileSync } from 'node:fs';
import { env as processEnv } from 'node:process';

export default defineConfig(({ mode }) => {
	const privateEnv = loadEnv(mode, import.meta.dirname, '');
	for (const key of ['MONGODB_URI', 'MONGODB_DB_NAME', 'JWT_SECRET'] as const) {
		processEnv[key] ||= privateEnv[key];
	}

	return {
		server: {
			host: true, // Écoute sur 0.0.0.0 (IPv4) et :: (IPv6)
			port: 5173,
			allowedHosts: ['tapage.data-ensta.fr', 'localhost', '127.0.0.1', '::1'],
			https: {
				key: readFileSync(path.resolve(import.meta.dirname, 'certs/key.pem')),
				cert: readFileSync(path.resolve(import.meta.dirname, 'certs/cert.pem'))
			}
		},
		plugins: [
			tailwindcss(),
			sveltekit({
				compilerOptions: {
					// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
					runes: ({ filename }) =>
						filename.split(/[/\\]/).includes('node_modules') ? undefined : true
				},
				adapter: adapter()
			})
		]
	};
});
