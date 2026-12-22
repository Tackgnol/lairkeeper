import { CYCLE_STEPS, cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { Form, Link } from 'react-router';
import { useGrimoireMoment } from '~/lib/grimoire';
import { CsrfInput } from '@atoms/CsrfInput/CsrfInput';
import { InkButton } from '@atoms/InkButton/InkButton';
import { CycleClocksSection } from '@organisms/CycleClocksSection/CycleClocksSection';
import { CycleDowntimeRoster } from '@organisms/CycleDowntimeRoster/CycleDowntimeRoster';
import { CyclePhaseStrip } from '@organisms/CyclePhaseStrip/CyclePhaseStrip';
import { GmOnly } from '@organisms/GmOnly/GmOnly';
import { AppShell } from '@templates/AppShell/AppShell';
import type { CyclePageProps } from './CyclePage.models';
import { resolvePhaseShortcut } from './CyclePage.utils';
import './CyclePage.styles.css';

/** Cycle of play dashboard with 12-step tracker, downtime roster, recovery log, hoard, clocks, and GM pocketed box (WO-061). */
export function CyclePage({
  layout,
  hoardGold,
  impsTrait,
  impsDowntimeDetail,
  lastRecoverySummary,
  characters,
  clocks,
  masterPlanCompleted,
  masterPlanTotal,
  pocketedCounts,
  lastImpsRoll,
}: CyclePageProps) {
  const { t } = useTranslation();
  const current = CYCLE_STEPS[layout.currentCycleStep] ?? CYCLE_STEPS[0]!;
  const currentPhaseLabel = t(`phases.${current.phase}`);
  const currentStepLabel = t(`steps.${current.stepKey}`);
  const chosenCount = characters.filter((c) => c.downtimeActivity !== null).length;

  useGrimoireMoment({
    screen: 'cycle',
    step: cycleStepKeyAt(layout.currentCycleStep),
    values: { tier: layout.dungeonTier },
  });

  const phaseLink = resolvePhaseShortcut(current.phase, layout.campaignId, {
    openFallout: t('cycle.openPhase', { phase: currentPhaseLabel }),
    openRaid: t('raid.title'),
  });

  return (
    <AppShell
      layout={layout}
      railSubtitle={t('cycle.railSubtitle', {
        cycle: layout.cycleNumber,
        phase: currentPhaseLabel,
      })}
      currentPath={`/c/${layout.campaignId}/cycle`}
    >
      <header className="wo-cycle__head">
        <div>
          <h1>
            {currentPhaseLabel}: {currentStepLabel}
          </h1>
          <p className="wo-subtitle">
            {t('cycle.summaryLine', {
              cycle: layout.cycleNumber,
              chosen: chosenCount,
              total: characters.length,
            })}
          </p>
        </div>

        <div className="wo-cycle__head-actions">
          {phaseLink ? (
            <Link to={phaseLink.href} className="wo-btn wo-btn--secondary">
              {phaseLink.label}
            </Link>
          ) : null}
          <GmOnly>
            <Form method="post">
              <CsrfInput />
              <input type="hidden" name="intent" value="revert-step" />
              <input type="hidden" name="cycleNumber" value={layout.cycleNumber} />
              <input type="hidden" name="step" value={layout.currentCycleStep} />
              <InkButton type="submit" variant="secondary">
                {t('cycle.backStep')}
              </InkButton>
            </Form>
            <Form method="post">
              <CsrfInput />
              <input type="hidden" name="intent" value="advance-step" />
              <input type="hidden" name="cycleNumber" value={layout.cycleNumber} />
              <input type="hidden" name="step" value={layout.currentCycleStep} />
              <InkButton type="submit" variant="primary">
                {t('cycle.finishStep', { step: currentStepLabel })}
              </InkButton>
            </Form>
          </GmOnly>
        </div>
      </header>

      <CyclePhaseStrip
        currentCycleStep={layout.currentCycleStep}
        currentPhaseOrder={current.phaseOrder}
      />

      <div className="wo-cycle__cols">
        <div className="wo-cycle__main">
          <CycleDowntimeRoster
            campaignId={layout.campaignId}
            characters={characters}
            impsTrait={impsTrait}
            impsDowntimeDetail={impsDowntimeDetail}
            lastImpsRoll={lastImpsRoll}
            impsAction={
              <GmOnly>
                <Form method="post">
                  <CsrfInput />
                  <input type="hidden" name="intent" value="roll-imps" />
                  <InkButton type="submit" variant="primary">
                    {t('cycle.rollImps', { tier: layout.dungeonTier })}
                  </InkButton>
                </Form>
              </GmOnly>
            }
          />

          {lastRecoverySummary.length > 0 ? (
            <section className="wo-cycle__recovery">
              <h3>{t('cycle.recoveryTitle')}</h3>
              <p>{lastRecoverySummary.join(' ')}</p>
            </section>
          ) : null}
        </div>

        <aside className="wo-cycle__aside">
          <CycleClocksSection
            hoardGold={hoardGold}
            themeKey={layout.themeKey}
            dungeonTier={layout.dungeonTier}
            masterPlanCompleted={masterPlanCompleted}
            masterPlanTotal={masterPlanTotal}
            clocks={clocks}
          />

          <GmOnly>
            <section className="wo-cycle__pocket">
              <h3>{t('cycle.pocketedTitle')}</h3>
              <p>
                {t('cycle.minorBlowback')}: <strong>{pocketedCounts.minorBlowback}</strong> ·{' '}
                {t('cycle.majorBlowback')}: <strong>{pocketedCounts.majorBlowback}</strong>
              </p>
              <p>
                {t('cycle.minorCalamity')}: <strong>{pocketedCounts.minorCalamity}</strong> ·{' '}
                {t('cycle.majorCalamity')}: <strong>{pocketedCounts.majorCalamity}</strong>
              </p>
              <p className="wo-subtitle">{t('cycle.pocketedHint')}</p>
            </section>
          </GmOnly>
        </aside>
      </div>
    </AppShell>
  );
}
