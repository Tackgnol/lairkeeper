import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { RaidPlanRowProps } from './RaidPlanRow.models';
import './RaidPlanRow.styles.css';

/** Selectable raid plan row displaying title, description, and optional player vote portraits. */
export function RaidPlanRow({
  planKey,
  name,
  description,
  selected,
  isDisabled,
  voterPortraits,
  onSelect,
  infoMark,
}: RaidPlanRowProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      <Button
        type="button"
        isDisabled={isDisabled}
        aria-pressed={selected}
        onPress={onSelect}
        className={clsx('wo-plan-row', selected && 'wo-plan-row--selected')}
      >
        <div>
          <div className="wo-plan-row__name">{name}</div>
          <div className="wo-subtitle">{description}</div>
        </div>
        {voterPortraits.length > 0 ? (
          <div className="wo-plan-row__voters">
            {voterPortraits.map((file, pos) => (
              <Portrait key={`${planKey}-v-${pos}-${file}`} file={file} alt="" size="2xs" />
            ))}
          </div>
        ) : null}
      </Button>
      {selected ? infoMark : null}
    </div>
  );
}
