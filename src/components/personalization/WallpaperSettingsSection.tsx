import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  BatteryCharging,
  Check,
  ImagePlus,
  Sparkles,
  Sun,
  Trash2,
  Wand2,
} from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import {
  compressCustomWallpaperFile,
  WALLPAPER_CATALOG,
} from '../../services/wallpaperCatalog';
import type {
  WallpaperAnimationIntensity,
  WallpaperPreferences,
  WallpaperRotationMode,
  WallpaperThemeId,
} from '../../types';
import { cn } from '../../utils/cn';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { WallpaperStage } from '../wallpaper/WallpaperStage';

export function WallpaperSettingsSection() {
  const { profile, updateWallpaper, showToast } = useApp();
  const [draft, setDraft] = useState<WallpaperPreferences>(profile.wallpaper);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(profile.wallpaper);
  }, [profile.wallpaper]);

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(profile.wallpaper);

  const handleUploadCustom = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast({ title: 'Choose an image file (JPG, PNG, or WebP)', variant: 'rose' });
      return;
    }

    setUploading(true);
    try {
      const dataUrl = await compressCustomWallpaperFile(file);
      setDraft((prev) => ({
        ...prev,
        activeWallpaperId: 'custom',
        customWallpaperName: file.name,
        customWallpaperUrl: dataUrl,
      }));
      showToast({
        title: 'Custom wallpaper staged',
        description: 'Review the live preview above, then tap Apply.',
        variant: 'sage',
      });
    } catch (err) {
      showToast({
        title: 'Could not load image',
        description: err instanceof Error ? err.message : 'Try a smaller image.',
        variant: 'rose',
      });
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleApply = async () => {
    setSaving(true);
    try {
      await updateWallpaper(draft);
      showToast({
        title: 'Wallpaper applied',
        description: 'Your personal world is saved.',
        variant: 'sage',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setDraft(profile.wallpaper);
    showToast({ title: 'Reverted wallpaper changes', variant: 'neutral' });
  };

  const activePresetName =
    draft.activeWallpaperId === 'custom'
      ? draft.customWallpaperName ?? 'Custom image'
      : WALLPAPER_CATALOG.find((w) => w.id === draft.activeWallpaperId)?.name ?? 'Sunset Dreams';

  return (
    <Card padding="md" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-warm)] pb-4">
        <div className="flex items-center gap-2.5">
          <Sparkles className="h-4.5 w-4.5 text-[#762BEE]" />
          <div>
            <h2 className="font-editorial text-xl font-bold text-[var(--text-strong)]">
              Wallpapers &amp; atmosphere
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Preview anime worlds live before applying to your home and focus views.
            </p>
          </div>
        </div>

        {hasChanges && (
          <span className="rounded-full bg-[var(--coral-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--coral-deep)]">
            Unsaved preview
          </span>
        )}
      </div>

      {/* Live Preview Stage */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span className="font-semibold">Live preview · {activePresetName}</span>
          <span>
            Brightness {Math.round(draft.brightness * 100)}% · Blur {draft.blur}px
          </span>
        </div>

        <WallpaperStage
          preferences={draft}
          context="preview"
          previewWallpaperId={draft.activeWallpaperId}
          customUrlOverride={draft.customWallpaperUrl}
          className="h-48 sm:h-56 w-full rounded-3xl border border-[var(--border-warm)] shadow-[var(--shadow-editorial)]"
        >
          <div className="h-full w-full flex flex-col justify-between p-5 text-[#FFF9FC]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-[#211441]/65 px-3 py-1 text-[11px] font-semibold backdrop-blur-xs border border-[#E8D9FF]/20">
                {activePresetName}
              </span>
              {draft.lowPowerMode && (
                <span className="rounded-full bg-[#FF686B]/85 px-2.5 py-0.5 text-[10px] font-semibold">
                  Low-power active
                </span>
              )}
            </div>
            <div>
              <p className="text-xs text-[#E8D9FF]">Good afternoon, {profile.preferredName}</p>
              <p className="text-base sm:text-lg font-bold">Focus Space Preview</p>
            </div>
          </div>
        </WallpaperStage>
      </div>

      {/* Wallpaper Gallery Grid */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold tracking-wide text-[var(--text-secondary)]">
            Scene gallery
          </span>
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleUploadCustom}
              className="sr-only"
              aria-label="Upload custom wallpaper"
            />
            <Button
              variant="secondary"
              size="sm"
              loading={uploading}
              onClick={() => fileInputRef.current?.click()}
              leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
            >
              Upload custom
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {WALLPAPER_CATALOG.map((scene) => {
            const selected = draft.activeWallpaperId === scene.id;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, activeWallpaperId: scene.id }))
                }
                aria-pressed={selected}
                className={cn(
                  'group relative overflow-hidden rounded-2xl border text-left transition-all cursor-pointer',
                  selected
                    ? 'border-[#762BEE] ring-2 ring-[#762BEE]/45'
                    : 'border-[var(--border-warm)] hover:border-[#762BEE]/45'
                )}
              >
                <div className="relative h-28 w-full overflow-hidden">
                  <img
                    src={scene.imageUrl}
                    alt={scene.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#160D30]/85 via-[#160D30]/20 to-transparent" />
                  {selected && (
                    <span className="absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#762BEE] text-[#FFF9FC] shadow-md">
                      <Check className="h-3.5 w-3.5" />
                    </span>
                  )}
                  <div className="absolute bottom-2.5 left-3 right-3">
                    <p className="text-sm font-bold text-[#FFF9FC]">{scene.name}</p>
                    <p className="text-[11px] text-[#E8D9FF]/90 line-clamp-1">
                      {scene.subtitle}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}

          {draft.customWallpaperUrl && (
            <div
              className={cn(
                'relative overflow-hidden rounded-2xl border transition-all sm:col-span-2',
                draft.activeWallpaperId === 'custom'
                  ? 'border-[#762BEE] ring-2 ring-[#762BEE]/45'
                  : 'border-[var(--border-warm)]'
              )}
            >
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, activeWallpaperId: 'custom' }))
                }
                className="relative h-24 w-full text-left cursor-pointer"
              >
                <img
                  src={draft.customWallpaperUrl}
                  alt="Custom uploaded wallpaper"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#160D30]/85 via-[#160D30]/25 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-12">
                  <p className="text-sm font-bold text-[#FFF9FC]">Custom scene</p>
                  <p className="text-[11px] text-[#E8D9FF] truncate">
                    {draft.customWallpaperName ?? 'Uploaded image (saved on this device)'}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() =>
                  setDraft((prev) => ({
                    ...prev,
                    activeWallpaperId:
                      prev.activeWallpaperId === 'custom'
                        ? 'sunset-dreams'
                        : prev.activeWallpaperId,
                    customWallpaperName: undefined,
                    customWallpaperUrl: undefined,
                  }))
                }
                aria-label="Remove custom wallpaper"
                className="absolute top-2.5 right-2.5 rounded-full bg-[#160D30]/75 p-1.5 text-[#FFF9FC] hover:bg-[#FF686B] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Brightness & Blur Adjustments */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[var(--bg-subtle)]/55 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-strong)]">
            <span className="inline-flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5 text-[#FF686B]" />
              Brightness
            </span>
            <span className="tabular-nums text-[var(--text-secondary)]">
              {Math.round(draft.brightness * 100)}%
            </span>
          </div>
          <input
            type="range"
            min={45}
            max={120}
            value={Math.round(draft.brightness * 100)}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, brightness: Number(e.target.value) / 100 }))
            }
            aria-label="Wallpaper brightness"
            className="w-full accent-[#762BEE] cursor-pointer"
          />
        </div>

        <div className="rounded-2xl bg-[var(--bg-subtle)]/55 p-3.5 space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-strong)]">
            <span className="inline-flex items-center gap-1.5">
              <Wand2 className="h-3.5 w-3.5 text-[#762BEE]" />
              Backdrop blur
            </span>
            <span className="tabular-nums text-[var(--text-secondary)]">{draft.blur}px</span>
          </div>
          <input
            type="range"
            min={0}
            max={14}
            value={draft.blur}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, blur: Number(e.target.value) }))
            }
            aria-label="Wallpaper blur"
            className="w-full accent-[#762BEE] cursor-pointer"
          />
        </div>
      </div>

      {/* Animation Intensity, Focus Wallpaper & Auto-Rotation */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            Animation intensity
          </span>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-[var(--bg-subtle)] p-1">
            {(['off', 'subtle', 'vivid'] as WallpaperAnimationIntensity[]).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() =>
                  setDraft((prev) => ({ ...prev, animationIntensity: level }))
                }
                className={cn(
                  'rounded-lg py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer',
                  draft.animationIntensity === level
                    ? 'bg-[var(--bg-card)] text-[#762BEE] shadow-xs'
                    : 'text-[var(--text-secondary)]'
                )}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="auto-rotate-select"
            className="block text-xs font-semibold text-[var(--text-secondary)]"
          >
            Automatic rotation
          </label>
          <select
            id="auto-rotate-select"
            value={draft.autoRotate}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                autoRotate: e.target.value as WallpaperRotationMode,
              }))
            }
            className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-strong)]"
          >
            <option value="off">Off (stay on chosen scene)</option>
            <option value="hourly">Rotate hourly</option>
            <option value="daily">Rotate daily</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="focus-wallpaper-select"
            className="block text-xs font-semibold text-[var(--text-secondary)]"
          >
            Focus mode scene
          </label>
          <select
            id="focus-wallpaper-select"
            value={draft.focusWallpaperId}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                focusWallpaperId: e.target.value as 'same' | WallpaperThemeId,
              }))
            }
            className="w-full rounded-xl border border-[var(--border-warm)] bg-[var(--bg-card)] px-3 py-2 text-xs font-medium text-[var(--text-strong)]"
          >
            <option value="same">Same as Home scene</option>
            {WALLPAPER_CATALOG.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
            {draft.customWallpaperUrl && <option value="custom">Custom uploaded image</option>}
          </select>
        </div>
      </div>

      {/* Motion & Low-Power Toggles */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] px-3.5 py-2.5 cursor-pointer">
          <div>
            <p className="text-sm font-medium text-[var(--text-strong)]">Ambient motion</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Clouds, rain drops, starlight &amp; fireplace shimmer
            </p>
          </div>
          <input
            type="checkbox"
            checked={draft.motionEnabled}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, motionEnabled: e.target.checked }))
            }
            className="h-4.5 w-4.5 accent-[#762BEE] cursor-pointer"
          />
        </label>

        <label className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-warm)] px-3.5 py-2.5 cursor-pointer">
          <div className="flex items-center gap-2">
            <BatteryCharging className="h-4 w-4 text-[#FF686B]" />
            <div>
              <p className="text-sm font-medium text-[var(--text-strong)]">Low-power mode</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Pauses ambient effects to save battery
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={draft.lowPowerMode}
            onChange={(e) =>
              setDraft((prev) => ({ ...prev, lowPowerMode: e.target.checked }))
            }
            className="h-4.5 w-4.5 accent-[#762BEE] cursor-pointer"
          />
        </label>
      </div>

      {/* Apply / Cancel Action Bar */}
      <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[var(--border-warm)]">
        <Button
          variant="secondary"
          size="sm"
          disabled={!hasChanges || saving}
          onClick={handleCancel}
        >
          Cancel
        </Button>
        <Button
          variant="primary"
          size="sm"
          loading={saving}
          disabled={!hasChanges}
          onClick={handleApply}
        >
          Apply wallpaper
        </Button>
      </div>
    </Card>
  );
}
