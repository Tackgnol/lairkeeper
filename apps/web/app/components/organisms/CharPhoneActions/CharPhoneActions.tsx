import { Button } from 'react-aria-components';
import { ATTRIBUTE_GROUPS } from '../../../lib/attributes';
import { Icon } from '../../atoms/Icon/Icon';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import type { CharPhoneActionsProps } from './CharPhoneActions.models';
import './CharPhoneActions.styles.css';

/** Grouped mobile action-rating list; tapping any action opens the slide-up RollPanel drawer. */
export function CharPhoneActions({ actionRatings, onSelectAction }: CharPhoneActionsProps) {
  return (
    <>
      {ATTRIBUTE_GROUPS.map((group) => (
        <section key={group.key}>
          <h2 className="wo-charphone-actions__heading">{group.label}</h2>
          {group.actions.map((actKey) => (
            <Button
              key={actKey}
              type="button"
              onPress={() => onSelectAction({ actionKey: actKey, attributeKey: group.key })}
              className="wo-charphone-actions__btn"
            >
              <strong className="wo-charphone-actions__name">{actKey}</strong>
              <span className="wo-charphone-actions__meta">
                <PipTrack label={actKey} max={3} value={actionRatings[actKey] ?? 0} size="sm" />
                <Icon name="chevron-right" size="md" />
              </span>
            </Button>
          ))}
        </section>
      ))}
    </>
  );
}
