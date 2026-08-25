# Aapno Rajasthan Node + MongoDB API

This is the MERN replacement backend. The original Java backend remains untouched in `../Backend` as a rollback reference.

## Run

1. Copy `.env.example` to `.env`, then set `MONGODB_URI` and a long random `JWT_SECRET`.
2. Run `npm install`.
3. Run `npm run dev`.

The API listens at `http://localhost:8085`, preserving every active Website/Admin API path from the old Spring backend. Configure both frontends with `VITE_API_BASE_URL=http://localhost:8085`.

## Existing MySQL data

To copy existing data once, set `MYSQL_URL` in `.env` and run `npm run migrate:mysql`. The script preserves numeric `id` fields and migrates all legacy tables, including the inactive `readers` and `live_tv` tables, so existing frontend links and admin URLs continue to work.

## Cloudflare R2 images

Set the five `R2_*` variables in `.env`. Every new news image, CKEditor image, and logo is then uploaded directly to the configured R2 bucket; no new files are stored under `Server/uploads`.

To safely copy existing local images and update their news/logo URLs in MongoDB, run `npm run migrate:local-uploads`. The source files are deliberately retained locally after the copy.
