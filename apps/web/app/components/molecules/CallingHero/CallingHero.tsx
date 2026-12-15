import { useTranslation } from 'react-i18next';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { CallingHeroProps } from './CallingHero.models';
import './CallingHero.styles.css';

/** Selected calling preview displaying portrait, unique badge, tagline, and core ability. */
export function CallingHero({
  name,
  tagline,
  isUnique,
  coreAbilityName,
  coreAbilityEffect,
  portraitFile,
}: CallingHeroProps) {
  const { t } = useTranslation();

  return (
    <div className="wo-calling-hero">
      <div className="wo-calling-hero__head">
        <Portrait file={portraitFile} alt={name} size="lg" shadow />
        <div>
          {isUnique ? (
            <div className="wo-calling-hero__unique">{t('build.uniqueMonster')}</div>
          ) : null}
          <h2 className="wo-calling-hero__name">{name}</h2>
          <p className="wo-subtitle">{tagline}</p>
        </div>
      </div>
      <p className="wo-calling-hero__core">
        <strong>◆ {coreAbilityName}:</strong> {coreAbilityEffect}
      </p>
    </div>
  );
}
