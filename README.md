# Vrlss

A real-time community chat built with React, Vite and Supabase.

## Features
- Username + password registration and login
- Shared live chat with online presence
- Message replies and per-user view tracking
- Voice recording with live waveform, swipe-up lock and playback
- Image, video and file uploads
- Profile avatar and username editor
- Responsive desktop/mobile interface

## Setup
1. Create a dedicated Supabase project.
2. Apply `supabase/schema.sql` in the SQL Editor.
3. In Supabase Auth, disable email confirmations. Vrlss maps usernames to internal addresses at `@vrlss.chat`, so no email inbox is used.
4. Add Vercel environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (publishable key)
5. Redeploy the Vercel project.

## Local development
```bash
npm install
cp .env.example .env.local
npm run dev
```

## Cloudflare R2 media storage

Chat attachments, voice messages and profile avatars are uploaded to Cloudflare R2. Supabase stores only message/profile metadata and the public media URL.

Configure these **server-side Vercel environment variables** (do not add the R2 secrets to any `VITE_*` variable):
- `R2_ACCOUNT_ID`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET` (for example `vrlss-media`)
- `R2_PUBLIC_URL` (the public base URL for that bucket, without a trailing slash)

The API route also uses the existing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` values server-side to validate the signed-in user before issuing an upload URL.

Create the R2 bucket, enable its public custom domain, and configure bucket CORS to allow the Vrlss production domain and local development origin for `PUT` requests with the `Content-Type` header. The browser uploads directly to R2 using a short-lived signed URL; the R2 secret keys remain on the server.

After setting the variables, redeploy Vrlss. Existing Supabase-hosted media URLs are not migrated automatically; this change affects new uploads.
