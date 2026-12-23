import type { PostgrestError, SupabaseClient } from '@supabase/supabase-js';
import type {
  BreakGameDifficulty,
  BreakGameId,
  CompanionProgression,
  GameScoreRecord,
  Goal,
  GoalDraft,
  GoalMilestone,
  GoalProgressLogEntry,
  GoalStatus,
  HabitCategory,
  PlacedRoomItem,
  RoomLightingMode,
  SkillDomain,
  VirtualPetPreferences,
  XpEvent,
  XpSourceType,
} from '../types';
import { createDefaultCompanionProgression } from './roomCatalog';
import { XP_AWARD_TABLE } from './progressionEngine';

interface GoalRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  horizon: 'long-term' | 'short-term';
  category: HabitCategory;
  skill_domain: SkillDomain;
  priority: 'high' | 'medium' | 'low';
  status: GoalStatus;
  deadline: string | null;
  target_value: number;
  current_value: number;
  unit: string;
  personal_reward: string | null;
  linked_habit_ids: unknown;
  progress_history: unknown;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

interface MilestoneRow {
  id: string;
  user_id: string;
  goal_id: string;
  title: string;
  target_value: number | null;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
}

interface CompanionProfileRow {
  user_id: string;
  total_xp: number;
  level: number;
  current_outfit_id: string;
  current_activity: string;
  unlocked_item_ids: unknown;
  unlocked_achievement_keys: unknown;
  skill_xp: unknown;
  room_layout: unknown;
  room_lighting: RoomLightingMode;
  pet_preferences: Partial<VirtualPetPreferences> | null;
}

interface XpEventRow {
  id: string;
  user_id: string;
  source_type: XpSourceType;
  source_key: string;
  xp_amount: number;
  skill_domain: SkillDomain;
  revoked: boolean;
  created_at: string;
}

interface GameScoreRow {
  id: string;
  user_id: string;
  game_id: BreakGameId;
  difficulty: BreakGameDifficulty;
  score: number;
  duration_sec: number;
  played_at: string;
}

function isMissingSchemaError(err: PostgrestError | null | undefined): boolean {
  if (!err) return false;
  const code = String(err.code ?? '');
  const msg = (err.message ?? '').toLowerCase();
  return (
    code === '42703' ||
    code === '42P01' ||
    code === '42883' ||
    code === 'PGRST204' ||
    code === 'PGRST205' ||
    code === 'PGRST202' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

const LOCAL_EXTENSION_PREFIX = 'bloom_ext_cache_v1_';

interface LocalExtensionSnapshot {
  goals: Goal[];
  xpEvents: XpEvent[];
  companionProgression: CompanionProgression;
  gameScores: GameScoreRecord[];
}

export function readLocalExtensionCache(userId: string): LocalExtensionSnapshot {
  try {
    const raw = window.localStorage.getItem(`${LOCAL_EXTENSION_PREFIX}${userId}`);
    if (!raw) {
      return {
        goals: [],
        xpEvents: [],
        companionProgression: createDefaultCompanionProgression(),
        gameScores: [],
      };
    }
    const parsed = JSON.parse(raw) as Partial<LocalExtensionSnapshot>;
    const defaults = createDefaultCompanionProgression();
    return {
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      xpEvents: Array.isArray(parsed.xpEvents) ? parsed.xpEvents : [],
      companionProgression: parsed.companionProgression
        ? {
            ...defaults,
            ...parsed.companionProgression,
            pet: {
              ...defaults.pet,
              ...(parsed.companionProgression.pet ?? {}),
            },
          }
        : defaults,
      gameScores: Array.isArray(parsed.gameScores) ? parsed.gameScores : [],
    };
  } catch {
    return {
      goals: [],
      xpEvents: [],
      companionProgression: createDefaultCompanionProgression(),
      gameScores: [],
    };
  }
}

export function writeLocalExtensionCache(
  userId: string,
  patch: Partial<LocalExtensionSnapshot>
): void {
  try {
    const current = readLocalExtensionCache(userId);
    window.localStorage.setItem(
      `${LOCAL_EXTENSION_PREFIX}${userId}`,
      JSON.stringify({ ...current, ...patch })
    );
  } catch {
    // Ignore storage limits cleanly
  }
}

export function clearLocalExtensionCache(userId: string): void {
  try {
    window.localStorage.removeItem(`${LOCAL_EXTENSION_PREFIX}${userId}`);
  } catch {
    // Ignore
  }
}

function mapGoal(row: GoalRow, milestones: GoalMilestone[]): Goal {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    horizon: row.horizon,
    category: row.category,
    skillDomain: row.skill_domain,
    priority: row.priority,
    status: row.status,
    deadline: row.deadline ?? undefined,
    targetValue: Number(row.target_value),
    currentValue: Number(row.current_value),
    unit: row.unit,
    personalReward: row.personal_reward ?? undefined,
    linkedHabitIds: Array.isArray(row.linked_habit_ids)
      ? row.linked_habit_ids.filter((x): x is string => typeof x === 'string')
      : [],
    milestones,
    progressHistory: Array.isArray(row.progress_history)
      ? (row.progress_history as GoalProgressLogEntry[])
      : [],
    completedAt: row.completed_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function fetchJourneyAndRoomData(
  client: SupabaseClient,
  userId: string
): Promise<{
  goals: Goal[];
  xpEvents: XpEvent[];
  companionProgression: CompanionProgression;
  gameScores: GameScoreRecord[];
  tablesAvailable: boolean;
}> {
  const [goalsRes, msRes, compRes, xpRes, scoresRes] = await Promise.all([
    client.from('goals').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('goal_milestones').select('*').eq('user_id', userId).order('sort_order', { ascending: true }),
    client.from('companion_profiles').select('*').eq('user_id', userId).maybeSingle(),
    client.from('xp_events').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    client.from('game_scores').select('*').eq('user_id', userId).order('played_at', { ascending: false }).limit(50),
  ]);

  if (
    isMissingSchemaError(goalsRes.error) ||
    isMissingSchemaError(compRes.error) ||
    isMissingSchemaError(xpRes.error)
  ) {
    const cached = readLocalExtensionCache(userId);
    return { ...cached, tablesAvailable: false };
  }

  const msByGoal = new Map<string, GoalMilestone[]>();
  for (const r of (msRes.data ?? []) as MilestoneRow[]) {
    const list = msByGoal.get(r.goal_id) ?? [];
    list.push({
      id: r.id,
      goalId: r.goal_id,
      title: r.title,
      targetValue: r.target_value ?? undefined,
      completed: Boolean(r.completed),
      completedAt: r.completed_at ?? undefined,
      sortOrder: r.sort_order,
    });
    msByGoal.set(r.goal_id, list);
  }

  const goals = ((goalsRes.data ?? []) as GoalRow[]).map((row) =>
    mapGoal(row, msByGoal.get(row.id) ?? [])
  );

  const xpEvents: XpEvent[] = ((xpRes.data ?? []) as XpEventRow[]).map((x) => ({
    id: x.id,
    sourceType: x.source_type,
    sourceKey: x.source_key,
    xpAmount: x.xp_amount,
    skillDomain: x.skill_domain,
    revoked: Boolean(x.revoked),
    createdAt: x.created_at,
  }));

  const defaults = createDefaultCompanionProgression();
  const cRow = compRes.data as CompanionProfileRow | null;
  const companionProgression: CompanionProgression = cRow
    ? {
        totalXp: cRow.total_xp ?? 0,
        level: cRow.level ?? 1,
        currentOutfitId:
          (cRow.current_outfit_id as CompanionProgression['currentOutfitId']) ??
          defaults.currentOutfitId,
        currentActivity:
          (cRow.current_activity as CompanionProgression['currentActivity']) ?? 'idle',
        unlockedItemIds: Array.isArray(cRow.unlocked_item_ids)
          ? (cRow.unlocked_item_ids as string[])
          : defaults.unlockedItemIds,
        unlockedAchievementKeys: Array.isArray(cRow.unlocked_achievement_keys)
          ? (cRow.unlocked_achievement_keys as string[])
          : defaults.unlockedAchievementKeys,
        skillXp:
          cRow.skill_xp && typeof cRow.skill_xp === 'object'
            ? { ...defaults.skillXp, ...(cRow.skill_xp as Record<SkillDomain, number>) }
            : defaults.skillXp,
        roomLayout: Array.isArray(cRow.room_layout)
          ? (cRow.room_layout as PlacedRoomItem[])
          : defaults.roomLayout,
        roomLighting: cRow.room_lighting ?? 'auto',
        pet: {
          ...defaults.pet,
          ...(cRow.pet_preferences ?? {}),
        },
      }
    : defaults;

  if (!cRow) {
    await client.from('companion_profiles').upsert(
      {
        user_id: userId,
        total_xp: 0,
        level: 1,
        current_outfit_id: defaults.currentOutfitId,
        current_activity: 'idle',
        room_layout: defaults.roomLayout,
        room_lighting: defaults.roomLighting,
        pet_preferences: defaults.pet,
      },
      { onConflict: 'user_id' }
    );
  }

  const gameScores: GameScoreRecord[] = ((scoresRes.data ?? []) as GameScoreRow[]).map((s) => ({
    id: s.id,
    gameId: s.game_id,
    difficulty: s.difficulty,
    score: s.score,
    durationSec: s.duration_sec,
    playedAt: s.played_at,
  }));

  return {
    goals,
    xpEvents,
    companionProgression,
    gameScores,
    tablesAvailable: true,
  };
}

export async function upsertGoalWithMilestonesRow(
  client: SupabaseClient,
  userId: string,
  draft: GoalDraft,
  editingId?: string
): Promise<Goal> {
  const payload = {
    user_id: userId,
    title: draft.title.trim().slice(0, 140),
    description: draft.description?.trim().slice(0, 1000) || null,
    horizon: draft.horizon,
    category: draft.category,
    skill_domain: draft.skillDomain,
    priority: draft.priority,
    deadline: draft.deadline || null,
    target_value: Math.max(1, draft.targetValue),
    current_value: Math.max(0, draft.currentValue),
    unit: draft.unit.trim().slice(0, 32) || '%',
    personal_reward: draft.personalReward?.trim().slice(0, 240) || null,
    linked_habit_ids: draft.linkedHabitIds,
  };

  const goalQuery = editingId
    ? client
        .from('goals')
        .update(payload)
        .eq('id', editingId)
        .eq('user_id', userId)
        .select('*')
        .single()
    : client.from('goals').insert(payload).select('*').single();

  const { data: gData, error: gErr } = await goalQuery;
  if (gErr) throw new Error(gErr.message);
  const goalRow = gData as GoalRow;

  // Replace milestones cleanly when editing or insert on create
  if (editingId) {
    await client.from('goal_milestones').delete().eq('goal_id', goalRow.id).eq('user_id', userId);
  }

  let milestones: GoalMilestone[] = [];
  if (draft.milestones.length > 0) {
    const msRows = draft.milestones.map((m, idx) => ({
      ...(m.id && !m.id.startsWith('local-') ? { id: m.id } : {}),
      user_id: userId,
      goal_id: goalRow.id,
      title: m.title.trim().slice(0, 140),
      target_value: m.targetValue ?? null,
      completed: Boolean(m.completed),
      completed_at: m.completed ? new Date().toISOString() : null,
      sort_order: idx,
    }));

    const { data: insertedMs, error: msErr } = await client
      .from('goal_milestones')
      .insert(msRows)
      .select('*');
    if (msErr) throw new Error(msErr.message);
    milestones = ((insertedMs ?? []) as MilestoneRow[]).map((r) => ({
      id: r.id,
      goalId: r.goal_id,
      title: r.title,
      targetValue: r.target_value ?? undefined,
      completed: Boolean(r.completed),
      completedAt: r.completed_at ?? undefined,
      sortOrder: r.sort_order,
    }));
  }

  return mapGoal(goalRow, milestones);
}

export async function updateGoalProgressAndStatusRow(
  client: SupabaseClient,
  userId: string,
  goalId: string,
  patch: {
    currentValue?: number;
    status?: GoalStatus;
    completedAt?: string | null;
    progressHistory?: GoalProgressLogEntry[];
  }
): Promise<void> {
  const { error } = await client
    .from('goals')
    .update({
      ...(patch.currentValue !== undefined ? { current_value: patch.currentValue } : {}),
      ...(patch.status !== undefined ? { status: patch.status } : {}),
      ...(patch.completedAt !== undefined ? { completed_at: patch.completedAt } : {}),
      ...(patch.progressHistory !== undefined
        ? { progress_history: patch.progressHistory }
        : {}),
    })
    .eq('id', goalId)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function toggleGoalMilestoneRow(
  client: SupabaseClient,
  userId: string,
  milestoneId: string,
  completed: boolean
): Promise<void> {
  const { error } = await client
    .from('goal_milestones')
    .update({
      completed,
      completed_at: completed ? new Date().toISOString() : null,
    })
    .eq('id', milestoneId)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function deleteGoalRow(
  client: SupabaseClient,
  userId: string,
  goalId: string
): Promise<void> {
  const { error } = await client
    .from('goals')
    .delete()
    .eq('id', goalId)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

/**
 * Calls server-verified transactional PostgreSQL RPC to award XP cleanly.
 * Never accepts arbitrary client XP totals.
 */
export async function awardXpRpc(
  client: SupabaseClient,
  sourceType: XpSourceType,
  sourceKey: string,
  skillDomain: SkillDomain
): Promise<{ awarded: boolean; totalXp: number; level: number } | null> {
  const { data, error } = await client.rpc('award_bloom_xp', {
    p_source_type: sourceType,
    p_source_key: sourceKey,
    p_skill_domain: skillDomain,
  });
  if (error) {
    if (isMissingSchemaError(error)) return null;
    return null;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    awarded: Boolean(row.awarded),
    totalXp: Number(row.total_xp ?? 0),
    level: Number(row.level ?? 1),
  };
}

export async function revokeXpRpc(
  client: SupabaseClient,
  sourceType: XpSourceType,
  sourceKey: string
): Promise<{ revokedNow: boolean; totalXp: number; level: number } | null> {
  const { data, error } = await client.rpc('revoke_bloom_xp', {
    p_source_type: sourceType,
    p_source_key: sourceKey,
  });
  if (error) {
    return null;
  }
  const row = Array.isArray(data) ? data[0] : data;
  if (!row) return null;
  return {
    revokedNow: Boolean(row.revoked_now),
    totalXp: Number(row.total_xp ?? 0),
    level: Number(row.level ?? 1),
  };
}

export async function saveCompanionRoomVisualsRow(
  client: SupabaseClient,
  userId: string,
  patch: Partial<{
    currentOutfitId: string;
    currentActivity: string;
    roomLayout: PlacedRoomItem[];
    roomLighting: RoomLightingMode;
    pet: VirtualPetPreferences;
  }>
): Promise<void> {
  const payload: Record<string, unknown> = {};
  if (patch.currentOutfitId !== undefined) payload.current_outfit_id = patch.currentOutfitId;
  if (patch.currentActivity !== undefined) payload.current_activity = patch.currentActivity;
  if (patch.roomLayout !== undefined) payload.room_layout = patch.roomLayout;
  if (patch.roomLighting !== undefined) payload.room_lighting = patch.roomLighting;
  if (patch.pet !== undefined) payload.pet_preferences = patch.pet;

  if (Object.keys(payload).length === 0) return;

  const { error } = await client
    .from('companion_profiles')
    .update(payload)
    .eq('user_id', userId);
  if (error && !isMissingSchemaError(error)) {
    throw new Error(error.message);
  }
}

export async function syncCompanionUnlocksRpc(
  client: SupabaseClient,
  unlockedItems: string[],
  achievementKeys: string[],
  skillXp: Record<SkillDomain, number>
): Promise<void> {
  const { error } = await client.rpc('sync_companion_unlocks', {
    p_unlocked_items: unlockedItems,
    p_achievement_keys: achievementKeys,
    p_skill_xp: skillXp,
  });
  if (error && !isMissingSchemaError(error)) {
    // Non-fatal fallback logged silently; local progression state remains consistent
  }
}

export async function insertGameScoreRow(
  client: SupabaseClient,
  userId: string,
  score: Omit<GameScoreRecord, 'id'>
): Promise<GameScoreRecord | null> {
  const { data, error } = await client
    .from('game_scores')
    .insert({
      user_id: userId,
      game_id: score.gameId,
      difficulty: score.difficulty,
      score: Math.max(0, Math.round(score.score)),
      duration_sec: Math.max(0, Math.min(3600, Math.round(score.durationSec))),
      played_at: score.playedAt,
    })
    .select('*')
    .single();
  if (error) {
    if (isMissingSchemaError(error)) return null;
    throw new Error(error.message);
  }
  const r = data as GameScoreRow;
  return {
    id: r.id,
    gameId: r.game_id,
    difficulty: r.difficulty,
    score: r.score,
    durationSec: r.duration_sec,
    playedAt: r.played_at,
  };
}

export async function deleteAllJourneyAndRoomRows(
  client: SupabaseClient,
  userId: string
): Promise<void> {
  await Promise.allSettled([
    client.from('goals').delete().eq('user_id', userId),
    client.from('companion_profiles').delete().eq('user_id', userId),
    client.from('game_scores').delete().eq('user_id', userId),
  ]);
  clearLocalExtensionCache(userId);
}

export { XP_AWARD_TABLE };
