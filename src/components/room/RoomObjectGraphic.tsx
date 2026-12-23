import {
  ROOM_FURNITURE_THUMBS,
  ROOM_PET_ASSETS,
} from '../../services/roomAssetManifest';
import { cn } from '../../utils/cn';

interface RoomObjectGraphicProps {
  itemId: string;
  lampOn?: boolean;
  className?: string;
}

/**
 * Illustrated anime object preview thumbnails matching the unified study room art.
 */
export function RoomObjectGraphic({
  itemId,
  lampOn = true,
  className,
}: RoomObjectGraphicProps) {
  const src =
    itemId === 'item-pet'
      ? ROOM_PET_ASSETS.sitting
      : ROOM_FURNITURE_THUMBS[itemId] ?? ROOM_FURNITURE_THUMBS['item-desk']!;

  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      loading="lazy"
      decoding="async"
      className={cn(
        'h-full w-full rounded-xl object-cover select-none transition-all',
        !lampOn && itemId === 'item-lamp' && 'brightness-75',
        className
      )}
    />
  );
}
