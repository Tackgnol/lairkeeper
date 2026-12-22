import { useTranslation } from 'react-i18next';
import { ALL_ACTION_KEYS, MAX_STARTING_ACTION_RATING } from '~/lib/attributes';
import { PipTrack } from '@molecules/PipTrack/PipTrack';
import { RuledList } from '@molecules/RuledList/RuledList';
import { RuledRow } from '@molecules/RuledRow/RuledRow';
import type { BuildActionsStepProps } from './BuildActionsStep.models';
import { countSpentDots } from './BuildActionsStep.utils';
import './BuildActionsStep.styles.css';

/** Step 3 organism of Build a Wicked One: starting action dot allocation across all 9 actions. */
export function BuildActionsStep({
  ratings,
  startingActionDots,
  onRatingChange,
}: BuildActionsStepProps) {
  const { t } = useTranslation();
  const spent = countSpentDots(ratings);

  return (
    <>
      <div>
        <h2>{t('build.actionsTitle')}</h2>
        <p className="wo-subtitle">
          {t('build.actionsHint', { spent, total: startingActionDots })}
        </p>
      </div>
      <RuledList>
        {ALL_ACTION_KEYS.map((key) => (
          <RuledRow key={key}>
            <strong className="wo-build-actions__label">{key}</strong>
            <PipTrack
              label={key}
              max={3}
              value={ratings[key] ?? 0}
              interactive
              onSelect={(nextVal) =>
                onRatingChange(key, Math.min(MAX_STARTING_ACTION_RATING, nextVal))
              }
            />
          </RuledRow>
        ))}
      </RuledList>
    </>
  );
}
