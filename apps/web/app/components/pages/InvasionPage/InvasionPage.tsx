import { ROLE, cycleStepKeyAt } from '@wo/contracts';
import { dutyPool } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { useViewMode } from '../../../lib/view-mode';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { DiceFaces } from '../../molecules/DiceFaces/DiceFaces';
import { DungeonMap } from '../../organisms/DungeonMap/DungeonMap';
import { GmOnly } from '../../organisms/GmOnly/GmOnly';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { InvasionDutiesTable } from '../../organisms/InvasionDutiesTable/InvasionDutiesTable';
import { InvasionGmControls } from '../../organisms/InvasionGmControls/InvasionGmControls';
import { InvasionLogPanel } from '../../organisms/InvasionLogPanel/InvasionLogPanel';
import { InvasionPartyList } from '../../organisms/InvasionPartyList/InvasionPartyList';
import { ShowTableToggle } from '../../organisms/ShowTableToggle/ShowTableToggle';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import type { InvasionPageProps } from './InvasionPage.models';
import { deriveInvasionView } from './InvasionPage.utils';
import './InvasionPage.styles.css';

/** Active invasion runner with live map, blood trail, pack awareness, duty table, party hearts, and dice-only log (WO-065). */
export function InvasionPage({
  layout,
  invasion,
  rooms,
  links,
  features,
  packs,
  adventurers,
}: InvasionPageProps) {
  const { t } = useTranslation();
  const { effectiveMode } = useViewMode();
  const { submitIntent } = useIntentSubmit();

  const view = deriveInvasionView({ invasion, rooms, links, features, packs, adventurers });
  const showGmControls = effectiveMode === ROLE.Gm;
  const primaryFeature = view.roomFeatures[0] ?? null;
  const primaryPool = primaryFeature
    ? dutyPool(primaryFeature.tier, primaryFeature.timesUsedThisInvasion)
    : undefined;

  useGrimoireMoment({
    screen: 'invasion',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: primaryFeature ? { duty: primaryFeature.kind } : undefined,
    values: primaryFeature
      ? { pool: primaryPool, tier: primaryFeature.tier }
      : { tier: layout.dungeonTier },
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t('invasion.title')}
      currentPath={`/c/${layout.campaignId}/invasion`}
      firstCharacterId={layout.firstCharacterId}
    >
      <header className="wo-inv__head">
        <div>
          <h1>{t('invasion.title')}</h1>
          <p className="wo-subtitle">{invasion.subtitle || invasion.name}</p>
        </div>

        <div className="wo-inv__head-actions">
          <ShowTableToggle />
          <GmOnly>
            <InvasionGmControls
              active={invasion.active}
              atSanctum={view.atSanctum}
              onPathingRoll={() =>
                submitIntent({ intent: 'pathing-roll', invasionId: invasion.id })
              }
              onEngagementRoll={() =>
                submitIntent({ intent: 'engagement-roll', invasionId: invasion.id })
              }
              onEndInvasion={() => submitIntent({ intent: 'end', invasionId: invasion.id })}
            />
          </GmOnly>
        </div>
      </header>

      <div className="wo-inv__cols">
        <div className="wo-inv__left">
          <DungeonMap
            rooms={view.mapRooms}
            links={links}
            visitedRoomIds={invasion.visitedRoomIds}
            activeInvasionRoomId={invasion.currentRoomId}
            packs={view.mapPacks}
            invaderTokens={view.invaderTokens}
          />

          <GmOnly>
            {invasion.active && view.neighbourRooms.length > 0 ? (
              <div className="wo-inv__moves">
                <strong>{t('invasion.moveTo')}:</strong>
                {view.neighbourRooms.map((nr) => (
                  <InkButton
                    key={nr.id}
                    variant="secondary"
                    onPress={() =>
                      submitIntent({
                        intent: 'move',
                        invasionId: invasion.id,
                        toRoomId: nr.id,
                      })
                    }
                  >
                    {nr.name}
                  </InkButton>
                ))}
              </div>
            ) : null}
          </GmOnly>

          {invasion.engagementRoll ? (
            <div>
              <h3>{t('invasion.engagementRoll')}</h3>
              <DiceFaces result={invasion.engagementRoll} />
            </div>
          ) : null}

          <div className="wo-inv__subgrid">
            <InvasionDutiesTable
              invasionId={invasion.id}
              roomName={view.currentRoom?.name ?? t('invasion.roomFallback')}
              features={view.roomFeatures}
              showGmControls={showGmControls}
              onRequestDuty={(feat, pool) =>
                submitIntent({
                  intent: 'request-duty',
                  invasionId: invasion.id,
                  featureId: feat.id,
                  roomId: feat.roomId,
                  memberId: feat.dutyMemberId!,
                  pool: String(pool),
                })
              }
              onGmRollDuty={(feat, pool) =>
                submitIntent({
                  intent: 'gm-roll-duty',
                  invasionId: invasion.id,
                  featureId: feat.id,
                  pool: String(pool),
                })
              }
              dutyPoolInfoMark={
                primaryFeature ? (
                  <GrimoireInfoMark
                    entryKey={`duty-${primaryFeature.kind}`}
                    entryTitle={t(`dungeon.kinds.${primaryFeature.kind}`, {
                      defaultValue: primaryFeature.kind,
                    })}
                  />
                ) : undefined
              }
            />

            <InvasionLogPanel entries={invasion.log} />
          </div>
        </div>

        <InvasionPartyList
          invasionId={invasion.id}
          adventurers={adventurers}
          frontAdventurerId={view.frontAdventurer?.id ?? null}
          showGmControls={showGmControls}
          onAddSlash={(adventurerId) =>
            submitIntent({
              intent: 'add-slash',
              invasionId: invasion.id,
              adventurerId,
              delta: '1',
            })
          }
        />
      </div>
    </DesktopShell>
  );
}
