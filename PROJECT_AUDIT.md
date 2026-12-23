# Bloom Habit Tracker — Comprehensive Engineering, Security, QA & UX Audit

**Project:** Bloom (`bloom-habit-tracker`)  
**Audit Date:** 2026-12-23  
**Scope:** Full static source inspection across configuration, SQL migrations, authentication, privacy/security lock system, state management, services, pages, UI components, PWA manifest/service worker, and non-mutating local verification scripts.  
**Constraint Check:** Zero application source files, database schemas, `.env.local` secrets, or running dev processes were modified during this audit.

---

## 1. Verification Scope: Static Code Inspection vs. Runtime Testing

To prevent false confidence, this audit strictly separates checks executed in this environment from runtime behaviors not yet verified in a live browser/Supabase session.

### 1.1 Executed & Observed in This Audit
- **Static Source Inspection:** Read and cross-referenced all core files across `src/`, `supabase/migrations/`, `vite.config.ts`, `index.html`, `.gitignore`, and `.env.example`.
- **TypeScript Strict Type Checking (`npm run typecheck`):** Executed `tsc -b --noEmit` — **Passed** (0 errors).
- **Local Phase 2 Verification Suite (`node scripts/verify-phase2.mjs`):** Executed — **Passed** (`ALL_PHASE2_LOCAL_VERIFICATION_PASSED`), verifying:
  - SQL migration structure for all 7 tables, `ENABLE ROW LEVEL SECURITY`, `REVOKE ALL ... FROM anon`, `uq_habit_completion_per_day`, and cross-table habit ownership checks.
  - `.gitignore` exclusion of `.env.local` and zero `service_role` strings in `src/`.
  - `isAuthError` / `SupabaseAuthExpiredError`, `createEmptyUserProfile`, PBKDF2 PIN hashing/verification, `analyticsService` future-date/streak logic, and all 9 unit cases of `resolveProtectedRouteDecision`.
- **Static Dead-Code Scan (PowerShell `Select-String` across `src/`):** Empirically identified 3 orphaned component files with zero imports (`QuickReflectionCard.tsx`, `WeeklyChart.tsx`, `HabitCard.tsx`).

### 1.2 Not Executed at Runtime (Awaiting Live Browser / Supabase E2E Testing)
- **Live Browser Rendering & Chrome DevTools Inspection:** Not executed in this session (Chrome remote debugging was unavailable in this environment). Visual layout at `320px`, `768px`, and `1280px` relies on static CSS/grid inspection.
- **Live Supabase Auth & Postgres RLS Round-Trips:** Email confirmation link clicks, Google OAuth redirects, `PASSWORD_RECOVERY` email flows, multi-account RLS cross-user query rejection, live duplicate completion SQL rejection, and live `TOKEN_REFRESHED` / expired JWT behavior were inspected statically rather than executed against a live Supabase project.
- **Browser APIs at Runtime:** WebAuthn hardware prompts (`navigator.credentials.create/get`), Web Audio synthesis (`AudioContext`), `Notification` permission prompts, Fullscreen API, and real offline service-worker fetch fallback were inspected statically.

---

## 2. Executive Risk Summary

| Severity | Count | Primary Themes |
| :--- | :---: | :--- |
| **Critical** | 0 | No exposed `service_role` keys, plaintext passwords, or missing RLS policies found. |
| **High** | 6 | React 19 `setProfile` updater side-effect bug losing profile/preference saves; volatile PIN/Journal/biometric lock wiped on refresh; Journal PIN bypassable via Calendar page; unhandled async habit creation promises & stale rollback closures; incomplete `auth.users` deletion; dead/unused components (`HabitCard`, `WeeklyChart`, `QuickReflectionCard`). |
| **Medium** | 11 | Email verification PKCE-only / lost email on refresh; competing signup redirect; background token revocation notice gap; `FocusPage` daily session count resets on refresh; unused notification preferences; `ProfileSettingsPage` stale local form state; `AppContext` monolith causing tree-wide re-renders; offline UX landing on profile error instead of offline notice; modal focus trap/ARIA ID gaps. |
| **Low** | 7 | Exposed internal engineering jargon in user-facing copy; collapsed sidebar stale tooltip; duplicate Google SVG & reminder logic; unmemoized calendar/streak inner loops; large entry chunk size (`~756 kB`); `HabitRow` reminder text & `MisoCompanion` screen-reader state names. |

---

## 3. Authentication Audit

### Issue AUTH-1: Signup Auto-Confirm Competing Navigation Race
- **Severity:** Medium
- **Description:** When Supabase email confirmation is disabled or auto-confirmed, `SignupPage` triggers two concurrent redirects (`/dashboard` via `useEffect` and `/onboarding` via `handleSubmit`).
- **Affected Files & Lines:** `src/pages/auth/SignupPage.tsx:29-33`, `src/pages/auth/SignupPage.tsx:45-56`
- **Root Cause:** `signUpWithPassword` sets `session` and `mode = 'authenticated'`. The `useEffect` on line 29 watches `mode === 'authenticated'` and calls `navigate('/dashboard', { replace: true })`, while line 54 calls `navigate('/onboarding')` right after `await signUpWithPassword(...)`.
- **Recommended Solution:** Remove the imperative `navigate('/onboarding')` on line 54 (or unify both paths to navigate to `/dashboard`, letting `ProtectedRoute` resolve `/onboarding` vs `/dashboard` once `profileStatus === 'ready'`).
- **Dependencies:** `AuthContext`, `ProtectedRoute`.
- **Verification Procedure:** Configure a test Supabase project with email auto-confirm enabled, submit `/auth/signup`, and verify a single clean transition to `/onboarding` without double history entries.

### Issue AUTH-2: Email Verification Only Handles `?code=` PKCE Links and Loses `pendingVerificationEmail` on Refresh
- **Severity:** Medium
- **Description:** Refreshing `/auth/verify-email` erases `pendingVerificationEmail` so the "Resend verification email" button disappears; implicit hash-fragment verification links (`#access_token=...` or `#error_description=...`) are not surfaced if used.
- **Affected Files & Lines:** `src/contexts/AuthContext.tsx:48`, `src/pages/auth/VerifyEmailPage.tsx:24-39`, `src/pages/auth/VerifyEmailPage.tsx:118-127`
- **Root Cause:** `pendingVerificationEmail` is stored solely in volatile React state (`useState(null)`), and `VerifyEmailPage` only inspects `searchParams.get('code')` and `searchParams.get('error_description')` rather than `window.location.hash` or `token_hash` + `type` parameters.
- **Recommended Solution:** Allow the user to type/edit their email on `/auth/verify-email` when `pendingVerificationEmail` is null (or store non-sensitive pending email in `sessionStorage`), and parse hash `error_description` + `token_hash` via `supabase.auth.verifyOtp` when present.
- **Dependencies:** `AuthContext`, Supabase Email Templates.
- **Verification Procedure:** Sign up, refresh `/auth/verify-email`, verify resend still works; test both PKCE `?code=` and `token_hash` verification links.

### Issue AUTH-3: Background Session Revocation / Failed Token Refresh Silently Drops Notice
- **Severity:** Low
- **Description:** If a user's refresh token is revoked remotely (`Sign out from all devices` elsewhere) or expires in the background, `onAuthStateChange` fires `SIGNED_OUT` (`nextSession = null`) without setting `sessionExpiredNotice`, redirecting to `/auth/login` with no explanation.
- **Affected Files & Lines:** `src/contexts/AuthContext.tsx:69-88`
- **Root Cause:** `setSessionExpiredNotice` is only populated in `getSession()` errors (`line 62`) or explicit `exitSession(reasonNotice)` calls (`line 125`), whereas `onAuthStateChange` sets `setSessionExpiredNotice(null)` when `nextSession` exists and leaves it `null` when `SIGNED_OUT` occurs unexpectedly.
- **Recommended Solution:** Track `intentionalSignOutRef` in `AuthContext` (`exitSession` / `signOutAllDevices`). When `event === 'SIGNED_OUT'` fires without intentional sign-out while previously authenticated, set `sessionExpiredNotice`.
- **Dependencies:** `AuthContext`.
- **Verification Procedure:** Sign in on Browser A and Browser B, invoke `signOutAllDevices` on Browser B, trigger token refresh on Browser A, and confirm Browser A displays an expiration banner on `/auth/login`.

### Issue AUTH-4: Verified Correct Behavior — Session Restoration, Profile Fetch, & Onboarding Guard
- **Status:** Verified statically and via unit state-machine tests (`scripts/verify-phase2.mjs`).
- **Details:** `ProtectedRoute.tsx:16-90` and `routing.ts:11-47` now block navigation decisions until `authStatus !== 'loading'` and `profileStatus === 'ready' && loadedUserId === user.id`. `AppContext.tsx:253-321` fetches `profiles` by `user.id` (`supabaseRepository.ts:210`), maps `Boolean(profileRow.onboarding_completed)` (`line 279`), uses `${currentUserId}:${loadAttempt}` to prevent `TOKEN_REFRESHED` wipes, and `ProtectedRoute` redirects completed users away from `/onboarding` (`routing.ts:42-44`) and enters `'profile-error'` on DB failure without demo fallback.
- **Minor Note:** `AuthLayout.tsx:48` still displays static `"Phase 1 UI prepared for Supabase authentication · Interactive Demo Mode available"` even when `supabaseConfigured` is true.

---

## 4. Security and Privacy Audit

### Issue SEC-1: Application PIN and Journal Privacy Lock Vanish on Browser Refresh
- **Severity:** High
- **Description:** Setting a 6-digit App PIN or Journal Privacy PIN protects only the current JavaScript memory heap; refreshing the browser or reopening the PWA completely clears both locks.
- **Affected Files & Lines:** `src/contexts/AppContext.tsx:140-147`, `src/contexts/AppContext.tsx:177-179`, `src/contexts/AppContext.tsx:207-218`, `src/contexts/AppContext.tsx:1006-1046`
- **Root Cause:** `security` (`appPinHash`, `journalPinHash`, `autoLockMinutes`, `lockOnBackground`, `biometricEnabled`, `biometricCredentialId`) is stored strictly in React `useState(INITIAL_SECURITY)`. Neither `user_preferences` in PostgreSQL nor `localStorage` persists the salted PBKDF2 PIN hash or lock configuration, and `isAppLocked` always initializes to `false`.
- **Recommended Solution:** Persist the non-plaintext salted PBKDF2 hash record `{ hashHex, saltHex }` and lock settings (`autoLockMinutes`, `lockOnBackground`, `biometricEnabled`, `biometricCredentialId`) scoped per `userId` (e.g. in `user_preferences` or scoped `localStorage` keyed by `user.id` for device-local locks), initialize `isAppLocked = Boolean(appPinHash)` and `isJournalUnlocked = !Boolean(journalPinHash)` on hydration, and clear cleanly on logout. Document clearly that client-side PIN locks only protect casual screen access rather than DevTools/storage inspection.
- **Dependencies:** `AppContext`, `supabaseRepository` / `localStorage` scoped store, optional SQL column addition if synced across devices.
- **Verification Procedure:** Enable a 6-digit App PIN and separate Journal PIN, hard-refresh the page, and confirm the Lock Screen and Journal Gate remain active and require the PIN before displaying any content.

### Issue SEC-2: Separate Journal Privacy Lock Is Bypassed on the Calendar Page and Lacks Auto-Lock
- **Severity:** High
- **Description:** Even when the user sets a separate Journal PIN and locks `/journal`, their private journal mood and reflection text remain visible in the Calendar day-detail drawer without entering the Journal PIN. Additionally, if only a Journal PIN is set (no App PIN), inactivity and background return never re-lock the Journal.
- **Affected Files & Lines:** `src/pages/CalendarPage.tsx:318-334`, `src/contexts/AppContext.tsx:351-378`
- **Root Cause:** `CalendarPage.tsx:49-52` reads `journalEntries` directly from `useApp()` without checking `security.journalPinHash && !isJournalUnlocked`. Meanwhile `AppContext.tsx:353, 366` guards both the inactivity interval and `visibilitychange` lock behind `if (!security.appPinHash ...)`, ignoring standalone Journal locks.
- **Recommended Solution:** Redact or hide `selectedJournal` reflection details in `CalendarPage` whenever `security.journalPinHash && !isJournalUnlocked` (showing a subtle "Journal locked" prompt linking to `/journal`), and run inactivity/background lock checks independently for `security.journalPinHash`.
- **Dependencies:** `CalendarPage.tsx`, `AppContext.tsx`.
- **Verification Procedure:** Enable only a Journal PIN, lock the journal, open `/calendar`, select a date with a reflection, and confirm the reflection text is hidden; wait past inactivity timeout or switch tabs and confirm `/journal` re-locks.

### Issue SEC-3: Biometric Unlock Persists Nowhere and Performs Client-Only Assertion Without Signature Verification
- **Severity:** High
- **Description:** Local WebAuthn biometric registration (`credentialId`) disappears on refresh (same root cause as SEC-1), and `verifyLocalBiometricUnlock` does not verify the returned `AuthenticatorAssertionResponse` signature against a stored public key.
- **Affected Files & Lines:** `src/services/securityService.ts:127-205`, `src/contexts/AppContext.tsx:1076-1089`
- **Root Cause:** `registerLocalBiometricCredential` stores only `credential.rawId` in volatile `security` state (`SecuritySettingsSection.tsx:70-74`) and discards the public key. `verifyLocalBiometricUnlock` passes only if `navigator.credentials.get(...)` resolves truthy.
- **Recommended Solution:** Persist `biometricCredentialId` alongside `security` settings (per-device in `localStorage` since WebAuthn platform authenticators are device-bound), and keep explicit documentation (or move WebAuthn challenge + COSE signature verification to a Supabase Edge Function if server-verified unlock is ever desired).
- **Dependencies:** SEC-1 storage fix; optional Edge Function for server-verified WebAuthn.
- **Verification Procedure:** Register Windows Hello / Touch ID on localhost, lock the app, refresh, unlock via biometrics, and test cancellation/failure cases.

### Issue SEC-4: Account Deletion Cannot Delete `auth.users` Identity and Signs Out Even If Data Deletion Fails
- **Severity:** High
- **Description:** Clicking "Delete workspace data" deletes database rows via RLS, does not delete the `auth.users` authentication record (requiring a backend Edge Function with `service_role`), and still logs the user out even if `deleteAllUserWorkspaceRows` fails partway.
- **Affected Files & Lines:** `src/pages/ProfileSettingsPage.tsx:388-406`, `src/contexts/AppContext.tsx:860-883`, `src/services/supabaseRepository.ts:666-683`
- **Root Cause:** `clearWorkspaceToEmpty` catches errors via `handleSupabaseFailure` and resolves cleanly without returning a `boolean` success indicator, so `ProfileSettingsPage.tsx:400-403` proceeds unconditionally to `exitSession()` and `navigate('/')`. In addition, Supabase client SDKs intentionally disallow deleting `auth.users` without a server-side `service_role` function.
- **Recommended Solution:** Have `clearWorkspaceToEmpty()` return `Promise<boolean>` (returning `false` on error so `ProfileSettingsPage` does not sign out on failure), and implement a small Supabase Edge Function (`delete-account`) using `supabaseAdmin.auth.admin.deleteUser(user.id)` verified by the user's JWT for true account deletion.
- **Dependencies:** Supabase Edge Functions (`service_role` secret stored exclusively on Supabase servers).
- **Verification Procedure:** Mock/force a network failure during deletion and confirm the user remains signed in with an error toast; after adding the Edge Function, verify `auth.users` row removal prevents re-login with the old credentials.

### Issue SEC-5: Verified Strong Controls — RLS Policies, Credentials Hygiene & SW Exclusion
- **Status:** Verified statically (`supabase/migrations/202612220001_phase2_bloom_schema.sql`, `.gitignore`, `.env.example`, `vite.config.ts`).
- **Details:**
  - All 7 tables (`profiles`, `user_preferences`, `habits`, `habit_completions`, `journal_entries`, `reminders`, `focus_sessions`) enable RLS (`lines 234-240`), revoke `anon` privileges (`lines 243-249`), and scope `SELECT/INSERT/UPDATE/DELETE` via `auth.uid()`.
  - `habit_completions` (`uq_habit_completion_per_day`, `line 113`), `reminders` (`lines 393-413`), and `focus_sessions` (`lines 429-456`) validate ownership of parent `habit_id` in both `USING` and `WITH CHECK`.
  - `.env.local` is ignored in `.gitignore:15`; zero `service_role` strings exist in `src/`; `vite.config.ts:54-63` configures `NetworkOnly` for `*.supabase.co`, `/auth/`, `/rest/`, and `/api/`.

---

## 5. Functionality Audit

### Issue FUNC-1: `updateProfile` Reads Side-Effect Variable Mutated Inside React 19 `setState` Updater (Silent Save Failure!)
- **Severity:** High
- **Description:** Updating preferred name, companion name, bio, colour theme, dark mode, animations toggle, companion tone, dashboard visibility, or reminder settings may fail to persist to Supabase at all in React 19 concurrent/batched updates.
- **Affected Files & Lines:** `src/contexts/AppContext.tsx:498-514`
- **Root Cause:** `updateProfile` initializes `let nextProfileSnapshot: UserProfile | null = null;`, runs `setProfile((prev) => { nextProfileSnapshot = { ...prev, ...patch }; return nextProfileSnapshot; });`, and immediately checks `if (supabaseConfigured && client && user && nextProfileSnapshot)` on the very next synchronous line. In React 18/19 automatic batching, updater callbacks are deferred until the next render pass, leaving `nextProfileSnapshot === null` at line 507 so `saveProfileAndPreferences(...)` is skipped!
- **Recommended Solution:** Build `const nextProfile = { ...profile, ...patch }` directly from `profile` (or track latest `profileRef.current`) before calling `setProfile(nextProfile)` and `saveProfileAndPreferences(client, user.id, nextProfile)`, and keep `updateProfile` returning a `Promise<void>` with rollback if the Supabase write rejects.
- **Dependencies:** `AppContext.tsx`, `supabaseRepository.ts`.
- **Verification Procedure:** In live Supabase mode, toggle Dark Mode, change Theme, and rename Miso in Settings, hard-refresh immediately, and verify all changes persist in `user_preferences`.

### Issue FUNC-2: Stale Closure Rollbacks & Unhandled Promise Rejections on Habit/Journal Mutations
- **Severity:** High
- **Description:** Rapidly toggling two habits or deleting an item while a prior network call fails causes stale-state rollbacks that overwrite concurrent successful mutations. Additionally, failing `createHabit` throws an unhandled promise rejection in `DashboardPage` and `HabitsPage`.
- **Affected Files & Lines:** `src/contexts/AppContext.tsx:588-590`, `644-656`, `664-685`, `699-711`, `727-741`, `744-785`, `854-869`; `src/pages/DashboardPage.tsx:76-86`, `266-272`; `src/pages/HabitsPage.tsx:260-266`
- **Root Cause:**
  1. `toggleHabitCompletion`, `deleteHabit`, `archiveHabit`, `restoreHabit`, `updateHabitReminder`, and `deleteJournalEntry` capture `prevCompletions`/`prevHabits`/`prevEntries` from the outer closure and restore the entire array on error instead of performing an atomic functional rollback (`setState(curr => ...)`).
  2. `DashboardPage.tsx:76` emits `"Checked off"` synchronously before `toggleHabitCompletionRow` resolves.
  3. `HabitFormModal.tsx:148-167` calls `onSave(...)` synchronously and `onClose()` immediately, while `DashboardPage.tsx:270` and `HabitsPage.tsx:264` invoke `createHabit(draft)` (which `throw err` on line 589) without `await`/`catch`.
- **Recommended Solution:** Replace full-array closure rollbacks with targeted functional state updates (re-inserting/removing only the failed item ID/date), await `onSave` inside `HabitFormModal` (keeping modal open with error/toast if creation fails), and only show `"Checked off"` or catch errors cleanly.
- **Dependencies:** `AppContext.tsx`, `HabitFormModal.tsx`, `DashboardPage.tsx`, `HabitsPage.tsx`.
- **Verification Procedure:** Simulate offline/500 error in browser DevTools Network tab, create a habit and toggle two completions rapidly; confirm zero unhandled promise rejections and zero corruption of unrelated items.

### Issue FUNC-3: `FocusPage` Completed Sessions Count Ignores Persisted `focus_sessions` Records
- **Severity:** Medium
- **Description:** Refreshing `/focus` resets the `"X focus sessions today"` counter to `"Quiet focus space"`, even though completed sessions are saved to Supabase `focus_sessions` and loaded into `AppContext.focusSessions`.
- **Affected Files & Lines:** `src/pages/FocusPage.tsx:57`, `src/pages/FocusPage.tsx:89-97`, `src/contexts/AppContext.tsx:148`
- **Root Cause:** `FocusPage` uses an isolated local counter `useState(0)` (`completedSessions`) instead of reading `focusSessions` from `useApp()` and filtering for `phase === 'focus'` completed on `todayKey`.
- **Recommended Solution:** Derive `todayFocusCount` via `useMemo` from `focusSessions` in `useApp()`, filtering records where `session.phase === 'focus'` and `toDateKey(new Date(session.completedAt)) === todayKey`.
- **Dependencies:** `FocusPage.tsx`, `AppContext.tsx`.
- **Verification Procedure:** Complete a 1-minute focus session, verify `"1 focus session today"`, hard-refresh `/focus`, and confirm the count persists.

### Issue FUNC-4: `ProfileSettingsPage` Form Fields Do Not Sync When Profile Loads or Resets
- **Severity:** Medium
- **Description:** `preferredName`, `companionName`, and `bio` inputs in `ProfileSettingsPage` initialize once from `profile` on mount and ignore subsequent updates (`resetDemoWorkspace` or delayed profile hydration).
- **Affected Files & Lines:** `src/pages/ProfileSettingsPage.tsx:72-74`
- **Root Cause:** Missing `useEffect` synchronizing local form drafts with `[profile.preferredName, profile.companionName, profile.bio]`.
- **Recommended Solution:** Add a `useEffect` syncing those 3 local states whenever `profile` updates.
- **Dependencies:** None.
- **Verification Procedure:** Open Settings in Demo Mode, click "Restore sample demo data", and confirm form inputs immediately reflect restored values.

### Issue FUNC-5: Unused `NotificationPreferences` Fields & Client-Only Reminder / Web Push Scope
- **Severity:** Medium
- **Description:** `dailyReminderEnabled`, `dailyReminderTime`, `weeklyReviewEnabled`, and `gentleNudgesEnabled` exist in `types/index.ts:123-126` and Postgres `user_preferences.notifications`, yet have no UI controls or scheduler behavior. Meanwhile, per-habit reminders and 5/10/15m snoozes work only while Bloom is open (`setInterval`), and `subscribeToWebPush` has no backend subscription table or Edge Function.
- **Affected Files & Lines:** `src/types/index.ts:116-127`, `src/services/pushService.ts:78-107`, `src/contexts/AppContext.tsx:380-467`, `src/components/reminders/ReminderSettingsSection.tsx`
- **Root Cause:** Legacy Phase 1 preference fields remained in `NotificationPreferences` after moving to per-habit reminder schedules; Web Push backend (`push_subscriptions` table + VAPID cron Edge Function) is intentionally deferred beyond Phase 2 frontend scope.
- **Recommended Solution:** Remove or expose the 4 legacy fields cleanly; add a `push_subscriptions` table + Edge Function when background alarms are prioritized, and persist active snoozes in `sessionStorage` so short snoozes survive an accidental reload while open.
- **Dependencies:** Supabase Edge Function + VAPID key pair for closed-app Web Push.
- **Verification Procedure:** Verify in-app reminder modal/toast, snooze wakeups, quiet hours, and Web Audio sound playback while app stays open.

### Issue FUNC-6: `OnboardingPage` Static Module-Load `startDate` & `STARTER_HABITS`
- **Severity:** Low
- **Description:** `STARTER_HABITS` evaluates `getTodayKey()` at module import time (`OnboardingPage.tsx:41-89`), which becomes stale if the tab stays open past midnight before onboarding completes.
- **Affected Files & Lines:** `src/pages/OnboardingPage.tsx:33-90`
- **Root Cause:** `startDate: getTodayKey()` is defined in a top-level module constant instead of inside `handleFinish`.
- **Recommended Solution:** Refresh `startDate: getTodayKey()` when building `chosenStarters` inside `handleFinish`.
- **Dependencies:** None.
- **Verification Procedure:** Unit test `OnboardingPage` starter draft creation across simulated date change.

### Issue FUNC-7: Offline Experience & PWA Manifest / SW Gaps
- **Severity:** Medium
- **Description:**
  1. When Supabase is configured and the user opens/refreshes the app while offline, `navigateFallback: '/index.html'` loads the app shell, `getSession()` reads the cached token, `fetchWorkspaceData` fails (`NetworkOnly`), and `ProtectedRoute` renders `"Could not load your profile"` instead of an offline-aware state or `/offline.html`.
  2. Google Fonts (`index.html:16-19`) are not cached by `vite-plugin-pwa`, causing offline typography fallback.
  3. `initServiceWorker()` (`src/main.tsx:6`, `src/lib/pwa.ts:15-20`) passes no `onNeedRefresh` prompt, and `BeforeInstallPromptEvent` (`src/lib/pwa.ts:3`) is unused (no custom install UI).
- **Affected Files & Lines:** `vite.config.ts:47-65`, `index.html:16-19`, `src/lib/pwa.ts:1-26`, `src/main.tsx:6`, `src/components/auth/ProtectedRoute.tsx:42-77`
- **Root Cause:** SPA precaching + `NetworkOnly` policy correctly avoids caching private user data, leaving authenticated offline refresh with no read cache by design, while `ProtectedRoute` treats offline network errors identically to DB errors.
- **Recommended Solution:** In `ProtectedRoute` `'profile-error'`, check `navigator.onLine === false` to show a calm offline message (`OfflineBanner` + "You're offline — reconnect to sync") distinct from a database failure; optionally cache Google Font stylesheets/woff2 via Workbox `CacheFirst` (static font assets only, zero private data) and wire an optional `onNeedRefresh` toast.
- **Dependencies:** `vite.config.ts`, `ProtectedRoute.tsx`, `pwa.ts`.
- **Verification Procedure:** Build `npm run build`, serve `dist/`, go offline in Chrome DevTools Network tab, refresh `/dashboard`, and verify calm offline fallback UI without private data leakage in Cache Storage.

---

## 6. UI / UX Audit

### Issue UX-1: Developer / Engineering Jargon Exposed in End-User Interfaces
- **Severity:** Medium
- **Description:** Multiple user-facing screens contain internal architecture jargon (`PBKDF2-SHA256`, `WebAuthn`, `VAPID server`, `Row Level Security`, `PostgreSQL`, `Supabase Edge Function`, `Phase 1 / Phase 2`).
- **Affected Files & Lines:**
  - `src/components/security/SecuritySettingsSection.tsx:107-127`, `src/components/security/PinDialogModal.tsx:91-94`, `src/components/security/LockScreen.tsx:111-114`
  - `src/components/reminders/ReminderSettingsSection.tsx:108`, `370-371`
  - `src/pages/ProfileSettingsPage.tsx:356-365`, `397`
  - `src/layouts/AuthLayout.tsx:48`
  - `src/pages/LandingPage.tsx:287-289`, `480`
- **Root Cause:** Technical transparency notes written during Phase 1/2 engineering milestones remained directly in end-user copy.
- **Recommended Solution:** Replace technical phrases with warm, clear human language (e.g., `"Protected privately on this device"`, `"Background push reminders require cloud setup"`, `"Deleting removes all your saved Bloom data"`), keeping developer details in `docs/` rather than planner UI.
- **Dependencies:** None.
- **Verification Procedure:** Copy review across `/settings`, `/auth/*`, and `/` in both Demo and Supabase modes.

### Issue UX-2: Overly Long Settings Page (`ProfileSettingsPage` Stacks 5 Large Cards)
- **Severity:** Medium
- **Description:** `/settings` renders 5 full bordered sections stacked vertically (~1,200 lines of JSX across Profile, Personalization, Reminders, Security, Workspace & Account), increasing scroll fatigue especially on mobile.
- **Affected Files & Lines:** `src/pages/ProfileSettingsPage.tsx:104-422`, `src/components/reminders/ReminderSettingsSection.tsx:95-386`, `src/components/security/SecuritySettingsSection.tsx:86-388`
- **Root Cause:** All preference categories were appended sequentially into one view.
- **Recommended Solution:** Group `/settings` into clean lightweight expandable accordions or horizontal sub-tabs (`Profile & Style`, `Reminders`, `Privacy & Account`) to match the calm spacious aesthetic of the Dashboard.
- **Dependencies:** None.
- **Verification Procedure:** Inspect `/settings` on `320px` and `1280px` viewports and verify single-screen scannability.

### Issue UX-3: Accessibility Gaps (Focus Trap, ARIA IDs, Screen-Reader Companion Labels, Hardcoded Chart Colors)
- **Severity:** Medium
- **Description:**
  1. `Modal.tsx` sets `aria-modal="true"` without trapping `Tab` focus inside the modal or restoring focus to the opener on close; `id="modal-title"` is static (`Modal.tsx:62-66`).
  2. `MisoCompanion.tsx:128` passes raw internal state strings (`ear-wiggle`, `flower-celebration`, `encouraging`) into `aria-label`.
  3. `AnalyticsPage.tsx:218, 226, 245` hardcodes light-mode hex colors (`#8E7E73`, `#6E8266`, `#FFFDF9`) inside Recharts props instead of responsive theme tokens, reducing contrast in Dark Mode (`data-dark="true"`).
  4. `AppLayout.tsx:151` hardcodes `title="Demo Workspace"` on the collapsed sidebar status dot even when authenticated with Supabase.
- **Affected Files & Lines:** `src/components/ui/Modal.tsx:18-92`, `src/components/companion/MisoCompanion.tsx:124-135`, `src/pages/AnalyticsPage.tsx:207-250`, `src/layouts/AppLayout.tsx:151`
- **Recommended Solution:** Add `useId()` + focus restore/trap to `Modal`, map `CompanionState` to friendly `aria-label` descriptions, bind chart colors via CSS variables (`var(--text-muted)`, `var(--sage-deep)`, `var(--bg-card)`), and update the collapsed sidebar tooltip dynamically.
- **Dependencies:** None.
- **Verification Procedure:** Keyboard-only Tab/Shift+Tab/Esc walkthrough across modals; contrast check on `/analytics` in Dark Mode.

### Issue UX-4: Minor Inconsistencies in Navigation & Landing Preview
- **Severity:** Low
- **Description:**
  - `LandingPage.tsx:299-413` showcases the pre-redesign boxy preview (`CircularProgress` + `shadow-[var(--shadow-editorial)]`) rather than Miso and compact expandable `HabitRow`s.
  - `CalendarPage.tsx:177-190` keeps `selectedDateKey` on the previous month when clicking `<` / `>` month arrows until a user clicks a cell.
- **Affected Files & Lines:** `src/pages/LandingPage.tsx:299-413`, `src/pages/CalendarPage.tsx:177-190`
- **Recommended Solution:** Keep Landing Page visual hierarchy aligned with the minimal companion UI when polished, and optionally highlight/preserve month context cleanly on month navigation.
- **Dependencies:** None.
- **Verification Procedure:** Manual UX walk-through from Landing → Onboarding → Dashboard → Calendar.

---

## 7. Code Quality & Architecture Audit

### Issue CODE-1: Unused Orphaned Components Remaining from Phase 1 Pre-Redesign
- **Severity:** High (Maintainability & Bundle Cleanliness)
- **Description:** Static scan confirmed 3 component files have zero imports anywhere in `src/`.
- **Affected Files & Lines:**
  - `src/components/habits/HabitCard.tsx` (175 lines — replaced by `HabitRow.tsx`)
  - `src/components/dashboard/QuickReflectionCard.tsx` (68 lines — removed from minimal dashboard)
  - `src/components/dashboard/WeeklyChart.tsx` (104 lines — removed from minimal dashboard)
- **Root Cause:** Minimal redesign created `HabitRow.tsx` and moved analytics/journaling off the Dashboard without pruning superseded files.
- **Recommended Solution:** Delete the 3 unused files (note: `CircularProgress.tsx` is still used by `LandingPage.tsx:15` — keep it or extract a small landing-only ring if landing is updated).
- **Dependencies:** None.
- **Verification Procedure:** Re-run `npm run typecheck && npm run build` and verify zero broken imports.

### Issue CODE-2: Monolithic `AppContext.tsx` (1,227 Lines) Causes Unnecessary Re-Renders
- **Severity:** Medium
- **Description:** `AppContext.tsx` merges domain data persistence, toast notifications, sidebar collapse state, Miso burst animations, 15-second reminder timers, and security lock state into one context with a 61-item dependency array.
- **Affected Files & Lines:** `src/contexts/AppContext.tsx:146-1220`
- **Root Cause:** Rapid iterative growth across Phase 1, Redesign, and Phase 2 inside a single provider.
- **Recommended Solution:** Split into focused contexts:
  1. `ToastContext` (toast queue + dismiss timers)
  2. `SecurityContext` (PIN hashing, auto-lock, background lock, WebAuthn)
  3. `ReminderContext` (15s timer, snoozes, active reminder overlay)
  4. `WorkspaceContext` (Supabase / Demo habits, completions, journal, focus sessions, profile/preferences)
- **Dependencies:** All `useApp()` consumers.
- **Verification Procedure:** React Profiler check verifying toast popups and companion bursts do not re-render `CalendarPage` or `AnalyticsPage` charts.

### Issue CODE-3: Duplicated UI Snippets & Unmemoized Render Calculations
- **Severity:** Medium
- **Description:**
  - Google "G" SVG markup is duplicated identically in `src/pages/auth/LoginPage.tsx:107-127` and `src/pages/auth/SignupPage.tsx:89-109`.
  - `HabitFormModal.tsx:167-187` duplicates reminder object assembly in both `if (reminderEnabled)` and `else`.
  - `CalendarPage.tsx:206-214` recalculates `getDaySummary` 42 times inside JSX on every `selectedDateKey` selection instead of memoizing per `[habits, completions, currentMonth]`.
  - `DashboardPage.tsx:194-200` runs `calculateHabitStreaks` inside `.map(...)` on every render.
  - `WeeklyStrip.tsx:55-68` recalculates 7 `getDaySummary` calls inside `.map(...)` without `useMemo`.
- **Affected Files & Lines:** Cited above.
- **Root Cause:** Inline computations added directly inside JSX loops.
- **Recommended Solution:** Extract `<GoogleIcon />`, simplify `reminder` draft building, and wrap day/streak maps in `useMemo`.
- **Dependencies:** None.
- **Verification Procedure:** `npm run typecheck` + `node scripts/verify-phase2.mjs`.

### Issue CODE-4: Large Main Entry Bundle Chunk (`index.js` ~756 kB)
- **Severity:** Low
- **Description:** `vite build` warns about `index-*.js` (`756.65 kB` minified / `227.31 kB` gzip) because `framer-motion`, `@supabase/supabase-js`, and `react-router-dom` load eagerly on the main entry chunk, and `AnalyticsPage` (`423.33 kB`) bundles Recharts.
- **Affected Files & Lines:** `vite.config.ts`, `src/App.tsx:1-60`
- **Root Cause:** No `build.rolldownOptions.output` vendor chunk splitting configured in `vite.config.ts`.
- **Recommended Solution:** Configure `codeSplitting` / vendor chunking in `vite.config.ts` (`vendor-react`, `vendor-motion`, `vendor-supabase`, `vendor-charts`) to improve browser cacheability across deploys.
- **Dependencies:** `vite.config.ts`.
- **Verification Procedure:** Run `npm run build` and inspect chunk sizes.

---

## 8. Feature Classification Matrix

| Feature | Classification | Evidence & Caveats |
| :--- | :--- | :--- |
| **Email & Password Signup / Login** | **Implemented but unverified** | Real Supabase `signUp` / `signInWithPassword` wired in `AuthContext.tsx:136-211`; verified via TypeScript & local tests, awaiting live Supabase runtime E2E test. |
| **Email Verification Flow** | **Partially working** | PKCE `?code=` exchange + resend exist (`VerifyEmailPage.tsx`), but `pendingVerificationEmail` disappears on refresh and `#access_token` / `token_hash` URL variants are not handled (AUTH-2). |
| **Google OAuth** | **Implemented but unverified** | `signInWithOAuth` wired (`AuthContext.tsx:214-233`); requires live Google Cloud OAuth & Supabase redirect verification. |
| **Forgot & Reset Password** | **Implemented but unverified** | `resetPasswordForEmail` & `updateUser` wired (`AuthContext.tsx:235-272`); awaits live recovery email E2E test. |
| **Session Restoration & Protected Routes** | **Working and verified** *(local logic)* / **Unverified** *(live network)* | Race condition fixed via `authStatus` + `profileStatus` + `loadedUserId` (`ProtectedRoute.tsx`, `routing.ts`); 9 unit cases pass locally (`verify-phase2.mjs`); live browser reload test pending. |
| **Logout & Account Switching Isolation** | **Implemented but unverified** | Synchronous workspace reset on `user?.id` change (`AppContext.tsx:266-318`); live 2-account test pending. |
| **PostgreSQL Schema & RLS Policies** | **Implemented but unverified** | Complete SQL migration with 7 tables, `uq_habit_completion_per_day`, and cross-table RLS (`202612220001_phase2_bloom_schema.sql`); live multi-user RLS test pending. |
| **Habit CRUD, Archiving, & Expandable Rows** | **Partially working** | Full UI & Supabase mutations exist, but `DashboardPage`/`HabitsPage` fail to await/catch `createHabit` rejections and use stale closure rollbacks (FUNC-2). |
| **Daily Completions & Undo** | **Partially working** | Optimistic toggle + DB `upsert` works structurally; stale closure rollback & premature `"Checked off"` toast on network error need fixing (FUNC-2). |
| **Streak & Analytics Calculations** | **Working and verified** *(logic)* | `analyticsService.ts` accurately enforces `startDate`, `archivedAt`, scheduled weekdays, and excludes future dates (tested in `verify-phase2.mjs`). |
| **Calendar Heatmap & Day Detail** | **Partially working** | Heatmap & toggling work structurally, but leaks locked Journal reflections when separate Journal Lock is active (SEC-2). |
| **Journal, Mood Tracking & Search** | **Working and verified** *(logic)* / **Unverified** *(live DB)* | Filtering, mood tagging, gratitude list, edit & delete implemented (`JournalPage.tsx`, `journalService.ts`); DB sync awaits live E2E. |
| **Profile, Companion Name, Theme & Dark Mode** | **Broken** *(in batched Supabase saves)* | `updateProfile` relies on `setProfile` updater side-effect (`AppContext.tsx:498-514`), risking silent failure to save to Supabase (FUNC-1). |
| **Animated Bunny Companion (Miso)** | **Implemented but unverified** | All 11 SVG states + reduced-motion support implemented (`MisoCompanion.tsx`, `useCompanionState.ts`); runtime browser frame check pending. |
| **In-App Reminders, Quiet Hours & Web Audio** | **Partially working** | In-app 15s polling, Gentle/Strict alerts, 5/10/15m snoozes, quiet hours (`verify-phase2.mjs`), and Web Audio chimes work while tab is open; legacy `NotificationPreferences` fields unused (FUNC-5); snoozes lost on refresh. |
| **Background / Closed-App Web Push** | **UI only** | `pushService.ts` checks `PushManager` and `VITE_VAPID_PUBLIC_KEY`, but no `push_subscriptions` table or Edge Function exists to store subscriptions or send pushes (FUNC-5). |
| **Focus Timer & Sessions** | **Partially working** | Timestamp-accurate timer, breaks, custom duration, audio, fullscreen, and DB `insertFocusSessionRow` implemented; `"X sessions today"` counter ignores loaded DB history on refresh (FUNC-3). |
| **Application 6-Digit PIN & Journal Lock** | **Broken** *(across refresh)* | Salted PBKDF2 hashing verified locally, **but** hashes/locks live strictly in volatile React memory and wipe on browser refresh (SEC-1, SEC-2). |
| **Biometric Unlock (WebAuthn)** | **Partially working** | Client-side `navigator.credentials` check & prompt wired (`securityService.ts`), but credential ID wipes on refresh and no cryptographic signature verification occurs (SEC-3). |
| **Logout From All Devices** | **Implemented but unverified** | Calls `supabase.auth.signOut({ scope: 'global' })` (`AuthContext.tsx:131-155`); live revocation test pending. |
| **Account Deletion** | **Partially working** | Deletes RLS-owned workspace tables, **does not delete `auth.users`** (needs Edge Function), and signs out even if table deletion fails (SEC-4). |
| **PWA Installation & Offline Behavior** | **Partially working** | Static assets precached & Supabase excluded (`NetworkOnly`), but offline refresh in Supabase mode shows `"Could not load your profile"` error screen instead of offline screen, and Google Fonts aren't cached (FUNC-7). |

---

## 9. Prioritized Repair Roadmap

### P0 — Critical Functional & Security Fixes (Do Next)
1. **Fix `updateProfile` React 19 Updater Bug (`FUNC-1`):** Compute next profile outside `setProfile` in `AppContext.tsx:498-514` so theme, dark mode, companion rename, dashboard visibility, and reminder settings always persist to Supabase.
2. **Persist Security Lock State & Prevent Calendar Journal Leak (`SEC-1`, `SEC-2`, `SEC-3`):** Persist PBKDF2 PIN hashes, lock timers, and WebAuthn credential ID cleanly per `user.id` across refreshes; start locked when PIN exists; redact Journal reflections in `CalendarPage.tsx:318-334` while locked; run inactivity/background timers for standalone Journal locks.
3. **Fix Async Error Handling & Stale Rollbacks (`FUNC-2`):** Await `onSave` inside `HabitFormModal`, remove premature completion toast on failure, and replace stale array closure rollbacks in `AppContext.tsx` with functional updates.
4. **Prevent False Account-Deletion Logout (`SEC-4`):** Return success boolean from `clearWorkspaceToEmpty()` before calling `exitSession()` in `ProfileSettingsPage.tsx:400-405` (and plan Edge Function `delete-account` for `auth.users` removal).

### P1 — High-Value Stability & Auth Completeness
5. **Harden Email Verification & Signup Flow (`AUTH-1`, `AUTH-2`, `AUTH-3`):** Remove competing `/onboarding` vs `/dashboard` redirect in `SignupPage.tsx`, support hash/token_hash verification links and persistent resend email on `VerifyEmailPage.tsx`, and surface unexpected `SIGNED_OUT` expiration notices.
6. **Persist Focus Session Today Count (`FUNC-3`):** Derive today's completed focus count from `AppContext.focusSessions` instead of local `useState(0)` in `FocusPage.tsx`.
7. **Sync `ProfileSettingsPage` Local Form State (`FUNC-4`):** Add `useEffect` sync with `profile` in `ProfileSettingsPage.tsx`.
8. **Improve Offline Authenticated UX (`FUNC-7`):** Detect `!navigator.onLine` in `ProtectedRoute`'s error state to show a calm offline status instead of a generic profile load error, and configure offline Google Font caching.

### P2 — Code Quality, Accessibility & UX Polish
9. **Remove Unused Components (`CODE-1`):** Delete `HabitCard.tsx`, `QuickReflectionCard.tsx`, and `WeeklyChart.tsx`.
10. **De-Jargonize User Copy & Simplify Settings (`UX-1`, `UX-2`):** Replace technical terms (`PBKDF2`, `RLS`, `VAPID`, `Phase 1/2`) with calm user-friendly copy and organize `/settings` into tabbed or collapsible sections.
11. **Accessibility & Chart Dark-Mode Contrast (`UX-3`):** Add focus trap/restoration and `useId()` to `Modal.tsx`, friendly `aria-label` descriptions on `MisoCompanion.tsx`, dynamic sidebar tooltip in `AppLayout.tsx`, and CSS variable colors in `AnalyticsPage.tsx` charts.
12. **Refactor `AppContext.tsx` & Optimize Render/Bundles (`CODE-2`, `CODE-3`, `CODE-4`):** Split `AppContext` into `WorkspaceContext`, `SecurityContext`, `ReminderContext`, and `ToastContext`; memoize `CalendarPage` & `WeeklyStrip` day summaries; deduplicate Google icon; add `rolldownOptions` vendor chunking.

### P3 — Future Backend Milestones (Phase 3 / Infrastructure)
13. **Server-Side Account Deletion Edge Function (`SEC-4`):** Supabase Edge Function using `service_role` to delete `auth.users` cleanly.
14. **Reliable Background Push Alarms (`FUNC-5`):** Add `push_subscriptions` table + VAPID keys + scheduled Supabase Edge Function to deliver reminders when Bloom is closed.
15. **Live Browser E2E Suite (Playwright + Live Supabase):** Automated cross-account RLS, refresh persistence, `320px`/`1280px` layout, and offline PWA tests.
