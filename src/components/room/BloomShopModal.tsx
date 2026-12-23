import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Check,
  Coins,
  History,
  Layers,
  Package,
  ShoppingBag,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { SHOP_CATEGORY_TABS } from '../../services/shopCatalog';
import type {
  CoinTransaction,
  ShopCatalogItem,
  ShopCategoryId,
  UserInventoryItem,
  UserWallet,
} from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { RoomObjectGraphic } from './RoomObjectGraphic';

type ShopModalTab = 'shop' | 'inventory' | 'history';

interface BloomShopModalProps {
  initialTab?: ShopModalTab;
  initialCategory?: ShopCategoryId | 'all';
  wallet: UserWallet;
  transactions: CoinTransaction[];
  catalog: ShopCatalogItem[];
  inventory: UserInventoryItem[];
  placedItemIds: string[];
  onPurchase: (itemId: string) => Promise<{ ok: boolean; errorCode?: string; message?: string }>;
  onEquipToggle: (item: ShopCatalogItem, equipped: boolean) => Promise<void>;
  onPlaceInRoom: (itemId: string) => void;
  onClose: () => void;
}

export function BloomShopModal({
  initialTab = 'shop',
  initialCategory = 'all',
  wallet,
  transactions,
  catalog,
  inventory,
  placedItemIds,
  onPurchase,
  onEquipToggle,
  onPlaceInRoom,
  onClose,
}: BloomShopModalProps) {
  const [tab, setTab] = useState<ShopModalTab>(initialTab);
  const [category, setCategory] = useState<ShopCategoryId | 'all'>(initialCategory);
  const [previewId, setPreviewId] = useState<string>(
    () => catalog.find((c) => initialCategory === 'all' || c.category === initialCategory)?.id ?? catalog[0]?.id ?? 'decor-indoor-plant'
  );
  const [confirmBuyId, setConfirmBuyId] = useState<string | null>(null);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const inventoryById = useMemo(
    () => new Map(inventory.map((entry) => [entry.itemId, entry])),
    [inventory]
  );

  const placedSet = useMemo(() => new Set(placedItemIds), [placedItemIds]);

  const filteredShop = useMemo(
    () =>
      category === 'all'
        ? catalog
        : catalog.filter((item) => item.category === category),
    [catalog, category]
  );

  const ownedCatalogItems = useMemo(
    () => catalog.filter((item) => inventoryById.has(item.id)),
    [catalog, inventoryById]
  );

  const previewItem =
    catalog.find((c) => c.id === previewId) ??
    filteredShop[0] ??
    catalog[0];

  const previewInv = previewItem ? inventoryById.get(previewItem.id) : undefined;
  const previewOwned = Boolean(previewInv);
  const previewShortfall = previewItem
    ? Math.max(0, previewItem.priceCoins - wallet.coinBalance)
    : 0;

  const handleConfirmPurchase = async (item: ShopCatalogItem) => {
    setProcessingId(item.id);
    setFeedback(null);
    try {
      const res = await onPurchase(item.id);
      if (res.ok) {
        setConfirmBuyId(null);
        setFeedback({
          kind: 'success',
          text: `${item.name} added to your Inventory!`,
        });
      } else {
        setConfirmBuyId(null);
        setFeedback({
          kind: 'error',
          text: res.message ?? 'Could not complete purchase.',
        });
      }
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bloom Shop and Inventory"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#120926]/65 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-5xl max-h-[90dvh] overflow-hidden flex flex-col rounded-t-3xl sm:rounded-3xl border border-[#E8D9FF]/24 bg-[#1C1036]/96 text-[#FFF9FC] shadow-[0_28px_70px_-14px_rgba(7,3,20,0.9)]"
      >
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E8D9FF]/14 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FFD166]/18 text-[#FFD166]">
              <Store className="h-4.5 w-4.5" />
            </span>
            <div>
              <h2 className="font-editorial text-lg sm:text-xl font-bold leading-tight text-[#FFF9FC]">
                Bloom Rewards & Shop
              </h2>
              <p className="text-xs text-[#E8D9FF]/75">
                Earned through real habits (+5), journal (+10), focus (+15), milestones (+50) & goals (+150)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className="inline-flex items-center gap-1.5 rounded-full bg-[#2A1952] border border-[#FFD166]/35 px-3.5 py-1.5 text-sm font-bold text-[#FFF9FC] tabular-nums"
              title={`Earned: ${wallet.lifetimeEarned} · Spent: ${wallet.lifetimeSpent}`}
            >
              <Coins className="h-4 w-4 text-[#FFD166]" />
              <span>{wallet.coinBalance} Coins</span>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Bloom Shop"
              className="rounded-full p-1.5 text-[#E8D9FF] hover:bg-[#FFF9FC]/12 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8D9FF]/12 bg-[#160D30]/80 px-5 py-2.5">
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'shop', label: 'Shop', icon: ShoppingBag },
                { id: 'inventory', label: `Inventory (${ownedCatalogItems.length})`, icon: Package },
                { id: 'history', label: `Coin History (${transactions.length})`, icon: History },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setFeedback(null);
                    setConfirmBuyId(null);
                  }}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                    active
                      ? 'bg-[#762BEE] text-[#FFF9FC]'
                      : 'text-[#E8D9FF]/80 hover:bg-[#FFF9FC]/10'
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[#E8D9FF]/70 hidden sm:block">
            Lifetime Earned: <strong className="text-[#FFF9FC]">{wallet.lifetimeEarned}</strong> · Spent:{' '}
            <strong className="text-[#FFF9FC]">{wallet.lifetimeSpent}</strong>
          </p>
        </div>

        {/* Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-4">
          {feedback && (
            <div
              className={cn(
                'rounded-2xl border px-4 py-2.5 text-xs font-medium flex items-center justify-between gap-2',
                feedback.kind === 'success'
                  ? 'border-[#36D399]/35 bg-[#36D399]/14 text-[#A9F4D4]'
                  : 'border-[#FF686B]/40 bg-[#FF686B]/14 text-[#FFB8BA]'
              )}
            >
              <span>{feedback.text}</span>
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="text-current/70 hover:text-current cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {tab === 'shop' && (
            <>
              {/* Category Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {SHOP_CATEGORY_TABS.map((cat) => {
                  const active = category === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      className={cn(
                        'shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer',
                        active
                          ? 'bg-[#FF686B] text-[#FFF9FC]'
                          : 'bg-[#26174B] text-[#E8D9FF] hover:bg-[#332061]'
                      )}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_310px] gap-4 items-start">
                {/* Item Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {filteredShop.map((item) => {
                    const ownedEntry = inventoryById.get(item.id);
                    const isOwned = Boolean(ownedEntry);
                    const isSelected = previewItem?.id === item.id;
                    const isPlaced = placedSet.has(item.id);
                    const canAfford = wallet.coinBalance >= item.priceCoins;

                    return (
                      <div
                        key={item.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => {
                          setPreviewId(item.id);
                          setConfirmBuyId(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setPreviewId(item.id);
                            setConfirmBuyId(null);
                          }
                        }}
                        className={cn(
                          'rounded-2xl border p-3.5 text-left transition-all cursor-pointer flex items-start gap-3',
                          isSelected
                            ? 'border-[#FF9B9E] bg-[#762BEE]/24 shadow-[0_8px_24px_-8px_rgba(118,43,238,0.6)]'
                            : 'border-[#E8D9FF]/16 bg-[#241645]/82 hover:border-[#E8D9FF]/35'
                        )}
                      >
                        <div className="h-16 w-16 shrink-0 rounded-xl bg-[#160D30]/85 border border-[#E8D9FF]/14 p-1.5 flex items-center justify-center overflow-hidden">
                          {item.assetPath ? (
                            <img
                              src={item.assetPath}
                              alt={item.name}
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <RoomObjectGraphic itemId={item.id} className="h-full w-full object-contain" />
                          )}
                        </div>

                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-[#FFF9FC] leading-snug">
                              {item.name}
                            </p>
                            {isOwned ? (
                              <span className="shrink-0 inline-flex items-center gap-0.5 rounded-full bg-[#36D399]/20 px-2 py-0.5 text-[10px] font-bold text-[#9BF0C9]">
                                <Check className="h-2.5 w-2.5" /> Owned
                              </span>
                            ) : (
                              <span
                                className={cn(
                                  'shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums',
                                  canAfford
                                    ? 'bg-[#FFD166]/20 text-[#FFD166]'
                                    : 'bg-[#FF686B]/18 text-[#FFB4B6]'
                                )}
                              >
                                <Coins className="h-2.5 w-2.5" />
                                {item.priceCoins}
                              </span>
                            )}
                          </div>

                          <p className="text-[11px] text-[#E8D9FF]/75 line-clamp-2">
                            {item.description}
                          </p>

                          <div className="pt-1 flex items-center justify-between gap-2">
                            <span className="text-[10px] capitalize text-[#E8D9FF]/60">
                              {item.category.replace('-', ' ')}
                            </span>
                            {isOwned && item.roomPlacement && (
                              <span className="text-[10px] font-semibold text-[#B99BFF]">
                                {isPlaced ? 'Placed in room' : 'Ready to place'}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Right Live Item Preview & Purchase Confirmation */}
                {previewItem && (
                  <div className="sticky top-0 rounded-3xl border border-[#E8D9FF]/20 bg-[#231444]/92 p-4 space-y-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-[#E8D9FF]/75">
                      <span>Item Preview</span>
                      <span className="capitalize">
                        {previewItem.category.replace('-', ' ')}
                      </span>
                    </div>

                    <div className="h-44 w-full rounded-2xl bg-[radial-gradient(circle_at_center,rgba(118,43,238,0.28),rgba(20,11,40,0.92))] border border-[#E8D9FF]/14 p-3 flex items-center justify-center overflow-hidden">
                      {previewItem.assetPath ? (
                        <img
                          src={previewItem.assetPath}
                          alt={previewItem.name}
                          className="h-full w-full object-contain drop-shadow-[0_10px_20px_rgba(16,8,34,0.6)]"
                        />
                      ) : (
                        <RoomObjectGraphic
                          itemId={previewItem.id}
                          className="h-full w-full object-contain"
                        />
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-base font-bold text-[#FFF9FC]">
                        {previewItem.name}
                      </h3>
                      <p className="text-xs leading-relaxed text-[#E8D9FF]/80">
                        {previewItem.description}
                      </p>
                      {previewItem.roomPlacement && (
                        <p className="text-[11px] text-[#FFD9A0]/85 pt-0.5">
                          <Layers className="inline h-3 w-3 mr-1" />
                          {previewItem.roomPlacement.mode === 'upgrade-overlay'
                            ? `Upgrades: ${previewItem.roomPlacement.upgradesTargetLabel}`
                            : 'Movable room item with drag placement'}
                        </p>
                      )}
                    </div>

                    {previewOwned ? (
                      <div className="space-y-2">
                        <div className="rounded-xl bg-[#36D399]/14 border border-[#36D399]/30 px-3 py-2 text-xs font-semibold text-[#9BF0C9] flex items-center gap-1.5">
                          <Check className="h-3.5 w-3.5" />
                          Owned ({previewInv?.acquiredVia ?? 'owned'})
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {previewItem.roomPlacement ? (
                            <Button
                              size="sm"
                              className="w-full"
                              onClick={() => onPlaceInRoom(previewItem.id)}
                            >
                              <Sparkles className="h-3.5 w-3.5" />
                              {placedSet.has(previewItem.id)
                                ? 'Adjust in Room'
                                : 'Place in Room'}
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant={previewInv?.equipped ? 'secondary' : 'primary'}
                              className="w-full"
                              onClick={() =>
                                void onEquipToggle(previewItem, !previewInv?.equipped)
                              }
                            >
                              {previewInv?.equipped ? 'Equipped (Unequip)' : 'Equip Now'}
                            </Button>
                          )}
                        </div>
                      </div>
                    ) : confirmBuyId === previewItem.id ? (
                      <div className="rounded-2xl border border-[#FFD166]/35 bg-[#FFD166]/10 p-3 space-y-2.5">
                        <p className="text-xs font-semibold text-[#FFF9FC]">
                          Confirm spending{' '}
                          <span className="text-[#FFD166]">{previewItem.priceCoins} Bloom Coins</span>{' '}
                          for {previewItem.name}?
                        </p>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="coral"
                            className="flex-1"
                            disabled={processingId === previewItem.id}
                            onClick={() => void handleConfirmPurchase(previewItem)}
                          >
                            {processingId === previewItem.id ? 'Purchasing...' : 'Confirm'}
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => setConfirmBuyId(null)}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {previewShortfall > 0 && (
                          <div className="rounded-xl border border-[#FF686B]/30 bg-[#FF686B]/12 px-3 py-2 text-[11px] text-[#FFB8BA]">
                            Need <strong>{previewShortfall} more coins</strong> — finish habits, focus sessions, journal reflections, or goals to earn them.
                          </div>
                        )}
                        <Button
                          size="md"
                          variant={previewShortfall > 0 ? 'secondary' : 'primary'}
                          className="w-full"
                          onClick={() => {
                            if (previewShortfall > 0) {
                              setFeedback({
                                kind: 'error',
                                text: `Insufficient coins: ${previewItem.name} costs ${previewItem.priceCoins} coins (${wallet.coinBalance} available).`,
                              });
                              return;
                            }
                            setConfirmBuyId(previewItem.id);
                          }}
                        >
                          <Coins className="h-4 w-4 text-[#FFD166]" />
                          Buy for {previewItem.priceCoins} Coins
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )}

          {tab === 'inventory' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ownedCatalogItems.map((item) => {
                const inv = inventoryById.get(item.id)!;
                const isPlaced = placedSet.has(item.id);
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#E8D9FF]/16 bg-[#241645]/85 p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      <div className="h-14 w-14 shrink-0 rounded-xl bg-[#160D30]/85 border border-[#E8D9FF]/14 p-1 flex items-center justify-center">
                        {item.assetPath ? (
                          <img
                            src={item.assetPath}
                            alt={item.name}
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <RoomObjectGraphic itemId={item.id} className="h-full w-full object-contain" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#FFF9FC] truncate">{item.name}</p>
                        <p className="text-[10px] capitalize text-[#E8D9FF]/65">
                          {item.category.replace('-', ' ')} · {inv.acquiredVia}
                        </p>
                        <p className="mt-1 text-[11px] text-[#E8D9FF]/75 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#E8D9FF]/10">
                      {item.roomPlacement ? (
                        <Button
                          size="sm"
                          variant={isPlaced ? 'secondary' : 'primary'}
                          className="w-full"
                          onClick={() => onPlaceInRoom(item.id)}
                        >
                          {isPlaced ? 'Edit Room Position' : 'Place in Room'}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant={inv.equipped ? 'primary' : 'secondary'}
                          className="w-full"
                          onClick={() => void onEquipToggle(item, !inv.equipped)}
                        >
                          {inv.equipped ? (
                            <>
                              <Check className="h-3.5 w-3.5" /> Equipped (Tap to Unequip)
                            </>
                          ) : (
                            'Equip Item'
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'history' && (
            <div className="space-y-2">
              {transactions.length === 0 ? (
                <div className="rounded-2xl border border-[#E8D9FF]/14 bg-[#241645]/75 p-6 text-center text-xs text-[#E8D9FF]/75">
                  No Bloom Coin transactions yet. Complete a habit (+5), save a journal entry (+10), finish a focus block (+15), or reach a milestone (+50) to earn your first coins!
                </div>
              ) : (
                transactions.map((tx) => {
                  const isGain = tx.amount > 0;
                  return (
                    <div
                      key={tx.id}
                      className="rounded-2xl border border-[#E8D9FF]/14 bg-[#241645]/82 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={cn(
                            'flex h-8 w-8 shrink-0 items-center justify-center rounded-xl',
                            tx.revoked
                              ? 'bg-[#E8D9FF]/12 text-[#E8D9FF]/55'
                              : isGain
                                ? 'bg-[#36D399]/18 text-[#9BF0C9]'
                                : 'bg-[#FF686B]/18 text-[#FFB4B6]'
                          )}
                        >
                          {isGain ? (
                            <ArrowDownLeft className="h-4 w-4" />
                          ) : (
                            <ArrowUpRight className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#FFF9FC] truncate">
                            {tx.description || tx.sourceType.replace('_', ' ')}
                            {tx.revoked && (
                              <span className="ml-2 rounded-full bg-[#E8D9FF]/15 px-2 py-0.5 text-[10px] font-medium text-[#E8D9FF]/75">
                                Undone
                              </span>
                            )}
                          </p>
                          <p className="text-[11px] text-[#E8D9FF]/65">
                            {new Date(tx.createdAt).toLocaleString()} · Balance after: {tx.balanceAfter}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          'text-sm font-bold tabular-nums shrink-0',
                          tx.revoked
                            ? 'text-[#E8D9FF]/45 line-through'
                            : isGain
                              ? 'text-[#9BF0C9]'
                              : 'text-[#FFB4B6]'
                        )}
                      >
                        {isGain ? `+${tx.amount}` : tx.amount}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
