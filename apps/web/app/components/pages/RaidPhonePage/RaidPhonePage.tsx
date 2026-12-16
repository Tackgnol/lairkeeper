import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { BannerPlate } from '../../molecules/BannerPlate/BannerPlate';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { PhoneTabs } from '../../organisms/PhoneTabs/PhoneTabs';
import { QuietValleyMap } from '../../organisms/QuietValleyMap/QuietValleyMap';
import { RaidVotePlanGrid } from '../../organisms/RaidVotePlanGrid/RaidVotePlanGrid';
import { PhoneShell } from '../../templates/PhoneShell/PhoneShell';
import type { RaidPhonePageProps } from './RaidPhonePage.models';
import { resolveRaidPhoneView } from './RaidPhonePage.utils';
import './RaidPhonePage.styles.css';

/** Mobile player raid vote screen with Quiet Valley pins, 2-col plan grid, loot preview, and lock CTA (WO-072). */
export function RaidPhonePage({
  layout,
  raidId,
  factions,
  plans,
  myVote,
  voteCounts,
  myPortraitFile,
}: RaidPhonePageProps) {
  const { t } = useTranslation();
  const { submitIntent: postIntent } = useIntentSubmit();

  const { selectedFaction, selectedPlan, loot, canVote, blockedMessage } = resolveRaidPhoneView(
    { layout, raidId, factions, plans, myVote },
    { votingDisabled: t('raid.votingDisabled'), noActiveRaid: t('raid.noActiveRaid') }
  );

  useGrimoireMoment({
    screen: 'raid-vote',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: selectedPlan ? { plan: selectedPlan.key } : undefined,
    values: { lootDice: loot.total, tier: layout.dungeonTier },
  });

  const submitVoteIntent = (fields: Record<string, string>) => {
    if (!raidId) {
      throw new Error('Cannot submit a raid vote when no raid is active');
    }
    postIntent({ raidId, ...fields });
  };

  return (
    <PhoneShell
      header={
        <div className="wo-rphone__head">
          <div>
            <h1 className="wo-rphone__title">{t('raid.voteTitle')}</h1>
            <div className="wo-rphone__sub">
              {t('raid.voteProgress', {
                cycle: layout.cycleNumber,
                locked: voteCounts.locked,
                total: voteCounts.total,
              })}
            </div>
          </div>
          <Portrait file={myPortraitFile} alt={layout.displayName} size="sm" />
        </div>
      }
      footer={
        canVote ? (
          <InkButton
            variant={myVote.locked ? 'done' : 'primary'}
            fullWidth
            onPress={() =>
              submitVoteIntent({
                intent: 'lock-vote',
                locked: String(!myVote.locked),
              })
            }
          >
            {myVote.locked ? t('raid.voteLocked') : t('raid.lockVote')}
          </InkButton>
        ) : undefined
      }
      bottomNav={
        <PhoneTabs
          campaignId={layout.campaignId}
          currentPath={`/c/${layout.campaignId}/raid/vote`}
          currentCycleStep={layout.currentCycleStep}
          playersVoteOnRaids={layout.playersVoteOnRaids}
          hasActiveInvasion={layout.hasActiveInvasion}
          pendingDutyRequestId={layout.pendingDutyRequestId}
        />
      }
    >
      {blockedMessage ? (
        <p>{blockedMessage}</p>
      ) : (
        <>
          <section>
            <h2 className="wo-rphone__heading">{t('raid.whereStrike')}</h2>
            <QuietValleyMap
              lairName={layout.campaignName}
              factions={factions}
              selectedFactionId={selectedFaction?.id}
              compact
              onSelectFaction={(factionId) => {
                if (!myVote.locked) {
                  submitVoteIntent({
                    intent: 'cast-vote',
                    targetFactionId: factionId,
                    planKey: selectedPlan?.key ?? 'stealth',
                  });
                }
              }}
            />
            {selectedFaction ? (
              <div className="wo-rphone__banner">
                <BannerPlate
                  alignment={selectedFaction.alignment}
                  tier={selectedFaction.tier}
                  name={selectedFaction.name}
                />
                <p className="wo-subtitle">
                  {t('raid.targetVoteLoot', {
                    votes: selectedFaction.voterPortraits.length,
                    total: voteCounts.total,
                    loot: loot.total,
                  })}
                </p>
              </div>
            ) : null}
          </section>

          <RaidVotePlanGrid
            plans={plans}
            selectedPlanKey={selectedPlan?.key}
            locked={myVote.locked}
            selectedPlanInfoMark={
              selectedPlan ? (
                <GrimoireInfoMark
                  entryKey={`raid-${selectedPlan.key}`}
                  entryTitle={selectedPlan.name}
                />
              ) : undefined
            }
            onSelectPlan={(planKey) =>
              submitVoteIntent({
                intent: 'cast-vote',
                targetFactionId: selectedFaction?.id ?? '',
                planKey,
              })
            }
          />
        </>
      )}
    </PhoneShell>
  );
}
