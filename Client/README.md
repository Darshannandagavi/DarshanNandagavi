# Portfolio application

## Run locally

1. Put your MongoDB connection string in `backend/.env` as `MONGO_URI` (or use a repository-root `.env` file).
2. Install frontend dependencies with `pnpm install` in `Client`.
3. Install API dependencies with `pnpm install` in `backend`.
4. Start the API with `pnpm dev` in `backend` (or `pnpm dev:api` in `Client`).
5. In a second terminal, start the Vite frontend with `pnpm dev` in `Client`.

The API reads `backend/.env` first, then the root `.env`. Portfolio content is
loaded from the `portfolios` collection and is never populated with starter
content automatically. Contact form messages are saved to the
`contactmessages` collection through `POST /api/contact`.

For production, deploy the frontend and API and set `VITE_API_URL` to the API
base path or URL, for example `https://api.example.com/api`.
For Vercel, set `VITE_API_URL=/api`; `vercel.json` forwards API requests to
Render through the frontend origin so admin session cookies remain first-party.

## Admin editing

The admin editor is available at `/admin`. Configure these values in
`backend/.env` (see `backend/.env.example`) before signing in:

- `ADMIN_SESSION_SECRET` (at least 32 random characters; generate one with
  `node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"`).
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

Create the first admin account by running `pnpm admin:create` from the
`backend` directory. The command prompts for your email and password without
echoing the password, then stores a bcrypt hash in MongoDB. Use a password with
at least 16 characters and no more than 72 UTF-8 bytes. Public registration is
intentionally disabled. Change the password later from the admin editor's
**Account** tab; changing it invalidates other admin sessions.

Set `CLIENT_URL` to the exact frontend origin in production. For a frontend and
API on separate sites, set `COOKIE_SAME_SITE=none` and serve the API over HTTPS;
a same-site custom domain is preferred because browsers may restrict third-party
cookies. Keep all admin and Cloudinary secrets on the API server, never in the
frontend environment.

The Friday text assistant and voice assistant also use `GEMINI_API_KEY` from
`backend/.env`; never set a `VITE_GEMINI_API_KEY`. Text requests are proxied by
the API, while voice sessions use short-lived, single-use Gemini tokens. If a
Gemini key was previously included in a deployed frontend build, revoke or
rotate it in Google AI Studio and configure provider-side restrictions.

The editor opens on a Smart Edit portfolio preview: click editable text to
change it in place, then press Enter, Ctrl/Cmd+S, or click away to save; Escape
or **Discard** cancels the edit. Use section actions for lists and full forms.
Drag project cards to reorder or move categories; drag handles reorder
education and experience. You can paste or drop images on supported image
targets, and use **Edit full project details** for each complete project page.
Draft mode stores edits in this browser until **Publish all changes** is
selected; Live Site mode writes edits to MongoDB immediately. Undo and redo
support the last 10 changes. Smart Edit also supports section headings and
introductions, skill-group labels, project-category descriptions, and project
detail-page headings. Project forms support screenshot uploads to Cloudinary.
Project web addresses are created from project names automatically. Project
changes and the admin password hash are stored in MongoDB. To clear portfolio
content and restore an empty form structure without changing the admin account, run
`pnpm portfolio:reset` from the `backend` directory.

Choose **Theme** from the Smart Edit toolbar or the admin editor tabs to preview and
save the portfolio background, accent, card, text, muted-text, and border colors.
Separate dark and light preset groups include Google-inspired, cream-and-sage,
terracotta, lavender, and other palettes. Color pickers are also available, and
**Reset to Original** restores the default palette. Draft mode keeps theme changes
in the browser until publishing; Live Site mode saves them to MongoDB.

To merge the original portfolio content into MongoDB and apply the supplied
resume values, run `pnpm portfolio:seed` from the `backend` directory. The
seed fills missing content while preserving existing values; explicit values
in `backend/data/portfolioFormOverrides.json` replace only the fields they
specify. Portfolio text is stored in MongoDB; font family and sizing are
defined by the frontend stylesheets.
