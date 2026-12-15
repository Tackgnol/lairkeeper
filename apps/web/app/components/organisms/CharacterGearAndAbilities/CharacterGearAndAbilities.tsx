import { useTranslation } from 'react-i18next';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Token } from '../../atoms/Token/Token';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { CharacterGearAndAbilitiesProps } from './CharacterGearAndAbilities.models';
import { buildSupplyEntries } from './CharacterGearAndAbilities.utils';
import './CharacterGearAndAbilities.styles.css';

/** Special abilities list, carried gear, and toggleable supply slots for a character sheet. */
export function CharacterGearAndAbilities({
  abilities,
  gear,
  supply,
  canEdit,
  onUseSupply,
}: CharacterGearAndAbilitiesProps) {
  const { t } = useTranslation();
  const supplyEntries = buildSupplyEntries(supply);

  return (
    <>
      <div>
        <h2>{t('character.abilities')}</h2>
        <RuledList>
          {abilities.map((ab) => (
            <RuledRow key={ab.id}>
              <div>
                <strong>
                  {ab.core ? '◆ ' : '● '}
                  {ab.name}
                </strong>
                <div className="wo-subtitle">{ab.effect}</div>
              </div>
            </RuledRow>
          ))}
        </RuledList>
      </div>

      <div>
        <h2>{t('character.gearAndSupply')}</h2>
        <RuledList>
          {gear.map((item) => (
            <RuledRow key={item.name}>
              <div className="wo-char-gear__row">
                {item.tokenFile ? <Token file={item.tokenFile} alt="" size="sm" /> : null}
                <span>{item.name}</span>
              </div>
            </RuledRow>
          ))}
        </RuledList>
        <div className="wo-char-gear__supply">
          {supplyEntries.map((entry) => (
            <InkButton
              key={entry.uid}
              variant={entry.slot.used ? 'dashed' : 'secondary'}
              isDisabled={!canEdit}
              onPress={() => onUseSupply(entry.slotPos)}
            >
              {entry.slot.label
                ? t('character.supplySlot', { label: entry.slot.label })
                : t('character.openSupplySlot')}
              {entry.slot.used ? t('character.usedSuffix') : ''}
            </InkButton>
          ))}
        </div>
      </div>
    </>
  );
}
