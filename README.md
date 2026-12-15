# KEEVARA

Make media relevant again.

KEEVARA is a place for digital moments and Clippers. Clippers are the future of vlogs: short vertical videos that document a journey. Real people and real projects are documented from Day 1, with measurable progress (goals and milestones) and meaningful opportunities ("Open to" + "I can help").

- Next.js app. Local dev without DATABASE_URL runs in memory.
- Production: Supabase Postgres, schema keevara (tables keevara_state JSON snapshot, keevara_media bytea for uploaded photos and Clippers), role keevara_app.
- Example journeys are flagged isSeed. Set KEEVARA_HIDE_SEED=1 to hide them.
- Hosted on Render (free plan).
