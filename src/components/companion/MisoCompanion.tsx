import { AnimeCompanion, type AnimeCompanionProps } from './AnimeCompanion';

/**
 * Compatibility export preserving existing companion imports across LockScreen,
 * PinDialogModal, OfflinePage, etc., while rendering the redesigned AnimeCompanion.
 */
export function MisoCompanion(props: AnimeCompanionProps) {
  return <AnimeCompanion {...props} />;
}
