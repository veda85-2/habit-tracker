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
