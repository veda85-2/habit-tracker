import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'vite';

const rootDir = process.cwd();

async function run() {
  console.log('1. Verifying SQL migration, RLS policies, and security hygiene...');

  const migrationPath = path.join(
    rootDir,
    'supabase',
    'migrations',
    '202612220001_phase2_bloom_schema.sql'
  );
  const sql = fs.readFileSync(migrationPath, 'utf8');

  const requiredTables = [
    'profiles',
    'user_preferences',
    'habits',
    'habit_completions',
    'journal_entries',
    'reminders',
    'focus_sessions',
  ];

  for (const table of requiredTables) {
    assert.ok(
      sql.includes(`create table if not exists public.${table}`),
      `Missing table definition: ${table}`
    );
    assert.ok(
      sql.includes(`alter table public.${table} enable row level security`),
      `Missing RLS enablement for: ${table}`
    );
    assert.ok(
      sql.includes(`revoke all on public.${table} from anon`),
      `Missing anon revoke for: ${table}`
    );
  }

  assert.ok(
    sql.includes('constraint uq_habit_completion_per_day unique (habit_id, completion_date)'),
    'Missing duplicate completion unique constraint on (habit_id, completion_date)'
  );
  assert.ok(
    sql.includes('where h.id = habit_id and h.user_id = auth.uid()'),
    'Missing cross-table ownership verification on habit_completions / reminders'
  );
  assert.ok(
    sql.includes('create trigger on_auth_user_created'),
    'Missing new user bootstrap trigger'
  );

  // Check .gitignore & .env.example
  const gitignore = fs.readFileSync(path.join(rootDir, '.gitignore'), 'utf8');
  assert.ok(gitignore.includes('.env.local'), '.env.local must be excluded in .gitignore');

  const envExample = fs.readFileSync(path.join(rootDir, '.env.example'), 'utf8');
  assert.ok(envExample.includes('VITE_SUPABASE_URL='), 'Missing VITE_SUPABASE_URL in .env.example');
  assert.ok(
    envExample.includes('VITE_SUPABASE_PUBLISHABLE_KEY='),
    'Missing VITE_SUPABASE_PUBLISHABLE_KEY in .env.example'
  );

  // Ensure no service_role or sensitive keys exist in src/
  const srcFiles = [];
  function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx|js|jsx)$/.test(entry.name)) srcFiles.push(full);
    }
  }
  walk(path.join(rootDir, 'src'));
  for (const file of srcFiles) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(
      !content.includes('service_role'),
      `Forbidden service_role reference in frontend file: ${file}`
    );
  }

  // Check Service Worker excludes API/auth caching if dist/sw.js exists
  const swPath = path.join(rootDir, 'dist', 'sw.js');
  if (fs.existsSync(swPath)) {
    const swContent = fs.readFileSync(swPath, 'utf8');
    assert.ok(
      swContent.includes('NetworkOnly') && swContent.includes('supabase.co'),
      'dist/sw.js must route Supabase/auth requests via NetworkOnly'
    );
  }

  console.log('2. Verifying TypeScript application services and auth helpers...');
  const server = await createServer({
    cacheDir: 'node_modules/.vite-phase2-test',
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  try {
    const { isSupabaseConfigured } = await server.ssrLoadModule('/src/lib/supabase.ts');
    assert.equal(
      typeof isSupabaseConfigured,
      'boolean',
      'Expected isSupabaseConfigured to be a boolean'
    );

    const { createEmptyUserProfile } = await server.ssrLoadModule(
      '/src/services/workspaceDefaults.ts'
    );
    const emptyProfile = createEmptyUserProfile('alex@example.com', 'Alex', false);
    assert.equal(emptyProfile.onboardingCompleted, false);
    assert.deepEqual(emptyProfile.personalGoals, []);
    assert.equal(emptyProfile.companionName, 'Mira');
    assert.equal(emptyProfile.theme, 'violet');
    assert.equal(emptyProfile.wallpaper.activeWallpaperId, 'sunset-dreams');

    // Verify redesign migration + Journey/Room SQL extension
    const redesignMigration = fs.readFileSync(
      path.join(rootDir, 'supabase', 'migrations', '202612230001_bloom_anime_redesign.sql'),
      'utf8'
    );
    assert.ok(
      redesignMigration.includes('create table if not exists public.calendar_events'),
      'Missing calendar_events table in anime redesign migration'
    );
    assert.ok(
      redesignMigration.includes('alter table public.calendar_events enable row level security'),
      'Missing RLS enablement for calendar_events'
    );

    const extMigration = fs.readFileSync(
      path.join(rootDir, 'supabase', 'migrations', '202612230002_bloom_journey_room_extension.sql'),
      'utf8'
    );
    for (const table of [
      'goals',
      'goal_milestones',
      'companion_profiles',
      'xp_events',
      'user_achievements',
      'game_scores',
    ]) {
      assert.ok(
        extMigration.includes(`create table if not exists public.${table}`),
        `Missing extension table: ${table}`
      );
      assert.ok(
        extMigration.includes(`alter table public.${table} enable row level security`),
        `Missing RLS enablement on extension table: ${table}`
      );
    }
    assert.ok(extMigration.includes('create or replace function public.award_bloom_xp'));
    assert.ok(extMigration.includes('create or replace function public.revoke_bloom_xp'));
    assert.ok(extMigration.includes('constraint uq_xp_event_source unique (user_id, source_type, source_key)'));

    // Verify XP anti-farming, undo revocation & goal required daily pace calculations
    const {
      applyXpLedgerEvent,
      revokeXpLedgerEvent,
      recomputeXpTotalsFromLedger,
      calculateGoalProgressStats,
    } = await server.ssrLoadModule('/src/services/progressionEngine.ts');

    let ledger = [];
    const first = applyXpLedgerEvent(ledger, 'habit_completion', 'hab1:2026-12-23', 'Discipline');
    assert.equal(first.awardedNow, true);
    assert.equal(first.xpDelta, 10);
    ledger = first.nextEvents;

    // Duplicate click on same key must NOT grant XP twice
    const dup = applyXpLedgerEvent(ledger, 'habit_completion', 'hab1:2026-12-23', 'Discipline');
    assert.equal(dup.awardedNow, false);
    assert.equal(recomputeXpTotalsFromLedger(dup.nextEvents).totalXp, 10);

    // Undo revokes exact XP consistently
    const undone = revokeXpLedgerEvent(dup.nextEvents, 'habit_completion', 'hab1:2026-12-23');
    assert.equal(undone.revokedNow, true);
    assert.equal(recomputeXpTotalsFromLedger(undone.nextEvents).totalXp, 0);

    // Re-toggling restores original 10 XP (still cannot exceed 10)
    const retoggled = applyXpLedgerEvent(undone.nextEvents, 'habit_completion', 'hab1:2026-12-23', 'Discipline');
    assert.equal(retoggled.awardedNow, true);
    assert.equal(recomputeXpTotalsFromLedger(retoggled.nextEvents).totalXp, 10);

    const goalStats = calculateGoalProgressStats(
      {
        id: 'g1',
        title: 'Test Goal',
        horizon: 'short-term',
        category: 'Academics',
        skillDomain: 'Academics',
        priority: 'high',
        status: 'active',
        deadline: '2026-12-26',
        targetValue: 20,
        currentValue: 10,
        unit: 'chapters',
        linkedHabitIds: [],
        milestones: [],
        progressHistory: [],
        createdAt: '2026-12-20T00:00:00Z',
        updatedAt: '2026-12-22T00:00:00Z',
      },
      new Date('2026-12-22T09:00:00')
    );
    assert.equal(goalStats.percent, 50);
    assert.equal(goalStats.daysLeft, 4);
    assert.equal(goalStats.requiredDailyEffort, 2);

    // Verify achievement unlocks only from real activity records
    const { evaluateAchievementProgress } = await server.ssrLoadModule(
      '/src/services/achievementsCatalog.ts'
    );
    const fitnessHabits = [
      {
        id: 'fit-1',
        title: 'Walk',
        category: 'Health and Fitness',
        icon: 'HeartPulse',
        color: 'coral',
        frequency: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        timeOfDay: 'Morning',
        startDate: '2026-12-01',
        archived: false,
        createdAt: '2026-12-01T00:00:00Z',
      },
    ];
    const fitnessCompletions = ['15', '16', '17', '18', '19', '20', '21'].map((d) => ({
      id: `c-${d}`,
      habitId: 'fit-1',
      date: `2026-12-${d}`,
      completedAt: '2026-12-21T10:00:00Z',
    }));
    const achEval = evaluateAchievementProgress(
      {
        habits: fitnessHabits,
        completions: fitnessCompletions,
        focusSessions: [],
        journalEntries: [],
        goals: [],
      },
      1,
      [],
      ['item-desk']
    );
    assert.ok(achEval.nextUnlockedItems.includes('item-yoga-mat'));

    const { WALLPAPER_CATALOG, resolveEffectiveWallpaperId } = await server.ssrLoadModule(
      '/src/services/wallpaperCatalog.ts'
    );
    assert.equal(WALLPAPER_CATALOG.length, 4);
    assert.equal(
      resolveEffectiveWallpaperId(emptyProfile.wallpaper, 'focus'),
      'sunset-dreams'
    );

    const { isAuthError, SupabaseAuthExpiredError } = await server.ssrLoadModule(
      '/src/services/supabaseRepository.ts'
    );
    assert.equal(isAuthError({ code: 'PGRST301', message: 'JWT expired' }), true);
    assert.equal(isAuthError({ code: '401', message: 'Not authenticated' }), true);
    assert.equal(isAuthError({ code: '23505', message: 'duplicate key' }), false);
    const expiredErr = new SupabaseAuthExpiredError();
    assert.equal(expiredErr.name, 'SupabaseAuthExpiredError');

    const { hashPin, verifyPin } = await server.ssrLoadModule(
      '/src/services/securityService.ts'
    );
    const pinHash = await hashPin('654321');
    assert.equal(await verifyPin('654321', pinHash), true);
    assert.equal(await verifyPin('111111', pinHash), false);

    const { createDemoSeedData } = await server.ssrLoadModule('/src/services/demoSeed.ts');
    const { calculateOverallStreaks, getDaySummary } = await server.ssrLoadModule(
      '/src/services/analyticsService.ts'
    );
    const { addDays, toDateKey } = await server.ssrLoadModule('/src/utils/date.ts');

    const ref = new Date('2026-12-22T10:00:00');
    const seed = createDemoSeedData(ref);
    const tomorrow = toDateKey(addDays(ref, 1));
    assert.equal(getDaySummary(seed.habits, seed.completions, tomorrow, ref).isFuture, true);
    assert.equal(calculateOverallStreaks(seed.habits, seed.completions, ref).currentStreak, 12);

    // Verify protected route & onboarding state machine across every startup/refresh case
    const { resolveProtectedRouteDecision } = await server.ssrLoadModule('/src/utils/routing.ts');

    // 1. Auth loading -> always loading screen (no premature redirect)
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'loading',
        profileStatus: 'idle',
        loadedUserId: null,
        currentUserId: null,
        onboardingCompleted: false,
        routeKind: 'app',
      }),
      'loading'
    );

    // 2. Authenticated, profile still loading (default onboardingCompleted=false) -> loading screen!
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'loading',
        loadedUserId: null,
        currentUserId: 'user-1',
        onboardingCompleted: false,
        routeKind: 'app',
      }),
      'loading'
    );

    // 3. Authenticated, profile idle or stale loadedUserId from another account -> loading screen!
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'ready',
        loadedUserId: 'user-old',
        currentUserId: 'user-new',
        onboardingCompleted: false,
        routeKind: 'app',
      }),
      'loading'
    );

    // 4. Logged-out user -> redirect to login
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'unauthenticated',
        profileStatus: 'idle',
        loadedUserId: null,
        currentUserId: null,
        onboardingCompleted: false,
        routeKind: 'app',
      }),
      'redirect-login'
    );

    // 5. Database failure -> distinct profile-error screen (never redirects to onboarding!)
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'error',
        loadedUserId: null,
        currentUserId: 'user-1',
        onboardingCompleted: false,
        routeKind: 'app',
      }),
      'profile-error'
    );

    // 6. New user (onboarding_completed=false) on dashboard -> redirect to onboarding
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'ready',
        loadedUserId: 'user-1',
        currentUserId: 'user-1',
        onboardingCompleted: false,
        routeKind: 'app',
      }),
      'redirect-onboarding'
    );

    // 7. Returning user (onboarding_completed=true) on dashboard -> allow dashboard!
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'ready',
        loadedUserId: 'user-1',
        currentUserId: 'user-1',
        onboardingCompleted: true,
        routeKind: 'app',
      }),
      'allow'
    );

    // 8. Returning user refreshing directly on /onboarding -> redirect to dashboard!
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'ready',
        loadedUserId: 'user-1',
        currentUserId: 'user-1',
        onboardingCompleted: true,
        routeKind: 'onboarding',
      }),
      'redirect-dashboard'
    );

    // 9. New user refreshing on /onboarding -> allow onboarding
    assert.equal(
      resolveProtectedRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        profileStatus: 'ready',
        loadedUserId: 'user-1',
        currentUserId: 'user-1',
        onboardingCompleted: false,
        routeKind: 'onboarding',
      }),
      'allow'
    );

    // 10. Scheduling separation, chronological ordering & duplicate detection
    const {
      compareHabitsChronologically,
      findDuplicateActiveHabit,
      getHabitReminderTimeLabel,
      getHabitScheduleLabel,
    } = await server.ssrLoadModule('/src/utils/scheduling.ts');

    const networkHabit = {
      id: 'h-net',
      title: 'Network Analysis',
      category: 'Academics',
      icon: 'Brain',
      color: 'violet',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Evening',
      startDate: '2026-12-01',
      archived: false,
      createdAt: '2026-12-01T00:00:00.000Z',
      reminder: { enabled: true, time: '08:30', weekdays: [0, 1, 2, 3, 4, 5, 6] },
    };
    assert.equal(getHabitScheduleLabel(networkHabit), 'Evening');
    assert.equal(getHabitReminderTimeLabel(networkHabit), '8:30 AM');

    const morningHabit = {
      ...networkHabit,
      id: 'h-morn',
      title: 'Morning Walk',
      timeOfDay: 'Morning',
      scheduledTime: '07:15',
      reminder: undefined,
    };
    const sorted = [networkHabit, morningHabit].sort(compareHabitsChronologically);
    assert.equal(sorted[0].id, 'h-morn');
    assert.equal(sorted[1].id, 'h-net');

    assert.ok(
      findDuplicateActiveHabit([networkHabit], '  network   analysis '),
      'Expected whitespace/case-normalized duplicate match'
    );

    // 11. My Room asset manifest & local-time lighting phases
    const {
      MIRA_POSE_SPECS,
      ROOM_HOTSPOTS,
      resolveMiraPoseFromCompanionState,
    } = await server.ssrLoadModule('/src/services/roomAssetManifest.ts');
    assert.ok(MIRA_POSE_SPECS['sitting-desk'].imageUrl.endsWith('sitting-desk.png'));
    assert.ok(MIRA_POSE_SPECS.reading.imageUrl.endsWith('reading.png'));
    assert.ok(MIRA_POSE_SPECS.standing.imageUrl.endsWith('standing.png'));
    assert.ok(MIRA_POSE_SPECS.celebrating.imageUrl.endsWith('celebrating.png'));
    assert.equal(resolveMiraPoseFromCompanionState('coding'), 'typing');
    assert.equal(resolveMiraPoseFromCompanionState('resting'), 'relaxing');
    assert.equal(ROOM_HOTSPOTS.length, 7);

    const { resolveRoomTimePhase, getRoomAtmosphereProfile } = await server.ssrLoadModule(
      '/src/services/roomLighting.ts'
    );
    assert.equal(resolveRoomTimePhase('auto', new Date(2026, 11, 23, 9, 0)), 'morning');
    assert.equal(resolveRoomTimePhase('auto', new Date(2026, 11, 23, 14, 0)), 'afternoon');
    assert.equal(resolveRoomTimePhase('auto', new Date(2026, 11, 23, 18, 0)), 'evening');
    assert.equal(resolveRoomTimePhase('auto', new Date(2026, 11, 23, 22, 0)), 'night');
    assert.equal(resolveRoomTimePhase('day', new Date(2026, 11, 23, 22, 0)), 'afternoon');
    assert.equal(getRoomAtmosphereProfile('night', true).lampGlowOpacity > 0.9, true);

    // 12. Migration 0003 SQL schema, RLS, Coins, Wardrobe, Pet & Shop Verification
    const shopMigration = fs.readFileSync(
      path.join(rootDir, 'supabase', 'migrations', '202612230003_bloom_wardrobe_pets_coins_shop.sql'),
      'utf8'
    );
    for (const tbl of ['user_wallets', 'coin_transactions', 'shop_catalog', 'user_inventory']) {
      assert.ok(
        shopMigration.includes(`create table if not exists public.${tbl}`),
        `Missing shop/coin table: ${tbl}`
      );
      assert.ok(
        shopMigration.includes(`alter table public.${tbl} enable row level security`),
        `Missing RLS enablement for: ${tbl}`
      );
    }
    assert.ok(shopMigration.includes('revoke insert, update, delete on public.user_wallets from authenticated'));
    assert.ok(shopMigration.includes('create unique index if not exists uq_coin_reward_source'));
    assert.ok(shopMigration.includes('constraint uq_user_inventory_item unique (user_id, item_id)'));
    assert.ok(shopMigration.includes('for update;'), 'Expected row locking in coin/purchase RPCs');
    assert.ok(shopMigration.includes('create or replace function public.award_bloom_coins'));
    assert.ok(shopMigration.includes('create or replace function public.revoke_bloom_coins'));
    assert.ok(shopMigration.includes('create or replace function public.purchase_bloom_shop_item'));

    const {
      COIN_AWARD_TABLE,
      createEmptyWallet,
      applyCoinLedgerReward,
      revokeCoinLedgerReward,
      purchaseShopItemLocal,
    } = await server.ssrLoadModule('/src/services/progressionEngine.ts');

    assert.equal(COIN_AWARD_TABLE.habit_completion, 5);
    assert.equal(COIN_AWARD_TABLE.focus_session, 15);
    assert.equal(COIN_AWARD_TABLE.journal_entry, 10);
    assert.equal(COIN_AWARD_TABLE.milestone_completion, 50);
    assert.equal(COIN_AWARD_TABLE.goal_completion, 150);

    let testWallet = createEmptyWallet();
    let testTxs = [];
    const c1 = applyCoinLedgerReward(testWallet, testTxs, 'habit_completion', 'hab1:2026-12-23', 'Habit');
    assert.equal(c1.awardedNow, true);
    assert.equal(c1.coinDelta, 5);
    testWallet = c1.nextWallet;
    testTxs = c1.nextTransactions;

    // Duplicate click must yield 0 extra coins
    const cDup = applyCoinLedgerReward(testWallet, testTxs, 'habit_completion', 'hab1:2026-12-23', 'Habit');
    assert.equal(cDup.awardedNow, false);
    assert.equal(cDup.nextWallet.coinBalance, 5);

    // Earn 10 more from journal -> balance 15, buy Indoor Plant (15) -> balance 0
    const cJour = applyCoinLedgerReward(cDup.nextWallet, cDup.nextTransactions, 'journal_entry', '2026-12-23', 'Journal');
    assert.equal(cJour.nextWallet.coinBalance, 15);

    const {
      DEFAULT_SHOP_CATALOG,
      PET_SPECIES_CATALOG,
      WARDROBE_OUTFITS,
      WARDROBE_HAIRSTYLES,
      WARDROBE_ACCESSORIES,
      clampRoomItemPlacement,
      normalizeOutfitId,
      resolveNaturalPetBehavior,
    } = await server.ssrLoadModule('/src/services/shopCatalog.ts');

    const indoorPlant = DEFAULT_SHOP_CATALOG.find((i) => i.id === 'decor-indoor-plant');
    assert.equal(indoorPlant.priceCoins, 15);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'lighting-moon-lamp').priceCoins, 40);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'coral-cardigan').priceCoins, 60);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'headphones').priceCoins, 80);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'furniture-bookshelf-upgrade').priceCoins, 100);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'decor-telescope').priceCoins, 150);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'furniture-gaming-chair').priceCoins, 180);
    assert.equal(DEFAULT_SHOP_CATALOG.find((i) => i.id === 'furniture-workbench-upgrade').priceCoins, 250);

    const buyOk = purchaseShopItemLocal(cJour.nextWallet, cJour.nextTransactions, [], indoorPlant);
    assert.equal(buyOk.ok, true);
    assert.equal(buyOk.nextWallet.coinBalance, 0);

    // Duplicate non-consumable purchase must be blocked
    const buyDup = purchaseShopItemLocal(buyOk.nextWallet, buyOk.nextTransactions, buyOk.nextInventory, indoorPlant);
    assert.equal(buyDup.ok, false);
    assert.equal(buyDup.errorCode, 'ALREADY_OWNED');

    // Insufficient balance must be blocked without negative balance
    const telescope = DEFAULT_SHOP_CATALOG.find((i) => i.id === 'decor-telescope');
    const buyShort = purchaseShopItemLocal(buyOk.nextWallet, buyOk.nextTransactions, buyOk.nextInventory, telescope);
    assert.equal(buyShort.ok, false);
    assert.equal(buyShort.errorCode, 'INSUFFICIENT_COINS');

    // Undo journal AFTER spending down to 0 must NOT go negative AND re-saving cannot mint extra coins
    const spentRevoke = revokeCoinLedgerReward(buyOk.nextWallet, buyOk.nextTransactions, 'journal_entry', '2026-12-23');
    assert.equal(spentRevoke.nextWallet.coinBalance, 0);
    const farmAttempt = applyCoinLedgerReward(spentRevoke.nextWallet, spentRevoke.nextTransactions, 'journal_entry', '2026-12-23', 'Journal');
    assert.equal(farmAttempt.coinDelta, 0);
    assert.equal(farmAttempt.nextWallet.coinBalance, 0);

    // Verify Wardrobe, Pet species & Room Decoration bounds
    assert.equal(WARDROBE_OUTFITS.length, 6);
    assert.equal(WARDROBE_HAIRSTYLES.length, 5);
    assert.equal(WARDROBE_ACCESSORIES.length, 5);
    assert.equal(PET_SPECIES_CATALOG.length, 4);
    assert.equal(normalizeOutfitId('lavender-hoodie'), 'purple-oversized-hoodie');
    assert.equal(normalizeOutfitId('starlight-cardigan'), 'coral-cardigan');
    assert.equal(resolveNaturalPetBehavior({ isFocusing: false, isOnBreak: true, hourOfDay: 15 }), 'playing');
    assert.equal(resolveNaturalPetBehavior({ isFocusing: false, isOnBreak: false, hourOfDay: 23 }), 'sleeping');
    const clampedOut = clampRoomItemPlacement('decor-indoor-plant', 999, 2);
    assert.equal(clampedOut.xPct, 90);
    assert.equal(clampedOut.yPct, 42);

    // Verify newly generated transparent sprite files exist on disk
    for (const rel of [
      'public/assets/pets/puppy-sitting.png',
      'public/assets/pets/bunny-sitting.png',
      'public/assets/pets/hamster-sitting.png',
      'public/assets/decor/indoor-plant.png',
      'public/assets/decor/telescope.png',
      'public/assets/decor/gaming-chair.png',
      'public/assets/characters/mira/standing-coral-cardigan.png',
      'public/assets/characters/mira/sitting-coral-cardigan.png',
    ]) {
      assert.ok(fs.existsSync(path.join(rootDir, rel)), `Missing extracted anime PNG asset: ${rel}`);
    }

    console.log('4. Verifying Google OAuth callback, routing, metadata extraction & Security PIN lock rules...');
    const { parseOAuthCallbackParams, formatOAuthErrorMessage } = await server.ssrLoadModule(
      '/src/utils/authCallback.ts'
    );
    const pkceCb = parseOAuthCallbackParams(
      'https://bloom.app/auth/callback?code=abc-123&sb_flow_id=flow_xyz'
    );
    assert.equal(pkceCb.code, 'abc-123');
    assert.equal(pkceCb.hasOAuthPayload, true);
    const implicitCb = parseOAuthCallbackParams(
      'https://bloom.app/auth/callback#access_token=tok&refresh_token=ref'
    );
    assert.equal(implicitCb.accessToken, 'tok');
    assert.equal(implicitCb.refreshToken, 'ref');
    assert.equal(implicitCb.hasOAuthPayload, true);
    const deniedCb = parseOAuthCallbackParams(
      'https://bloom.app/auth/callback?error=access_denied&error_description=User+cancelled'
    );
    assert.equal(deniedCb.error, 'access_denied');
    assert.match(formatOAuthErrorMessage(deniedCb), /cancelled/i);

    const { resolveAuthenticatedDisplayName, resolveAuthenticatedEmail } =
      await server.ssrLoadModule('/src/services/supabaseRepository.ts');
    const googleUser = {
      email: 'rupali@gmail.com',
      user_metadata: { name: 'Rupali Sharma' },
      identities: [{ identity_data: { given_name: 'Rupali', full_name: 'Rupali Sharma' } }],
    };
    assert.equal(resolveAuthenticatedDisplayName(googleUser), 'Rupali Sharma');
    assert.equal(resolveAuthenticatedEmail(googleUser), 'rupali@gmail.com');

    const { resolveProtectedRouteDecision: resolveOAuthRouteDecision } = await server.ssrLoadModule(
      '/src/utils/routing.ts'
    );
    assert.equal(
      resolveOAuthRouteDecision({
        supabaseConfigured: true,
        authStatus: 'loading',
        routeKind: 'app',
        profileStatus: 'idle',
        currentUserId: null,
        loadedUserId: null,
        onboardingCompleted: false,
      }),
      'loading'
    );
    assert.equal(
      resolveOAuthRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        routeKind: 'app',
        profileStatus: 'ready',
        currentUserId: 'u-google-1',
        loadedUserId: 'u-google-1',
        onboardingCompleted: false,
      }),
      'redirect-onboarding'
    );
    assert.equal(
      resolveOAuthRouteDecision({
        supabaseConfigured: true,
        authStatus: 'authenticated',
        routeKind: 'onboarding',
        profileStatus: 'ready',
        currentUserId: 'u-google-1',
        loadedUserId: 'u-google-1',
        onboardingCompleted: true,
      }),
      'redirect-dashboard'
    );

    const {
      getActiveLockCapabilities,
      evaluateBackgroundReturnLock,
      evaluateInactivityLock,
    } = await server.ssrLoadModule('/src/utils/securityLock.ts');

    const disabledPinSettings = {
      appPinHash: null,
      journalPinHash: null,
      autoLockMinutes: 5,
      lockOnBackground: true,
      biometricEnabled: false,
      biometricCredentialId: null,
    };
    const disabledCaps = getActiveLockCapabilities(disabledPinSettings);
    assert.equal(disabledCaps.hasAnyPin, false);
    assert.equal(disabledCaps.needsBackgroundWatcher, false);
    assert.equal(disabledCaps.needsInactivityWatcher, false);
    assert.deepEqual(
      evaluateBackgroundReturnLock({
        security: disabledPinSettings,
        wasHidden: true,
        visibilityState: 'visible',
      }),
      { lockApp: false, lockJournal: false }
    );
    assert.deepEqual(
      evaluateInactivityLock({
        security: disabledPinSettings,
        lastActivityAt: 0,
        now: 999_999,
        isAppLocked: false,
        isJournalUnlocked: true,
      }),
      { lockApp: false, lockJournal: false }
    );

    const enabledPinSettings = {
      ...disabledPinSettings,
      appPinHash: { hashHex: 'h', saltHex: 's' },
    };
    const enabledCaps = getActiveLockCapabilities(enabledPinSettings);
    assert.equal(enabledCaps.hasAnyPin, true);
    assert.equal(enabledCaps.needsBackgroundWatcher, true);
    assert.equal(enabledCaps.needsInactivityWatcher, true);
    assert.deepEqual(
      evaluateBackgroundReturnLock({
        security: enabledPinSettings,
        wasHidden: true,
        visibilityState: 'visible',
      }),
      { lockApp: true, lockJournal: false }
    );

    // Per-user local security preference persistence check
    const memStore = new Map();
    const prevWindow = globalThis.window;
    globalThis.window = {
      localStorage: {
        getItem: (k) => (memStore.has(k) ? memStore.get(k) : null),
        setItem: (k, v) => { memStore.set(k, String(v)); },
        removeItem: (k) => { memStore.delete(k); },
      },
    };
    try {
      const { saveLocalSecurityPreferences, loadLocalSecurityPreferences } =
        await server.ssrLoadModule('/src/services/securityService.ts');
      saveLocalSecurityPreferences('user-a', disabledPinSettings);
      saveLocalSecurityPreferences('user-b', enabledPinSettings);
      assert.equal(loadLocalSecurityPreferences('user-a').appPinHash, null);
      assert.ok(loadLocalSecurityPreferences('user-b').appPinHash);
    } finally {
      globalThis.window = prevWindow;
    }

    console.log('5. Verifying Functional Audit invariants (migrations, completion dedup, midnight rollover, history, overdue/upcoming, calendar timeline)...');
    const auditMigration = fs.readFileSync(
      path.join(rootDir, 'supabase', 'migrations', '202612240001_bloom_audit_integrity_calendar.sql'),
      'utf8'
    );
    assert.ok(auditMigration.includes('create table if not exists public.calendar_events'));
    assert.ok(auditMigration.includes('alter table public.calendar_events enable row level security'));
    assert.ok(auditMigration.includes('uq_habit_completions_user_habit_date'));
    assert.ok(auditMigration.includes("notify pgrst, 'reload schema'"));

    const { dedupeCompletions, toggleCompletionRecord } = await server.ssrLoadModule(
      '/src/services/habitService.ts'
    );
    const deduped = dedupeCompletions([
      { id: '1', habitId: 'h1', date: '2026-12-24', completedAt: '2026-12-24T08:00:00Z' },
      { id: '2', habitId: 'h1', date: '2026-12-24', completedAt: '2026-12-24T08:01:00Z' },
    ]);
    assert.equal(deduped.length, 1);

    const toggledOn = toggleCompletionRecord([], 'h1', '2026-12-24');
    assert.equal(toggledOn.completed, true);
    assert.equal(toggledOn.nextCompletions.length, 1);
    const toggledOff = toggleCompletionRecord(toggledOn.nextCompletions, 'h1', '2026-12-24');
    assert.equal(toggledOff.completed, false);
    assert.equal(toggledOff.nextCompletions.length, 0);

    const { msUntilNextLocalMidnight, isHabitScheduledOnDate: checkScheduledDate } =
      await server.ssrLoadModule('/src/utils/date.ts');
    const lateNight = new Date(2026, 11, 24, 23, 59, 50, 0);
    const waitMs = msUntilNextLocalMidnight(lateNight);
    assert.ok(waitMs >= 10_000 && waitMs <= 10_100, `Unexpected midnight delay: ${waitMs}`);

    const brandNewHabit = {
      id: 'h-new',
      title: 'New Habit',
      category: 'Academics',
      icon: 'BookOpen',
      color: 'violet',
      frequency: 'daily',
      weekdays: [0, 1, 2, 3, 4, 5, 6],
      timeOfDay: 'Morning',
      scheduledTime: '08:00',
      startDate: '2026-12-24',
      archived: false,
      createdAt: '2026-12-24T10:00:00Z',
    };
    assert.equal(checkScheduledDate(brandNewHabit, '2026-12-23', new Date(2026, 11, 24)), false);
    assert.equal(checkScheduledDate(brandNewHabit, '2026-12-24', new Date(2026, 11, 24)), true);

    const archivedTodayHabit = {
      ...brandNewHabit,
      id: 'h-arch',
      startDate: '2026-12-20',
      archived: true,
      archivedAt: '2026-12-24',
    };
    assert.equal(checkScheduledDate(archivedTodayHabit, '2026-12-23', new Date(2026, 11, 24)), true);
    assert.equal(checkScheduledDate(archivedTodayHabit, '2026-12-24', new Date(2026, 11, 24)), false);

    // Distinct habits with identical titles must NOT be merged
    const { getDaySummary: calcDaySummary, getMonthStatistics: calcMonthStats } =
      await server.ssrLoadModule('/src/services/analyticsService.ts');
    const sameNameA = { ...brandNewHabit, id: 'h-dup-1', title: 'Hydrate', timeOfDay: 'Morning', scheduledTime: '08:00' };
    const sameNameB = { ...brandNewHabit, id: 'h-dup-2', title: 'Hydrate', timeOfDay: 'Evening', scheduledTime: '20:00' };
    const sameNameSummary = calcDaySummary(
      [sameNameA, sameNameB],
      [{ id: 'c1', habitId: 'h-dup-1', date: '2026-12-24', completedAt: '2026-12-24T08:05:00Z' }],
      '2026-12-24',
      new Date(2026, 11, 24)
    );
    assert.equal(sameNameSummary.scheduledCount, 2);
    assert.equal(sameNameSummary.completedCount, 1);
    assert.equal(sameNameSummary.completionRate, 50);

    // Historical completions before archival remain preserved while Today's completions never reintroduce archived habits
    const preservedArchivePreSummary = calcDaySummary(
      [archivedTodayHabit],
      [{ id: 'c-arch-pre', habitId: 'h-arch', date: '2026-12-23', completedAt: '2026-12-23T07:00:00Z' }],
      '2026-12-23',
      new Date(2026, 11, 24)
    );
    assert.equal(preservedArchivePreSummary.completedCount, 1);
    assert.equal(preservedArchivePreSummary.completionRate, 100);

    const archivedTodayExcludedSummary = calcDaySummary(
      [archivedTodayHabit],
      [{ id: 'c-arch-today', habitId: 'h-arch', date: '2026-12-24', completedAt: '2026-12-24T07:00:00Z' }],
      '2026-12-24',
      new Date(2026, 11, 24)
    );
    assert.equal(archivedTodayExcludedSummary.scheduledCount, 0);
    assert.equal(archivedTodayExcludedSummary.completedCount, 0);

    // Future month must have 0% and exclude future dates
    const futureMonthStats = calcMonthStats(
      [brandNewHabit],
      [],
      new Date(2027, 0, 15),
      new Date(2026, 11, 24)
    );
    assert.equal(futureMonthStats.totalScheduled, 0);
    assert.equal(futureMonthStats.completionRate, 0);

    // Upcoming vs Overdue Dashboard selection & Calendar timeline grouping
    const {
      selectDashboardHighlightTask,
      isHabitOverdueToday,
      getTimelinePeriodBucket,
    } = await server.ssrLoadModule('/src/utils/scheduling.ts');

    const morningRoutine = { ...brandNewHabit, id: 'h-morn-1', title: 'Morning Tea', scheduledTime: '08:00', timeOfDay: 'Morning' };
    const eveningRoutine = { ...brandNewHabit, id: 'h-eve-1', title: 'Evening Walk', scheduledTime: '19:15', timeOfDay: 'Evening' };
    assert.equal(isHabitOverdueToday(morningRoutine, '16:18'), true);
    assert.equal(isHabitOverdueToday(eveningRoutine, '16:18'), false);

    const afternoonHighlight = selectDashboardHighlightTask([morningRoutine, eveningRoutine], [], '16:18');
    assert.equal(afternoonHighlight?.title, 'Evening Walk');
    assert.equal(afternoonHighlight?.isOverdue, false);
    assert.equal(afternoonHighlight?.overdueCount, 1);

    const lateNightHighlight = selectDashboardHighlightTask([morningRoutine, eveningRoutine], [], '21:30');
    assert.equal(lateNightHighlight?.title, 'Morning Tea');
    assert.equal(lateNightHighlight?.isOverdue, true);

    assert.equal(getTimelinePeriodBucket('08:00', 'Morning', false), 'Morning');
    assert.equal(getTimelinePeriodBucket('14:30', 'Afternoon', false), 'Afternoon');
    assert.equal(getTimelinePeriodBucket('19:15', 'Evening', false), 'Evening');
    assert.equal(getTimelinePeriodBucket('23:50', 'Anytime', true), 'Anytime');

    // Progressive Interactive My Room checks (migration, artwork assets, 70% rule & monotonic stage)
    const roomSql = fs.readFileSync(
      path.join(rootDir, 'supabase', 'migrations', '202612240002_bloom_progressive_room.sql'),
      'utf8'
    );
    assert.match(roomSql, /add column if not exists profile_gender/i);
    assert.match(roomSql, /add column if not exists room_theme/i);
    assert.match(roomSql, /add column if not exists room_unlocked_stage/i);
    assert.match(roomSql, /add column if not exists room_successful_days/i);
    assert.match(roomSql, /notify pgrst,\s*'reload schema'/i);

    for (const theme of ['astronomy', 'floral']) {
      for (const stage of [1, 2, 3]) {
        const assetPath = path.join(rootDir, 'public', 'assets', 'rooms', `${theme}-stage-${stage}.jpg`);
        assert.equal(fs.existsSync(assetPath), true, `Missing artwork ${assetPath}`);
        assert.ok(fs.statSync(assetPath).size > 50000, `Artwork unexpectedly small: ${assetPath}`);
      }
    }

    const { resolveDefaultRoomThemeForGender } = await server.ssrLoadModule(
      '/src/services/workspaceDefaults.ts'
    );
    assert.equal(resolveDefaultRoomThemeForGender('male'), 'astronomy');
    assert.equal(resolveDefaultRoomThemeForGender('female'), 'floral');

    const {
      calculateRoomProgression,
      buildRoomCompanionMessages,
      PROGRESSIVE_ROOM_HOTSPOTS,
    } = await server.ssrLoadModule('/src/services/roomProgression.ts');
    assert.equal(PROGRESSIVE_ROOM_HOTSPOTS.length, 7);

    // 10 habits: 7/10 = 70% counts; 3 habits: 2/3 = 66.67% does NOT count; 0 scheduled ignored; future ignored
    const tenHabits = Array.from({ length: 10 }, (_, idx) => ({
      ...brandNewHabit,
      id: `room-h-${idx}`,
      frequency: 'daily',
      startDate: '2026-12-01',
    }));
    const roomRefDate = new Date(2026, 11, 10); // Dec 10, 2026
    const day1Exact70 = Array.from({ length: 7 }, (_, idx) => ({
      id: `c-d1-${idx}`,
      habitId: `room-h-${idx}`,
      date: '2026-12-01',
      completedAt: '2026-12-01T10:00:00.000Z',
    }));
    // Dec 2: only 6/10 (60%) -> should NOT count
    const day2Below70 = Array.from({ length: 6 }, (_, idx) => ({
      id: `c-d2-${idx}`,
      habitId: `room-h-${idx}`,
      date: '2026-12-02',
      completedAt: '2026-12-02T10:00:00.000Z',
    }));
    // Future Dec 20: should NOT count even with completions
    const futureCompletions = Array.from({ length: 10 }, (_, idx) => ({
      id: `c-fut-${idx}`,
      habitId: `room-h-${idx}`,
      date: '2026-12-20',
      completedAt: '2026-12-20T10:00:00.000Z',
    }));
    const progStage1 = calculateRoomProgression(
      tenHabits,
      [...day1Exact70, ...day2Below70, ...futureCompletions],
      1,
      roomRefDate
    );
    assert.equal(progStage1.successfulDays, 1);
    assert.equal(progStage1.earnedStage, 1);
    assert.equal(progStage1.unlockedStage, 1);

    // Three habits, 2 completed -> 2/3 = 66.67% must NOT count
    const threeHabits = tenHabits.slice(0, 3);
    const twoOfThreeProg = calculateRoomProgression(
      threeHabits,
      [
        { id: 'c3-1', habitId: 'room-h-0', date: '2026-12-05', completedAt: '2026-12-05T10:00:00.000Z' },
        { id: 'c3-2', habitId: 'room-h-1', date: '2026-12-05', completedAt: '2026-12-05T10:00:00.000Z' },
      ],
      1,
      new Date(2026, 11, 5)
    );
    assert.equal(twoOfThreeProg.successfulDays, 0);

    // Monotonic stage preservation: persisted Stage 2 stays Stage 2 even if current streak/days are lower
    const monotonicProg = calculateRoomProgression(
      tenHabits,
      day1Exact70,
      2,
      roomRefDate
    );
    assert.equal(monotonicProg.earnedStage, 1);
    assert.equal(monotonicProg.unlockedStage, 2);

    // Stage 2 (7 days) & Stage 3 (30 days) thresholds, plus excluding days with 0 scheduled habits
    const stage3Start = new Date(2026, 10, 1); // Nov 1, 2026
    const stage3Ref = new Date(2026, 11, 5); // Dec 5, 2026 (35 days window)
    const weekdayHabit = {
      ...brandNewHabit,
      id: 'room-wd-1',
      frequency: 'weekdays',
      weekdays: [1, 2, 3, 4, 5], // Mon-Fri -> Sat/Sun have 0 scheduled habits & excluded
      startDate: '2026-10-20',
    };
    const stage2Completions = [];
    for (let d = 0; d < 7; d += 1) {
      const dt = new Date(2026, 11, 1 + d);
      const dk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      stage2Completions.push({
        id: `s2-${d}`,
        habitId: 'room-h-0',
        date: dk,
        completedAt: `${dk}T09:00:00.000Z`,
      });
    }
    const progStage2 = calculateRoomProgression(
      [tenHabits[0]],
      stage2Completions,
      1,
      new Date(2026, 11, 10)
    );
    assert.equal(progStage2.successfulDays, 7);
    assert.equal(progStage2.earnedStage, 2);
    assert.equal(progStage2.unlockedStage, 2);

    const stage3Completions = [];
    for (let i = 0; i < 30; i += 1) {
      const dt = new Date(stage3Start.getTime());
      dt.setDate(stage3Start.getDate() + i);
      const dk = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
      stage3Completions.push({
        id: `s3-${i}`,
        habitId: 'room-h-0',
        date: dk,
        completedAt: `${dk}T09:00:00.000Z`,
      });
    }
    const progStage3 = calculateRoomProgression(
      [tenHabits[0]],
      stage3Completions,
      2,
      stage3Ref
    );
    assert.equal(progStage3.successfulDays, 30);
    assert.equal(progStage3.earnedStage, 3);
    assert.equal(progStage3.unlockedStage, 3);

    const noHabitProg = calculateRoomProgression([], [], 2, stage3Ref);
    assert.equal(noHabitProg.unlockedStage, 2);
    const zeroScheduledDayCheck = calculateRoomProgression(
      [weekdayHabit],
      [],
      1,
      new Date(2026, 11, 5) // Saturday -> 0 scheduled
    );
    assert.equal(zeroScheduledDayCheck.todayScheduledCount, 0);
    assert.equal(zeroScheduledDayCheck.todayCountsAsSuccessful, false);

    const messages = buildRoomCompanionMessages({
      preferredName: 'Rupali',
      companionName: 'Mira',
      progression: progStage2,
      currentHour: 17,
      currentStreak: 4,
    });
    assert.ok(messages.length >= 2);
    assert.ok(messages.some((m) => m.includes('Rupali') || m.includes('Stage 2')));

    // Bloom v1 Final consolidation, idempotent habit keys, diagnostic SQL, and Vercel checks
    const finalSql = fs.readFileSync(
      path.join(rootDir, 'supabase', 'migrations', 'bloom_v1_final.sql'),
      'utf8'
    );
    for (const requiredPattern of [
      /create table if not exists public\.profiles/i,
      /create table if not exists public\.habits/i,
      /create table if not exists public\.habit_completions/i,
      /create table if not exists public\.journal_entries/i,
      /create table if not exists public\.calendar_events/i,
      /create table if not exists public\.goals/i,
      /add column if not exists client_key text/i,
      /uq_habits_user_client_key/i,
      /uq_habit_completions_user_habit_date/i,
      /add column if not exists room_unlocked_stage/i,
      /notify pgrst,\s*'reload schema'/i,
    ]) {
      assert.match(finalSql, requiredPattern, `bloom_v1_final.sql missing ${requiredPattern}`);
    }
    assert.equal(/\b(drop table|truncate|delete from public\.)/i.test(finalSql), false);

    const diagSql = fs.readFileSync(
      path.join(rootDir, 'supabase', 'diagnostics', 'find_duplicate_habits.sql'),
      'utf8'
    );
    assert.match(diagSql, /select/i);
    assert.equal(/\b(delete|update|insert|drop|truncate|alter)\b/i.test(diagSql), false);

    const vercelConfig = JSON.parse(
      fs.readFileSync(path.join(rootDir, 'vercel.json'), 'utf8')
    );
    assert.equal(vercelConfig.outputDirectory, 'dist');
    assert.ok(Array.isArray(vercelConfig.rewrites) && vercelConfig.rewrites.length >= 1);

    const {
      dedupeHabitsById,
      buildOnboardingHabitClientKey,
      createHabitClientKey,
    } = await server.ssrLoadModule('/src/services/habitService.ts');

    assert.equal(
      buildOnboardingHabitClientKey('Morning Pages & Warm Tea'),
      'onboarding:morning-pages-warm-tea'
    );
    assert.notEqual(createHabitClientKey(), createHabitClientKey());

    const sameIdDeduped = dedupeHabitsById([
      { ...brandNewHabit, id: 'h-dup-1', title: 'Morning Tea' },
      { ...brandNewHabit, id: 'h-dup-1', title: 'Morning Tea' },
      { ...brandNewHabit, id: 'h-dup-2', title: 'Morning Tea' },
    ]);
    // Same ID merged (2 entries, NOT 1): never hides distinct DB rows sharing a title!
    assert.equal(sameIdDeduped.length, 2);

    // Archived habit exclusion on Today & Future even with completions, while preserving pre-archival history
    const {
      getHabitsForDateWithHistory: getHabitsHistArch,
      getDaySummary: getDaySummaryArch,
      buildCompletionLookup: buildLookupArch,
    } = await server.ssrLoadModule('/src/services/analyticsService.ts');
    const archRefDate = new Date(2026, 11, 24);
    const activeSameName = {
      ...brandNewHabit,
      id: 'act-1',
      title: 'Morning Tea',
      startDate: '2026-12-20',
      archived: false,
    };
    const archivedSameName = {
      ...brandNewHabit,
      id: 'arch-dup-1',
      title: 'Morning Tea',
      startDate: '2026-12-20',
      archived: true,
      archivedAt: '2026-12-24',
    };
    const archivedNullCutoff = {
      ...brandNewHabit,
      id: 'arch-null-1',
      title: 'Morning Tea Copy',
      startDate: '2026-12-20',
      archived: true,
      archivedAt: undefined,
    };
    const archivedUtcAhead = {
      ...brandNewHabit,
      id: 'arch-utc-1',
      title: 'Morning Tea UTC',
      startDate: '2026-12-20',
      archived: true,
      archivedAt: '2026-12-25',
    };
    const archTestHabits = [
      activeSameName,
      archivedSameName,
      archivedNullCutoff,
      archivedUtcAhead,
    ];
    const archCompletions = [
      // Completed today before archival (must NOT reintroduce archived habits today)
      { id: 'c-t1', habitId: 'arch-dup-1', date: '2026-12-24', completedAt: '2026-12-24T08:00:00Z' },
      { id: 'c-t2', habitId: 'arch-null-1', date: '2026-12-24', completedAt: '2026-12-24T08:05:00Z' },
      { id: 'c-t3', habitId: 'arch-utc-1', date: '2026-12-24', completedAt: '2026-12-24T08:10:00Z' },
      // Completed yesterday before archival (must preserve historical completion)
      { id: 'c-y1', habitId: 'act-1', date: '2026-12-23', completedAt: '2026-12-23T08:00:00Z' },
      { id: 'c-y2', habitId: 'arch-dup-1', date: '2026-12-23', completedAt: '2026-12-23T08:01:00Z' },
    ];
    const archLookup = buildLookupArch(archCompletions);

    const todayWithHist = getHabitsHistArch(
      archTestHabits,
      archLookup,
      '2026-12-24',
      archRefDate
    );
    assert.deepEqual(todayWithHist.map((h) => h.id), ['act-1']);

    const todaySummaryArch = getDaySummaryArch(
      archTestHabits,
      archCompletions,
      '2026-12-24',
      archRefDate,
      archLookup
    );
    assert.equal(todaySummaryArch.scheduledCount, 1);
    assert.equal(todaySummaryArch.completedCount, 0);
    assert.equal(todaySummaryArch.completionRate, 0);

    const futureWithHist = getHabitsHistArch(
      archTestHabits,
      archLookup,
      '2026-12-26',
      archRefDate
    );
    assert.deepEqual(futureWithHist.map((h) => h.id), ['act-1']);

    const yesterdayWithHist = getHabitsHistArch(
      archTestHabits,
      archLookup,
      '2026-12-23',
      archRefDate
    );
    assert.equal(yesterdayWithHist.length, 4);
    const yesterdaySummaryArch = getDaySummaryArch(
      archTestHabits,
      archCompletions,
      '2026-12-23',
      archRefDate,
      archLookup
    );
    assert.equal(yesterdaySummaryArch.completedCount, 2);

    console.log('ALL_PHASE2_LOCAL_VERIFICATION_PASSED');
  } finally {
    await server.close();
    fs.rmSync(path.join(rootDir, 'node_modules', '.vite-phase2-test'), {
      recursive: true,
      force: true,
    });
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
