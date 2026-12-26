# sv

Everything you need to build a Svelte project, powered by [`sv`](https://github.com/sveltejs/cli).

## Creating a project

If you're seeing this, you've probably already done this step. Congrats!

```sh
# create a new project
npx sv create my-app
```

To recreate this project with the same configuration:

```sh
# recreate this project
bun x sv@1.12.1 create --template minimal --types ts --add prettier eslint tailwindcss="plugins:forms,typography" sveltekit-adapter="adapter:bun" --install bun site-tapage
```

## Adding features

Add features to your project with `sv add`:

```sh
npx sv add
```

For example, to add Tailwind CSS:

```sh
npx sv add tailwindcss
```

## Developing

Once you've created a project and installed dependencies with `npm install` (or `pnpm install` or `yarn`), start a development server:

```sh
npm run dev

# or start the server and open the app in a new browser tab
npm run dev -- --open
```

## Building

To create a production version of your app:

```sh
npm run build
```

You can preview the production build with `npm run preview`.

## Authentication configuration

Copy `.env.example` to `.env` and configure:

- `MONGODB_URI`: MongoDB connection URI.
- `MONGODB_DB_NAME`: database name (defaults to `tapage`).
- `JWT_SECRET`: random secret of at least 32 bytes. Generate one with
  `openssl rand -base64 32`.

After a successful CAS login, the user profile is upserted into the `users`
collection and a seven-day JWT is stored in the `tapage_session` HttpOnly
cookie. The verified user is available to server handlers as
`event.locals.user`. Send a `POST` request to `/auth/logout` to clear the
session cookie.
