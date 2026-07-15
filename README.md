# TikTok Comment Summarizer

Paste a TikTok video link and get a multilingual summary of its comment section: language breakdown, sentiment, themes with translated quotes, and notable patterns.

## Environment variables

Set these in `.env` locally, and in your Vercel project's Environment Variables for deployment:

| Variable | Used by | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | `lib/summarize.ts` | Google Gemini API key, used to call `gemini-flash-latest`. |
| `APIFY_TOKEN` | `lib/comments.ts` | Apify API token, used to run the `clockworks/tiktok-comments-scraper` actor. |
| `NEXT_PUBLIC_SUPABASE_URL` | `lib/supabase.ts` | Your Supabase project URL. |
| `SUPABASE_SERVICE_KEY` | `lib/supabase.ts` | Supabase service role key (server-only — never exposed to the client). |

Before first use, run `supabase/schema.sql` once in your Supabase project's SQL editor to create (or migrate) the `summaries` table.

## Development

```
npm install
npm run dev
```

## Build

```
npm run build
npm start
```
