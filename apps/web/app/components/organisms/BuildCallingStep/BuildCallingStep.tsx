import { RadioGroup } from 'react-aria-components';
import { CallingCard } from '../../molecules/CallingCard/CallingCard';
import { CallingHero } from '../../molecules/CallingHero/CallingHero';
import type { BuildCallingStepProps } from './BuildCallingStep.models';
import './BuildCallingStep.styles.css';

/** Step 1 organism of Build a Wicked One: selected calling hero + 4-column calling portrait grid. */
export function BuildCallingStep({ callings, selectedKey, onSelect }: BuildCallingStepProps) {
  const selected = callings.find((c) => c.key === selectedKey) ?? callings[0]!;

  return (
    <div className="wo-calling-step">
      <div className="wo-calling-step__hero">
        <CallingHero
          name={selected.name}
          tagline={selected.tagline}
          isUnique={selected.isUnique}
          coreAbilityName={selected.coreAbilityName}
          coreAbilityEffect={selected.coreAbilityEffect}
          portraitFile={selected.portraitFile}
        />
      </div>

      <RadioGroup
        aria-label="Callings"
        value={selectedKey}
        onChange={onSelect}
        className="wo-calling-grid"
      >
        {callings.map((calling) => (
          <CallingCard
            key={calling.key}
            value={calling.key}
            name={calling.name}
            portraitFile={calling.portraitFile}
          />
        ))}
      </RadioGroup>
    </div>
  );
}
