import { differenceInCalendarDays, startOfDay } from 'date-fns';
import {
  SKILL_DOMAINS,
  type CoinSourceType,
  type CoinTransaction,
  type Goal,
  type HabitCategory,
  type ShopCatalogItem,
  type SkillDomain,
  type UserInventoryItem,
  type UserWallet,
  type XpEvent,
  type XpSourceType,
} from '../types';
import { fromDateKey } from '../utils/date';

export const XP_AWARD_TABLE: Record<XpSourceType, number> = {
  habit_completion: 10,
  focus_session: 20,
  journal_entry: 10,
  milestone_completion: 50,
  goal_completion: 100,
};

/**
 * Earned Bloom Coin reward schedule — strictly separated from XP progression.
 * Mirrors PostgreSQL `award_bloom_coins` server constants.
 */
export const COIN_AWARD_TABLE: Record<
  Extract<
    CoinSourceType,
    | 'habit_completion'
    | 'focus_session'
    | 'journal_entry'
    | 'milestone_completion'
    | 'goal_completion'
  >,
  number
> = {
  habit_completion: 5,
  focus_session: 15,
  journal_entry: 10,
  milestone_completion: 50,
  goal_completion: 150,
};

export function createEmptyWallet(): UserWallet {
  return {
    coinBalance: 0,
    lifetimeEarned: 0,
    lifetimeSpent: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function createEmptySkillXpMap(): Record<SkillDomain, number> {
  return {
    Academics: 0,
    Engineering: 0,
    Technology: 0,
    Communication: 0,
    Creativity: 0,
    Discipline: 0,
    Wellbeing: 0,
    Entrepreneurship: 0,
  };
}

export function mapCategoryToSkillDomain(category: HabitCategory): SkillDomain {
  switch (category) {
    case 'Academics':
      return 'Academics';
    case 'Coding and DSA':
      return 'Engineering';
    case 'AI Engineering':
      return 'Technology';
    case 'Health and Fitness':
      return 'Wellbeing';
    case 'Business and Finance':
      return 'Entrepreneurship';
    case 'Communication':
      return 'Communication';
    case 'Daily Curiosity Lab':
      return 'Creativity';
    case 'Personal Development':
    case 'Custom':
    default:
      return 'Discipline';
  }
}

export interface LevelProgressInfo {
  level: number;
  totalXp: number;
  currentLevelFloorXp: number;
  nextLevelXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
}

/**
 * Deterministic level curve: advancing from level L to L+1 requires 100 * L XP.
 * Mirrors PostgreSQL `recompute_companion_xp_totals` identically.
 */
export function calculateLevelProgress(totalXpRaw: number): LevelProgressInfo {
  const totalXp = Math.max(0, Math.floor(totalXpRaw));
  let level = 1;
  let floorXp = 0;
  let nextThreshold = 100;

  while (totalXp >= nextThreshold && level < 50) {
    floorXp = nextThreshold;
    level += 1;
    nextThreshold += level * 100;
  }

  const span = Math.max(100, nextThreshold - floorXp);
  const xpIntoLevel = Math.max(0, totalXp - floorXp);
  const progressPercent = Math.min(100, Math.round((xpIntoLevel / span) * 100));

  return {
    level,
    totalXp,
    currentLevelFloorXp: floorXp,
    nextLevelXp: nextThreshold,
    xpIntoLevel,
    xpNeededForNext: Math.max(0, nextThreshold - totalXp),
    progressPercent,
  };
}

export function recomputeXpTotalsFromLedger(events: XpEvent[]): {
  totalXp: number;
  level: number;
  skillXp: Record<SkillDomain, number>;
} {
  let totalXp = 0;
  const skillXp = createEmptySkillXpMap();

  for (const ev of events) {
    if (ev.revoked) continue;
    totalXp += ev.xpAmount;
    const domain = SKILL_DOMAINS.includes(ev.skillDomain)
      ? ev.skillDomain
      : 'Discipline';
    skillXp[domain] += ev.xpAmount;
  }

  const info = calculateLevelProgress(totalXp);
  return {
    totalXp: info.totalXp,
    level: info.level,
    skillXp,
  };
}

/**
 * Idempotently grants an XP event keyed by `(sourceType, sourceKey)`.
 * Repeated clicking/toggling of the same item cannot farm duplicate XP.
 */
export function applyXpLedgerEvent(
  events: XpEvent[],
  sourceType: XpSourceType,
  sourceKey: string,
  skillDomain: SkillDomain
): { nextEvents: XpEvent[]; awardedNow: boolean; xpDelta: number } {
  const existingIdx = events.findIndex(
    (e) => e.sourceType === sourceType && e.sourceKey === sourceKey
  );
  const xpAmount = XP_AWARD_TABLE[sourceType];

  if (existingIdx >= 0) {
    const existing = events[existingIdx]!;
    if (!existing.revoked) {
      return { nextEvents: events, awardedNow: false, xpDelta: 0 };
    }
    const nextEvents = events.map((e, idx) =>
      idx === existingIdx ? { ...e, revoked: false, skillDomain } : e
    );
    return { nextEvents, awardedNow: true, xpDelta: existing.xpAmount };
  }

  const created: XpEvent = {
    id: `xp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sourceType,
    sourceKey,
    xpAmount,
    skillDomain,
    revoked: false,
    createdAt: new Date().toISOString(),
  };

  return {
    nextEvents: [created, ...events],
    awardedNow: true,
    xpDelta: xpAmount,
  };
}

/**
 * Consistently revokes an XP event when a user undoes a completion or milestone.
 */
export function revokeXpLedgerEvent(
  events: XpEvent[],
  sourceType: XpSourceType,
  sourceKey: string
): { nextEvents: XpEvent[]; revokedNow: boolean; xpDeducted: number } {
  const existing = events.find(
    (e) => e.sourceType === sourceType && e.sourceKey === sourceKey && !e.revoked
  );
  if (!existing) {
    return { nextEvents: events, revokedNow: false, xpDeducted: 0 };
  }

  const nextEvents = events.map((e) =>
    e.id === existing.id ? { ...e, revoked: true } : e
  );
  return {
    nextEvents,
    revokedNow: true,
    xpDeducted: existing.xpAmount,
  };
}

/**
 * Idempotently credits Bloom Coins keyed by `(sourceType, sourceKey)`.
 * Prevents duplicate rewards and prevents spend -> undo -> redo coin farming
 * by bounding re-awards to `reclaimedAmount` (mirrors `award_bloom_coins` SQL RPC).
 */
export function applyCoinLedgerReward(
  wallet: UserWallet,
  transactions: CoinTransaction[],
  sourceType: keyof typeof COIN_AWARD_TABLE,
  sourceKey: string,
  description = ''
): {
  nextWallet: UserWallet;
  nextTransactions: CoinTransaction[];
  awardedNow: boolean;
  coinDelta: number;
} {
  const cleanKey = sourceKey.trim();
  const rewardAmount = COIN_AWARD_TABLE[sourceType];
  const existingIdx = transactions.findIndex(
    (tx) =>
      tx.txType === 'reward' &&
      tx.sourceType === sourceType &&
      tx.sourceKey === cleanKey
  );

  if (existingIdx >= 0) {
    const existing = transactions[existingIdx]!;
    if (!existing.revoked) {
      return {
        nextWallet: wallet,
        nextTransactions: transactions,
        awardedNow: false,
        coinDelta: 0,
      };
    }

    const reAward = Math.max(0, Math.min(rewardAmount, existing.reclaimedAmount));
    const nextBalance = wallet.coinBalance + reAward;
    const nowIso = new Date().toISOString();
    const nextWallet: UserWallet = {
      ...wallet,
      coinBalance: nextBalance,
      lifetimeEarned: wallet.lifetimeEarned + reAward,
      updatedAt: nowIso,
    };
    const nextTransactions = transactions.map((tx, idx) =>
      idx === existingIdx
        ? {
            ...tx,
            revoked: false,
            reclaimedAmount: 0,
            balanceAfter: nextBalance,
          }
        : tx
    );
    return {
      nextWallet,
      nextTransactions,
      awardedNow: reAward > 0,
      coinDelta: reAward,
    };
  }

  const nextBalance = wallet.coinBalance + rewardAmount;
  const nowIso = new Date().toISOString();
  const nextWallet: UserWallet = {
    ...wallet,
    coinBalance: nextBalance,
    lifetimeEarned: wallet.lifetimeEarned + rewardAmount,
    updatedAt: nowIso,
  };
  const createdTx: CoinTransaction = {
    id: `coin-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    txType: 'reward',
    sourceType,
    sourceKey: cleanKey,
    amount: rewardAmount,
    reclaimedAmount: 0,
    balanceAfter: nextBalance,
    description: description.slice(0, 180),
    revoked: false,
    createdAt: nowIso,
  };

  return {
    nextWallet,
    nextTransactions: [createdTx, ...transactions],
    awardedNow: true,
    coinDelta: rewardAmount,
  };
}

/**
 * Safely reclaims Bloom Coins upon undoing a completion/milestone/goal without
 * ever forcing the user's wallet below zero.
 */
export function revokeCoinLedgerReward(
  wallet: UserWallet,
  transactions: CoinTransaction[],
  sourceType: keyof typeof COIN_AWARD_TABLE,
  sourceKey: string
): {
  nextWallet: UserWallet;
  nextTransactions: CoinTransaction[];
  revokedNow: boolean;
  coinDeducted: number;
} {
  const cleanKey = sourceKey.trim();
  const existingIdx = transactions.findIndex(
    (tx) =>
      tx.txType === 'reward' &&
      tx.sourceType === sourceType &&
      tx.sourceKey === cleanKey &&
      !tx.revoked
  );

  if (existingIdx < 0) {
    return {
      nextWallet: wallet,
      nextTransactions: transactions,
      revokedNow: false,
      coinDeducted: 0,
    };
  }

  const existing = transactions[existingIdx]!;
  const deduct = Math.max(0, Math.min(wallet.coinBalance, existing.amount));
  const nextBalance = wallet.coinBalance - deduct;
  const nowIso = new Date().toISOString();

  const nextWallet: UserWallet = {
    ...wallet,
    coinBalance: nextBalance,
    lifetimeEarned: Math.max(0, wallet.lifetimeEarned - deduct),
    updatedAt: nowIso,
  };
  const nextTransactions = transactions.map((tx, idx) =>
    idx === existingIdx
      ? {
          ...tx,
          revoked: true,
          reclaimedAmount: deduct,
          balanceAfter: nextBalance,
        }
      : tx
  );

  return {
    nextWallet,
    nextTransactions,
    revokedNow: true,
    coinDeducted: deduct,
  };
}

/**
 * Local transactional purchase mirror for Demo / Pre-SQL-migration preview.
 * Prevents duplicate ownership of non-consumables and negative balances.
 */
export function purchaseShopItemLocal(
  wallet: UserWallet,
  transactions: CoinTransaction[],
  inventory: UserInventoryItem[],
  item: ShopCatalogItem
): {
  ok: boolean;
  errorCode?: 'ALREADY_OWNED' | 'INSUFFICIENT_COINS';
  nextWallet: UserWallet;
  nextTransactions: CoinTransaction[];
  nextInventory: UserInventoryItem[];
} {
  if (!item.isConsumable && inventory.some((entry) => entry.itemId === item.id)) {
    return {
      ok: false,
      errorCode: 'ALREADY_OWNED',
      nextWallet: wallet,
      nextTransactions: transactions,
      nextInventory: inventory,
    };
  }

  if (wallet.coinBalance < item.priceCoins) {
    return {
      ok: false,
      errorCode: 'INSUFFICIENT_COINS',
      nextWallet: wallet,
      nextTransactions: transactions,
      nextInventory: inventory,
    };
  }

  const nextBalance = wallet.coinBalance - item.priceCoins;
  const nowIso = new Date().toISOString();
  const nextWallet: UserWallet = {
    ...wallet,
    coinBalance: nextBalance,
    lifetimeSpent: wallet.lifetimeSpent + item.priceCoins,
    updatedAt: nowIso,
  };

  let nextTransactions = transactions;
  if (item.priceCoins > 0) {
    const purchaseTx: CoinTransaction = {
      id: `coin-buy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      txType: 'purchase',
      sourceType: 'shop_purchase',
      sourceKey: `shop:${item.id}:${Date.now()}`,
      amount: -item.priceCoins,
      reclaimedAmount: 0,
      balanceAfter: nextBalance,
      itemId: item.id,
      description: `Purchased ${item.name}`,
      revoked: false,
      createdAt: nowIso,
    };
    nextTransactions = [purchaseTx, ...transactions];
  }

  const nextInventory: UserInventoryItem[] = [
    ...inventory.filter((entry) => entry.itemId !== item.id),
    {
      itemId: item.id,
      equipped: true,
      acquiredVia: item.starterOwned ? 'starter' : 'purchase',
      purchasedAt: nowIso,
    },
  ];

  return {
    ok: true,
    nextWallet,
    nextTransactions,
    nextInventory,
  };
}

export interface GoalMetricsSummary {
  percent: number;
  remainingValue: number;
  milestonesCompleted: number;
  milestonesTotal: number;
  daysLeft: number | null;
  isOverdue: boolean;
  requiredDailyEffort: number | null;
  requiredDailyLabel: string | null;
}

export function calculateGoalProgressStats(
  goal: Goal,
  referenceDate: Date = new Date()
): GoalMetricsSummary {
  const target = Math.max(1, goal.targetValue);
  const current = Math.max(0, Math.min(target, goal.currentValue));
  const percent =
    goal.status === 'completed'
      ? 100
      : Math.min(100, Math.round((current / target) * 100));
  const remainingValue = Math.max(0, Math.round((target - current) * 100) / 100);

  const milestonesTotal = goal.milestones.length;
  const milestonesCompleted = goal.milestones.filter((m) => m.completed).length;

  let daysLeft: number | null = null;
  let isOverdue = false;
  let requiredDailyEffort: number | null = null;
  let requiredDailyLabel: string | null = null;

  if (goal.deadline) {
    const today = startOfDay(referenceDate);
    const due = fromDateKey(goal.deadline);
    daysLeft = differenceInCalendarDays(due, today);
    if (daysLeft < 0 && goal.status !== 'completed') {
      isOverdue = true;
    }

    if (remainingValue > 0 && goal.status === 'active') {
      const divisorDays = Math.max(1, daysLeft + 1);
      requiredDailyEffort = Math.round((remainingValue / divisorDays) * 10) / 10;
      requiredDailyLabel = isOverdue
        ? `${remainingValue} ${goal.unit} remaining`
        : `${requiredDailyEffort} ${goal.unit}/day`;
    }
  }

  return {
    percent,
    remainingValue,
    milestonesCompleted,
    milestonesTotal,
    daysLeft,
    isOverdue,
    requiredDailyEffort,
    requiredDailyLabel,
  };
}
