import { DUTY_REQUEST_STATUS, type RollMode } from '@wo/contracts';
import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '~/lib/grimoire';
import { useIntentSubmit } from '~/lib/use-intent-submit';
import { Portrait } from '@atoms/Portrait/Portrait';
import { Token } from '@atoms/Token/Token';
import { DiceFaces } from '@molecules/DiceFaces/DiceFaces';
import { GrimoireInfoMark } from '@organisms/GrimoireInfoMark/GrimoireInfoMark';
import { RollPanel } from '@organisms/RollPanel/RollPanel';
import { AppShell } from '@templates/AppShell/AppShell';
import { useDutyHapticCue } from './DutyPage.hooks';
import type { DutyPageProps } from './DutyPage.models';
import './DutyPage.styles.css';

/** Player invasion duty prompt screen showing the sprung defense, invaders, and RollPanel (WO-073). */
export function DutyPage({ layout, request, invaders }: DutyPageProps) {
  const { t } = useTranslation();
  const { submitIntent } = useIntentSubmit();
  const isPending = request.status === DUTY_REQUEST_STATUS.Pending;
  const isRolled = request.status === DUTY_REQUEST_STATUS.Rolled;
  const isCancelled = request.status === DUTY_REQUEST_STATUS.Cancelled;

  useDutyHapticCue(isPending);

  useGrimoireMoment({
    screen: 'duty',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: { duty: request.featureKind },
    values: { pool: request.pool, tier: request.featureTier },
  });

  const handleRoll = (mode: RollMode) => {
    submitIntent({ intent: 'roll-duty', mode });
  };

  return (
    <AppShell
      layout={{ ...layout, pendingDutyRequestId: isPending ? request.id : layout.pendingDutyRequestId }}
      currentPath={`/c/${layout.campaignId}/duty/${request.id}`}
      measure="narrow"
      header={
        <div className="wo-duty__head">
          <div>
            <h1 className="wo-duty__title">{t('invasion.title')}</h1>
            <div className="wo-duty__room">
              {t('invasion.inRoomBanner', { room: request.roomName })}
            </div>
          </div>
          <div className="wo-duty__invaders">
            {invaders.slice(0, 2).map((inv) => (
              <Portrait key={inv.id} file={inv.figureFile} alt={inv.name} size="md" shadow />
            ))}
          </div>
        </div>
      }
    >
      <section className="wo-duty__card">
        <Token file={request.featureTokenFile} alt={request.featureKind} size="2xl" />
        <div>
          <h2 className="wo-duty__duty-title">{t('invasion.dutyTitle')}</h2>
          <p className="wo-subtitle">
            {t('invasion.dutyFeatureMeta', {
              description: request.featureDescription,
              tier: request.featureTier,
            })}
          </p>
        </div>
      </section>

      {isCancelled ? <p role="status">{t('invasion.dutyCancelled')}</p> : null}
      {isRolled ? (
        <section>
          <h3>{t('invasion.sentToGm')}</h3>
          {request.result ? <DiceFaces result={request.result} /> : null}
          <p className="wo-subtitle">{t('invasion.watchTheTable')}</p>
        </section>
      ) : null}
      {isPending ? (
        <RollPanel
          title={t('invasion.dutyRollTitle', {
            kind: t(`dungeon.kinds.${request.featureKind}`, { defaultValue: request.featureKind }),
          })}
          pool={request.pool}
          poolInfoMark={
            <GrimoireInfoMark
              entryKey={`duty-${request.featureKind}`}
              entryTitle={t(`dungeon.kinds.${request.featureKind}`, {
                defaultValue: request.featureKind,
              })}
            />
          }
          formulaNote={
            request.usedBefore
              ? t('invasion.dutyUsedBeforeFormula', { tier: request.featureTier })
              : t('invasion.dutyFreshFormula', { tier: request.featureTier })
          }
          formulaInfoMark={
            <GrimoireInfoMark entryKey="repeated-defenses" entryTitle="Repeated defenses" />
          }
          onRoll={handleRoll}
          tableConfirmLabel={t('actions.rolledIt')}
        />
      ) : null}
    </AppShell>
  );
}
