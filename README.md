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
