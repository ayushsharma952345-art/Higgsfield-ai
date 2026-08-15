# Higgsfield Better AI

A production-oriented AI generation app with real provider calls only (no mocks). It supports:

- Text-to-image, text-to-video, and image-to-video generation through fal.ai queue endpoints.
- Secure server-only API secrets via `FAL_KEY` and NextAuth secrets.
- Email/password authentication.
- Daily-refresh credits with configurable `DAILY_CREDITS`.
- Generation history persisted in a database.
- Authenticated downloads for completed generations.

## Setup

```bash
cp .env.example .env
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run dev
```

Required environment variables:

- `DATABASE_URL` - Prisma database URL. SQLite is configured by default for local development.
- `NEXTAUTH_URL` - canonical app URL.
- `NEXTAUTH_SECRET` - strong random secret.
- `FAL_KEY` - fal.ai API key in `key_id:key_secret` format.
- `DAILY_CREDITS` - optional daily quota, defaults to `20`.

## Production notes

Run `npx prisma migrate deploy` during deployment, set all secrets in the platform secret manager, and use a durable SQL database by adjusting `prisma/schema.prisma` provider and `DATABASE_URL`.
