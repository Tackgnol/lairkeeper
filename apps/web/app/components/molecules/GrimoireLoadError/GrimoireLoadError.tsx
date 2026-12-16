import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { GrimoireLoadErrorProps } from './GrimoireLoadError.models';
import './GrimoireLoadError.styles.css';

/** Accessible error alert with retry action shown when loading a Grimoire locale fails. */
export function GrimoireLoadError({ onRetry }: GrimoireLoadErrorProps) {
  const { t } = useTranslation('grimoire');

  return (
    <div role="alert" className="wo-grim-load-error">
      <p className="wo-grim-load-error__text">{t('loadError')}</p>
      <InkButton variant="secondary" seedKey="grimoire-retry" onPress={onRetry}>
        {t('retry')}
      </InkButton>
    </div>
  );
}
