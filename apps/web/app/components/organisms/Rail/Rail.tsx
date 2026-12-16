import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { setPreferredLanguage } from '../../../i18n/config';
import { usePresence } from '../../../realtime/use-campaign-stream';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Token } from '../../atoms/Token/Token';
import type { RailProps } from './Rail.models';
import './Rail.styles.css';

/** Charcoal navigation rail with the six white CC0 chapter icons and language switcher (WO-053). */
export function Rail({
  campaignId,
  campaignName,
  subtitle,
  currentPath,
  showGmLink = true,
  firstCharacterId,
  playerItems,
  className,
}: RailProps) {
  const { t, i18n } = useTranslation();
  const { status, reconnect } = usePresence();

  const characterHref = firstCharacterId
    ? `/c/${campaignId}/characters/${firstCharacterId}`
    : `/c/${campaignId}/me`;

  const items = playerItems ?? [
    {
      href: `/c/${campaignId}/cycle`,
      label: t('nav.cycle'),
      icon: 'nav-cycle.png',
      match: '/cycle',
    },
    {
      href: `/c/${campaignId}/dungeon`,
      label: t('nav.dungeon'),
      icon: 'nav-dungeon.png',
      match: '/dungeon',
    },
    {
      href: characterHref,
      label: t('nav.characters'),
      icon: 'nav-characters.png',
      match: '/characters',
    },
    { href: `/c/${campaignId}/raid`, label: t('nav.raids'), icon: 'nav-raids.png', match: '/raid' },
    {
      href: `/c/${campaignId}/factions`,
      label: t('nav.factions'),
      icon: 'nav-factions.png',
      match: '/factions',
    },
    ...(showGmLink
      ? [{ href: `/c/${campaignId}/gm`, label: t('nav.gm'), icon: 'nav-gm.png', match: '/gm' }]
      : []),
  ];

  const lang = i18n.language.startsWith('pl') ? 'pl' : 'en';

  return (
    <nav className={clsx('wo-rail', 'wo-rail-surface', className)} aria-label="Campaign navigation">
      <div className="wo-rail__brand">
        <p className="wo-rail__title">{campaignName}</p>
        {subtitle ? <p className="wo-rail__sub">{subtitle}</p> : null}
      </div>

      {items.map((item) => {
        const active = currentPath.includes(item.match);
        return (
          <Link
            key={item.href}
            to={item.href}
            aria-current={active ? 'page' : undefined}
            className={clsx(
              'wo-rail__link',
              active && 'wo-rail__link--active',
              'urgent' in item && item.urgent && 'wo-rail__link--urgent'
            )}
          >
            <Token file={item.icon} alt="" size="sm" />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="wo-rail__footer">
        <Link to={`/c/${campaignId}/setup`} className="wo-rail__link">
          <span>{t('nav.setup')}</span>
        </Link>
        <Link to={`/c/${campaignId}/fallout`} className="wo-rail__link">
          <span>
            {t('fallout.calamityTab')} / {t('fallout.blowbackTab')}
          </span>
        </Link>
        <Link to={`/c/${campaignId}/invasion`} className="wo-rail__link">
          <span>{t('nav.invasion')}</span>
        </Link>
        <Link to="/about" className="wo-rail__link">
          <span>{t('nav.about')}</span>
        </Link>

        <div className="wo-rail__lang" role="group" aria-label="Language">
          <InkButton
            variant={lang === 'en' ? 'primary' : 'secondary'}
            onPress={() => setPreferredLanguage('en')}
            className="wo-rail__lang-btn"
          >
            EN
          </InkButton>
          <InkButton
            variant={lang === 'pl' ? 'primary' : 'secondary'}
            onPress={() => setPreferredLanguage('pl')}
            className="wo-rail__lang-btn"
          >
            PL
          </InkButton>
        </div>

        {status === 'rate_limited' ? (
          <div className="wo-rail__status">
            <InkButton variant="primary" onPress={reconnect} fullWidth>
              {t('actions.reconnect')}
            </InkButton>
          </div>
        ) : null}
      </div>
    </nav>
  );
}
