import { ROLE, type RollMode } from '@wo/contracts';
import { cycleStepKeyAt } from '@wo/rules';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { FALLOUT_KIND, FALLOUT_SEVERITY, type FalloutKind } from '../../../lib/fallout';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { useViewMode } from '../../../lib/view-mode';
import { InkTabs } from '../../molecules/InkTabs/InkTabs';
import { FalloutOutcomePanel } from '../../organisms/FalloutOutcomePanel/FalloutOutcomePanel';
import { FalloutReviewPanel } from '../../organisms/FalloutReviewPanel/FalloutReviewPanel';
import { GmOnly } from '../../organisms/GmOnly/GmOnly';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { RollPanel } from '../../organisms/RollPanel/RollPanel';
import { ShowTableToggle } from '../../organisms/ShowTableToggle/ShowTableToggle';
import { Stage } from '../../organisms/Stage/Stage';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import type { FalloutPageProps } from './FalloutPage.models';
import { defaultFalloutKind, resolveFalloutView } from './FalloutPage.utils';
import './FalloutPage.styles.css';

/** Calamity & Blowback screen with charcoal stage, dungeon review, dual-mode roll panel, and Show-the-table toggle (WO-064). */
export function FalloutPage({
  layout,
  calamity,
  blowback,
  pocketedCounts,
}: FalloutPageProps) {
  const { t } = useTranslation();
  const { effectiveMode } = useViewMode();
  const { submitIntent } = useIntentSubmit();

  const [kind, setKind] = useState<FalloutKind>(() => defaultFalloutKind(layout.currentCycleStep));
  const view = resolveFalloutView(kind, calamity, blowback, pocketedCounts);
  const canEdit = effectiveMode === ROLE.Gm;

  useGrimoireMoment({
    screen: 'fallout',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: { tab: kind },
    values: { pool: view.pool },
  });

  const handleRoll = (mode: RollMode) => {
    submitIntent({
      intent: 'roll-fallout',
      kind,
      pool: String(view.pool),
      mode,
    });
  };

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t(`fallout.${kind}Tab`)}
      currentPath={`/c/${layout.campaignId}/fallout`}
      firstCharacterId={layout.firstCharacterId}
    >
      <header className="wo-fallout__head">
        <InkTabs
          ariaLabel={t('fallout.phaseTabsAria')}
          size="display"
          selectedId={kind}
          onSelect={(id) =>
            setKind(id === FALLOUT_KIND.Blowback ? FALLOUT_KIND.Blowback : FALLOUT_KIND.Calamity)
          }
          tabs={[
            { id: FALLOUT_KIND.Calamity, label: t('fallout.calamityTab') },
            { id: FALLOUT_KIND.Blowback, label: t('fallout.blowbackTab') },
          ]}
        />
        <div className="wo-fallout__head-actions">
          <ShowTableToggle />
          <GmOnly>
            <Link to={`/c/${layout.campaignId}/invasion`} className="wo-btn wo-btn--primary">
              {t('fallout.startInvasion')}
            </Link>
          </GmOnly>
        </div>
      </header>

      <Stage
        figures={view.presentation.figures}
        poolLabel={`${view.pool}d`}
        poolInfoMark={
          <GrimoireInfoMark
            entryKey={kind === FALLOUT_KIND.Calamity ? 'calamity' : 'blowback'}
            entryTitle={t(`fallout.${kind}Tab`)}
          />
        }
        mood={t(`fallout.moods.${kind}.${view.presentation.tier}`)}
        subtitle={
          kind === FALLOUT_KIND.Calamity
            ? t('fallout.calamitySubtitle', { count: view.noCount })
            : t('fallout.blowbackSubtitle', { pool: view.pool })
        }
        enlarged={effectiveMode === ROLE.Table}
      />

      <div className="wo-fallout__cols">
        <div className="wo-fallout__left">
          <FalloutReviewPanel
            kind={kind}
            canEdit={canEdit}
            answers={view.answers}
            blowbackPool={view.pool}
            onToggleCalamityAnswer={(questionKey, checked) =>
              submitIntent({
                intent: 'set-review',
                kind: FALLOUT_KIND.Calamity,
                answersJson: JSON.stringify({ ...view.answers, [questionKey]: checked }),
              })
            }
            onSelectBlowbackTier={(tier) =>
              submitIntent({
                intent: 'set-review',
                kind: FALLOUT_KIND.Blowback,
                reviewTier: String(tier),
              })
            }
          />
        </div>

        <aside className="wo-fallout__right">
          <RollPanel
            title={t('fallout.theRoll')}
            pool={view.pool}
            result={view.activeRecord?.lastRoll ?? null}
            onRoll={handleRoll}
          />

          <GmOnly>
            <FalloutOutcomePanel
              campaignId={layout.campaignId}
              kind={kind}
              severity={view.activeRecord?.severity ?? null}
              randomEntry={view.activeRecord?.randomEntry ?? null}
              minorPocketed={view.minorPocketed}
              majorPocketed={view.majorPocketed}
              onSelectSeverity={(severity) =>
                submitIntent({ intent: 'record-outcome', kind, severity })
              }
              onPocket={() =>
                submitIntent({
                  intent: 'pocket',
                  kind,
                  severity:
                    view.activeRecord?.severity === FALLOUT_SEVERITY.Major
                      ? FALLOUT_SEVERITY.Major
                      : FALLOUT_SEVERITY.Minor,
                })
              }
              onRollRandomTable={() => submitIntent({ intent: 'roll-random-table', kind })}
            />
          </GmOnly>
        </aside>
      </div>
    </DesktopShell>
  );
}
