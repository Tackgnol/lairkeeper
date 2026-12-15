import { useTranslation } from 'react-i18next';
import type { InvasionLogPanelProps } from './InvasionLogPanel.models';
import './InvasionLogPanel.styles.css';

/** Reversed dice-only chronological log of events during an active dungeon invasion. */
export function InvasionLogPanel({ entries }: InvasionLogPanelProps) {
  const { t } = useTranslation();

  return (
    <section>
      <h2>{t('invasion.logTitle')}</h2>
      <ol reversed className="wo-inv-log__list">
        {entries.map((entry) => (
          <li key={entry.id}>
            <span>{entry.text}</span>
            {entry.dice ? (
              <span>
                {' '}
                — [{entry.dice.join(', ')}] ({t('actions.kept', { value: entry.kept })})
              </span>
            ) : null}
          </li>
        ))}
      </ol>
    </section>
  );
}
