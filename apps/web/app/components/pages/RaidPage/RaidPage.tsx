import { ROLE } from '@wo/contracts';
import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { useGrimoireMoment } from '~/lib/grimoire';
import { selectRaidChoices } from '~/lib/raid-choices';
import { useIntentSubmit } from '~/lib/use-intent-submit';
import { CsrfInput } from '@atoms/CsrfInput/CsrfInput';
import { InkButton } from '@atoms/InkButton/InkButton';
import { InkSelect } from '@atoms/InkSelect/InkSelect';
import { BannerPlate } from '@molecules/BannerPlate/BannerPlate';
import { Field } from '@molecules/Field/Field';
import { GmOnly } from '@organisms/GmOnly/GmOnly';
import { GrimoireInfoMark } from '@organisms/GrimoireInfoMark/GrimoireInfoMark';
import { QuietValleyMap } from '@organisms/QuietValleyMap/QuietValleyMap';
import { RaidResolveForm } from '@organisms/RaidResolveForm/RaidResolveForm';
import { RaidPlanSidebar } from '@organisms/RaidPlanSidebar/RaidPlanSidebar';
import { AppShell } from '@templates/AppShell/AppShell';
import { useRaidResolution } from './RaidPage.hooks';
import type { RaidPageProps } from './RaidPage.models';
import { availableRaidKinds } from './RaidPage.utils';
import './RaidPage.styles.css';

/** Plan a raid screen with Quiet Valley map, faction banner, goal/plan selector, talk-it-through prompts, loot dice, and blowback preview (WO-063). */
export function RaidPage({ layout, raid, factions, plans, goals, voteSummary }: RaidPageProps) {
  const { t } = useTranslation();
  const { submitIntent } = useIntentSubmit();
  const { selectedFaction, selectedPlan } = selectRaidChoices({ ...raid, factions, plans });
  const { form, loot } = useRaidResolution({
    id: raid.id,
    dungeonTier: layout.dungeonTier,
    targetTier: selectedFaction?.tier ?? null,
    goodLootSources: raid.goodLootSources,
  });

  useGrimoireMoment({
    screen: 'raid',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: selectedPlan ? { plan: selectedPlan.key } : undefined,
    values: { lootDice: loot.total, tier: layout.dungeonTier },
  });

  const isGm = layout.role === ROLE.Gm;
  const voteSuffix = layout.playersVoteOnRaids
    ? t('raid.votesLockedSuffix', { locked: voteSummary.locked, total: voteSummary.total })
    : '';
  const setOutLabel = t('raid.setOut', {
    plan: selectedPlan?.name ?? t('raid.fallbackPlan'),
    target: selectedFaction?.shortName ?? t('raid.fallbackTarget'),
  });

  return (
    <AppShell
      layout={layout}
      railSubtitle={t('cycle.railSubtitle', {
        cycle: layout.cycleNumber,
        phase: t('phases.raiding'),
      })}
      currentPath={`/c/${layout.campaignId}/raid`}
    >
      <header className="wo-raid__head">
        <div>
          <h1>{t('raid.title')}</h1>
          <p className="wo-subtitle">
            {t('raid.headerSummary', {
              cycle: layout.cycleNumber,
              tier: layout.dungeonTier,
            })}
            {voteSuffix}
          </p>
        </div>

        <GmOnly>
          <Form method="post">
            <CsrfInput />
            <input type="hidden" name="intent" value="set-out" />
            <InkButton type="submit" variant="primary">
              {setOutLabel}
            </InkButton>
          </Form>
        </GmOnly>
      </header>

      <div className="wo-raid__cols">
        <div className="wo-raid__left">
          <QuietValleyMap
            lairName={layout.campaignName}
            factions={factions}
            selectedFactionId={selectedFaction?.id}
            onSelectFaction={(factionId) =>
              isGm && submitIntent({ intent: 'set-target', targetFactionId: factionId })
            }
          />

          <div className="wo-raid__target-row">
            <Field id="raid-kind" label={t('raid.kind')}>
              <InkSelect
                id="raid-kind"
                value={raid.kind}
                isDisabled={!isGm || raid.hasSetOut}
                onValueChange={(kind) => submitIntent({ intent: 'set-kind', kind })}
                options={availableRaidKinds(raid).map((kind) => ({
                  value: kind,
                  label: t(`raid.kinds.${kind}`),
                }))}
              />
            </Field>

            <Field id="raid-goal" label={t('raid.goal')}>
              <InkSelect
                id="raid-goal"
                value={raid.goal}
                isDisabled={!isGm}
                onValueChange={(goal) => submitIntent({ intent: 'set-goal', goal })}
                options={goals.map((g) => ({ value: g, label: g }))}
              />
            </Field>

            {selectedFaction ? (
              <div>
                <div className="wo-subtitle" style={{ marginBottom: 6 }}>
                  {t('raid.target')}
                </div>
                <BannerPlate
                  alignment={selectedFaction.alignment}
                  tier={selectedFaction.tier}
                  name={selectedFaction.name}
                />
                <p className="wo-subtitle">
                  {selectedFaction.stance}
                  {selectedFaction.clockName
                    ? ` · ${selectedFaction.clockName} (${selectedFaction.clockFilled}/${selectedFaction.clockSize})`
                    : ''}
                </p>
              </div>
            ) : null}
          </div>
        </div>

        <RaidPlanSidebar
          plans={plans}
          selectedPlanKey={selectedPlan?.key ?? 'stealth'}
          dungeonTier={layout.dungeonTier}
          targetTier={selectedFaction?.tier ?? 0}
          loot={loot}
          goodLootSources={raid.goodLootSources}
          setupReady={raid.setupReady}
          showVotes={layout.playersVoteOnRaids}
          isGm={isGm}
          onSelectPlan={(planKey) => submitIntent({ intent: 'set-plan', planKey })}
          onGoodLootChange={(next) =>
            submitIntent({ intent: 'set-good-loot', goodLootSources: String(next) })
          }
          resolveForm={
            <RaidResolveForm
              form={form}
              lootTotal={loot.total}
              goodLootSources={raid.goodLootSources}
            />
          }
          lootInfoMark={<GrimoireInfoMark entryKey="loot-dice" entryTitle={t('raid.lootDice')} />}
          selectedPlanInfoMark={
            selectedPlan ? (
              <GrimoireInfoMark
                entryKey={`raid-${selectedPlan.key}`}
                entryTitle={selectedPlan.name}
              />
            ) : undefined
          }
        />
      </div>
    </AppShell>
  );
}
