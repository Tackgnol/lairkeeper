import { useTranslation } from 'react-i18next';
import { GrimoireLoadError } from '../../molecules/GrimoireLoadError/GrimoireLoadError';
import type { GrimoireBodyProps } from './GrimoireBody.models';

/** Grimoire body below the search: load error, opening notice, or the current entry. */
export function GrimoireBody({ state, onRetry, children }: GrimoireBodyProps) {
  const { t } = useTranslation('grimoire');

  if (state === 'error') {
    return <GrimoireLoadError onRetry={onRetry} />;
  }
  if (state === 'loading') {
    return <p className="wo-subtitle">{t('opening')}</p>;
  }
  return state === 'entry' ? children : null;
}
