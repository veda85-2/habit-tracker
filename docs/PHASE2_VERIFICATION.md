# Bloom — Phase 2 Supabase Integration & Verification Guide

## 1. Environment Variables
Create a `.env.local` file in the project root (already excluded by `.gitignore`):

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=YOUR_PUBLISHABLE_OR_ANON_KEY
```

- Use **only** the public Project URL and Publishable (or legacy `anon`) key.
- **Never** expose `service_role` keys or database passwords in `.env.local` or any `VITE_*` variable.

## 2. Database Migration & RLS Setup
1. Open your Supabase project dashboard -> **SQL Editor**.
2. Paste and execute the entire contents of `supabase/migrations/202612220001_phase2_bloom_schema.sql`.
3. Verify under **Database -> Tables** that RLS is enabled on:
   - `profiles`, `user_preferences`, `habits`, `habit_completions`, `journal_entries`, `reminders`, `focus_sessions`.

## 3. Authentication & OAuth Redirect URLs
1. In Supabase Dashboard -> **Authentication -> Providers**:
   - Enable **Email** (with email confirmation enabled).
   - Enable **Google** and add your Google Cloud OAuth Client ID and Client Secret.
2. Under **Authentication -> URL Configuration**:
   - **Site URL**: `http://localhost:5173` (update to your production HTTPS domain on deploy).
   - **Redirect URLs**:
     - `http://localhost:5173/dashboard`
     - `http://localhost:5173/auth/verify-email`
     - `http://localhost:5173/auth/reset-password`

## 4. End-to-End Verification Checklist (Live Supabase)
Execute these checks once `.env.local` is configured and `npm run dev` is restarted:

1. **Registration & Email Verification**:
   - Open `/auth/signup`, create Account A.
   - Confirm verification email arrives, click the verification link -> `/auth/verify-email` exchanges the code and directs into `/onboarding`.
   - Complete onboarding and confirm new user starts with zero demo habits (only newly created habits).
2. **Persistence After Refresh**:
   - Create a habit, set a reminder, toggle completion today, write a journal entry, switch theme/dark mode, and complete a Focus session.
   - Hard-refresh the browser (`Ctrl+R`): confirm all habits, completions, journal entries, and preferences persist from Postgres.
3. **Session Restoration & Protected Routes**:
   - Sign out -> attempt to navigate directly to `/dashboard`, `/habits`, `/calendar`, `/focus`, `/analytics`, `/journal`, `/settings`.
   - Confirm automatic redirect to `/auth/login` with zero Demo Mode fallback.
4. **Cross-Account Data Isolation & Account Switching**:
   - Sign in as Account A, verify habits. Sign out and sign in as Account B.
   - Confirm Account A's data is completely absent and Account B only sees Account B's records.
   - In browser DevTools or SQL test, confirm querying `habits` or inserting a `habit_completion` / `reminder` referencing Account A's `habit_id` while authenticated as Account B is rejected by PostgreSQL RLS.
5. **Duplicate Completion Prevention**:
   - Rapidly double-click a habit completion checkbox or execute two inserts for the same `(habit_id, completion_date)`.
   - Confirm `uq_habit_completion_per_day` prevents duplicate rows.
6. **Unauthorized Access & Expired Sessions**:
   - Using an unauthenticated `anon` request against `/rest/v1/habits`, confirm zero rows are returned (`401` / `403`).
   - Clear or invalidate the auth token and trigger a mutation: verify `SupabaseAuthExpiredError` clears local state and redirects to `/auth/login` with an expiration notice.
