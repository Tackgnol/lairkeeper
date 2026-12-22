import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '~/lib/grimoire';
import { useIntentSubmit } from '~/lib/use-intent-submit';
import { InkButton } from '@atoms/InkButton/InkButton';
import { Portrait } from '@atoms/Portrait/Portrait';
import { BannerPlate } from '@molecules/BannerPlate/BannerPlate';
import { GrimoireInfoMark } from '@organisms/GrimoireInfoMark/GrimoireInfoMark';
import { QuietValleyMap } from '@organisms/QuietValleyMap/QuietValleyMap';
import { RaidVotePlanGrid } from '@organisms/RaidVotePlanGrid/RaidVotePlanGrid';
import { AppShell } from '@templates/AppShell/AppShell';
import type { RaidVotePageProps } from './RaidVotePage.models';
import { resolveRaidVoteView } from './RaidVotePage.utils';
import './RaidVotePage.styles.css';

/** Player raid vote screen with Quiet Valley pins, 2-col plan grid, loot preview, and lock CTA (WO-072). */
export function RaidVotePage({
  layout,
  factions,
  plans,
  myVote,
  voteCounts,
  myPortraitFile,
}: RaidVotePageProps) {
  const { t } = useTranslation();
  const { submitIntent, state } = useIntentSubmit();
  const canVote = layout.playersVoteOnRaids;
  const { selectedFaction, selectedPlan, loot } = resolveRaidVoteView({
    layout,
    factions,
    plans,
    myVote,
  });

  useGrimoireMoment({
    screen: 'raid-vote',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: selectedPlan ? { plan: selectedPlan.key } : undefined,
    values: { lootDice: loot.total, tier: layout.dungeonTier },
  });

  return (
    <AppShell
      layout={layout}
      currentPath={`/c/${layout.campaignId}/raid/vote`}
      measure="narrow"
      header={
        <div className="wo-raidvote__head">
          <div>
            <h1 className="wo-raidvote__title">{t('raid.voteTitle')}</h1>
            <div className="wo-raidvote__sub">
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
            onPress={() => {
              // Locking saves what is on screen, so wait until the last vote has come back.
              if (state !== 'idle') {
                return;
              }
              submitIntent(
                myVote.locked
                  ? { intent: 'unlock-vote' }
                  : {
                      intent: 'lock-vote',
                      targetFactionId: selectedFaction?.id ?? '',
                      planKey: selectedPlan?.key ?? '',
                    }
              );
            }}
          >
            {myVote.locked ? t('raid.voteLocked') : t('raid.lockVote')}
          </InkButton>
        ) : undefined
      }
    >
      {!canVote ? (
        <p>{t('raid.votingDisabled')}</p>
      ) : (
        <>
          <section>
            <h2 className="wo-raidvote__heading">{t('raid.whereStrike')}</h2>
            <QuietValleyMap
              lairName={layout.campaignName}
              factions={factions}
              selectedFactionId={selectedFaction?.id}
              compact
              onSelectFaction={(factionId) => {
                if (!myVote.locked) {
                  submitIntent({
                    intent: 'cast-vote',
                    targetFactionId: factionId,
                    planKey: selectedPlan?.key ?? 'stealth',
                  });
                }
              }}
            />
            {selectedFaction ? (
              <div className="wo-raidvote__banner">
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
              submitIntent({
                intent: 'cast-vote',
                targetFactionId: selectedFaction?.id ?? '',
                planKey,
              })
            }
          />
        </>
      )}
    </AppShell>
  );
}
