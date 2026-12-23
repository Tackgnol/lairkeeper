import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { Portrait } from '@atoms/Portrait/Portrait';
import { Token } from '@atoms/Token/Token';
import type { CharacterHeroProps } from './CharacterHero.models';
import './CharacterHero.styles.css';

/** Party switcher bar and Wicked One portrait/identity header on the character sheet. */
export function CharacterHero({
  campaignId,
  characterId,
  name,
  race,
  callingKey,
  portraitFile,
  raceTokenFile,
  active,
  impulse,
  revelry,
  vileFriend,
  partyCharacters,
  ownCharacterId = null,
}: CharacterHeroProps) {
  const { t } = useTranslation();

  return (
    <>
      <nav className="wo-char-hero__party" aria-label={t('character.partyNav')}>
        {partyCharacters.map((pc) => (
          <Link
            key={pc.id}
            to={
              pc.id === ownCharacterId
                ? `/c/${campaignId}/me`
                : `/c/${campaignId}/characters/${pc.id}`
            }
            className={clsx(
              'wo-btn',
              pc.id === characterId ? 'wo-btn--primary' : 'wo-btn--secondary'
            )}
          >
            {pc.active ? pc.name : t('character.outOfPlayName', { name: pc.name })}
          </Link>
        ))}
      </nav>

      <header className="wo-char-hero__header">
        <Portrait file={portraitFile} alt={name} size="xl" shadow />
        <div className="wo-char-hero__body">
          <h1 className="wo-char-hero__name">{name}</h1>
          {!active ? <p>{t('character.outOfPlay')}</p> : null}
          <div className="wo-char-hero__calling">
            <Token file={raceTokenFile} alt={race} size="sm" />
            <strong>
              {race} {callingKey}
            </strong>
          </div>
          <div className="wo-char-hero__meta">
            <span>
              {t('character.impulseLabel')}:{' '}
              <strong className="wo-char-hero__impulse">{impulse || '—'}</strong>
            </span>
            <span>
              {t('character.revelryLabel')}: <strong>{revelry || '—'}</strong>
            </span>
            <span>
              {t('character.vileFriendLabel')}: <strong>{vileFriend || '—'}</strong>
            </span>
          </div>
        </div>
      </header>
    </>
  );
}
