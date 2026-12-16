import { canPillage, computeLootDice } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { BlowbackReviewTable } from '../../molecules/BlowbackReviewTable/BlowbackReviewTable';
import { LootDiceCard } from '../../molecules/LootDiceCard/LootDiceCard';
import { RaidPlanRow } from '../../molecules/RaidPlanRow/RaidPlanRow';
import { RuledList } from '../../molecules/RuledList/RuledList';
import type { RaidPlanSidebarProps } from './RaidPlanSidebar.models';
import './RaidPlanSidebar.styles.css';

/** Plan selector, talk-it-through questions, loot dice calculator, and blowback preview sidebar (WO-063). */
export function RaidPlanSidebar({
  plans,
  selectedPlanKey,
  dungeonTier,
  targetTier,
  goodLootSources,
  setupCompleted,
  showVotes,
  isGm,
  onSelectPlan,
  onGoodLootChange,
  lootInfoMark,
  selectedPlanInfoMark,
}: RaidPlanSidebarProps) {
  const { t } = useTranslation();
  const selectedPlan = plans.find((p) => p.key === selectedPlanKey) ?? plans[0] ?? null;
  const loot = computeLootDice({
    dungeonTier,
    targetFactionTier: targetTier,
    goodLootSources,
    adventurersTakenOut: 0,
  });
  const pillageReady = canPillage(dungeonTier, targetTier, setupCompleted);

  return (
    <aside className="wo-raid-sidebar">
      <section>
        <h2>{t('raid.plan')}</h2>
        <RuledList>
          {plans.map((plan) => (
            <RaidPlanRow
              key={plan.key}
              planKey={plan.key}
              name={plan.name}
              description={plan.desc}
              selected={plan.key === selectedPlan?.key}
              isDisabled={!isGm}
              voterPortraits={showVotes ? plan.voterPortraits : []}
              onSelect={() => onSelectPlan(plan.key)}
              infoMark={plan.key === selectedPlan?.key ? selectedPlanInfoMark : undefined}
            />
          ))}
        </RuledList>
      </section>

      {selectedPlan ? (
        <section>
          <h3>{t('raid.talkItThrough')}</h3>
          <ul className="wo-raid-sidebar__questions">
            {selectedPlan.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <LootDiceCard
        total={loot.total}
        atOrAboveTierBonus={loot.atOrAboveTierBonus}
        aboveTierBonus={loot.aboveTierBonus}
        goodLootSources={goodLootSources}
        dungeonTier={dungeonTier}
        targetTier={targetTier}
        pillageReady={pillageReady}
        canEdit={isGm}
        onGoodLootChange={onGoodLootChange}
        infoMark={lootInfoMark}
      />

      {selectedPlan ? (
        <BlowbackReviewTable
          criterion={selectedPlan.reviewCriterion}
          review={selectedPlan.review}
        />
      ) : null}

      {isGm ? (
        <Form method="post">
          <CsrfInput />
          <input type="hidden" name="intent" value="resolve-raid" />
          <input type="hidden" name="adventurersTakenOut" value="0" />
          <input type="hidden" name="goodLootGrabbed" value={String(goodLootSources)} />
          <InkButton type="submit" variant="secondary" fullWidth>
            {t('raid.resolveWithLoot', { total: loot.total })}
          </InkButton>
        </Form>
      ) : null}
    </aside>
  );
}
