import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { setPreferredLanguage } from '../../../i18n/config';
import { usePresence } from '../../../realtime/use-campaign-stream';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Token } from '../../atoms/Token/Token';
import type { RailProps } from './Rail.models';
import './Rail.styles.css';

/** Charcoal navigation rail rendering the given chapter and footer links plus the language switcher (WO-053). */
export function Rail({
  campaignName,
  subtitle,
  currentPath,
  items,
  footerItems,
  className,
}: RailProps) {
  const { t, i18n } = useTranslation();
  const { status, reconnect } = usePresence();

  const lang = i18n.language.startsWith('pl') ? 'pl' : 'en';

  return (
    <nav className={clsx('wo-rail', 'wo-rail-surface', className)} aria-label="Campaign navigation">
      <div className="wo-rail__brand">
        <p className="wo-rail__title">{campaignName}</p>
        {subtitle ? <p className="wo-rail__sub">{subtitle}</p> : null}
      </div>

      {items.map((item) => {
        const active = item.match ? currentPath.includes(item.match) : false;
        return (
          <Link
            key={item.href}
            to={item.href}
            aria-current={active ? 'page' : undefined}
            className={clsx(
              'wo-rail__link',
              active && 'wo-rail__link--active',
              item.urgent && 'wo-rail__link--urgent'
            )}
          >
            {item.icon ? <Token file={item.icon} alt="" size="sm" /> : null}
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="wo-rail__footer">
        {footerItems.map((item) => (
          <Link key={item.href} to={item.href} className="wo-rail__link">
            <span>{item.label}</span>
          </Link>
        ))}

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
