import { useTranslation } from 'react-i18next';
import { Icon } from '@atoms/Icon/Icon';
import { InkButton } from '@atoms/InkButton/InkButton';
import type { LootDiceCardProps } from './LootDiceCard.models';
import './LootDiceCard.styles.css';

const MAX_GOOD_LOOT_SOURCES = 4;

/** Loot dice summary card with tier bonus breakdown, good-loot stepper, and pillage eligibility note. */
export function LootDiceCard({
  total,
  atOrAboveTierBonus,
  aboveTierBonus,
  adventurersBonus,
  goodLootSources,
  dungeonTier,
  targetTier,
  pillageReady,
  canEdit,
  onGoodLootChange,
  infoMark,
}: LootDiceCardProps) {
  const { t } = useTranslation();
  const pillageNote =
    targetTier > dungeonTier
      ? pillageReady
        ? t('raid.pillageReady')
        : t('raid.pillageNeedsSetup')
      : t('raid.pillageNeedsHigher', { tier: dungeonTier });

  return (
    <section className="wo-loot-card">
      <div className="wo-loot-card__head">
        <h3>
          {t('raid.lootDice')}
          {infoMark}
        </h3>
        <span className="wo-loot-card__total">{total}d</span>
      </div>
      <div className="wo-subtitle">
        {t('raid.lootBreakdown', {
          atOrAbove: atOrAboveTierBonus,
          above: aboveTierBonus,
          adventurers: adventurersBonus,
        })}
      </div>
      <div className="wo-loot-card__row">
        <span>{t('raid.goodLootSources')}</span>
        <div className="wo-loot-card__stepper">
          <InkButton
            variant="secondary"
            isDisabled={!canEdit || goodLootSources <= 0}
            ariaLabel={t('raid.decreaseGoodLoot')}
            onPress={() => onGoodLootChange(goodLootSources - 1)}
          >
            <Icon name="minus" size="sm" />
          </InkButton>
          <strong>{goodLootSources}</strong>
          <InkButton
            variant="secondary"
            isDisabled={!canEdit || goodLootSources >= MAX_GOOD_LOOT_SOURCES}
            ariaLabel={t('raid.increaseGoodLoot')}
            onPress={() => onGoodLootChange(goodLootSources + 1)}
          >
            <Icon name="plus" size="sm" />
          </InkButton>
        </div>
      </div>
      <p className="wo-subtitle wo-loot-card__note">{pillageNote}</p>
    </section>
  );
}
