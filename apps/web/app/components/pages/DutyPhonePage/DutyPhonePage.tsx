import { DUTY_REQUEST_STATUS, type RollMode } from '@wo/contracts';
import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { Token } from '../../atoms/Token/Token';
import { DiceFaces } from '../../molecules/DiceFaces/DiceFaces';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { PhoneTabs } from '../../organisms/PhoneTabs/PhoneTabs';
import { RollPanel } from '../../organisms/RollPanel/RollPanel';
import { PhoneShell } from '../../templates/PhoneShell/PhoneShell';
import { useDutyHapticCue } from './DutyPhonePage.hooks';
import type { DutyPhonePageProps } from './DutyPhonePage.models';
import './DutyPhonePage.styles.css';

/** Mobile invasion duty prompt screen showing the sprung defense, invaders, and RollPanel (WO-073). */
export function DutyPhonePage({ layout, request, invaders }: DutyPhonePageProps) {
  const { t } = useTranslation();
  const { submitIntent } = useIntentSubmit();
  const isPending = request.status === DUTY_REQUEST_STATUS.Pending;
  const isRolled = request.status === DUTY_REQUEST_STATUS.Rolled;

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
    <PhoneShell
      header={
        <div className="wo-dphone__head">
          <div>
            <h1 className="wo-dphone__title">{t('invasion.title')}</h1>
            <div className="wo-dphone__room">
              {t('invasion.inRoomBanner', { room: request.roomName })}
            </div>
          </div>
          <div className="wo-dphone__invaders">
            {invaders.slice(0, 2).map((inv) => (
              <Portrait
                key={inv.id}
                file={inv.figureFile}
                alt={inv.name}
                size="md"
                shadow
              />
            ))}
          </div>
        </div>
      }
      bottomNav={
        <PhoneTabs
          campaignId={layout.campaignId}
          currentPath={`/c/${layout.campaignId}/duty/${request.id}`}
          currentCycleStep={layout.currentCycleStep}
          playersVoteOnRaids={layout.playersVoteOnRaids}
          hasActiveInvasion={layout.hasActiveInvasion}
          pendingDutyRequestId={isPending ? request.id : null}
        />
      }
    >
      <section className="wo-dphone__card">
        <Token file={request.featureTokenFile} alt={request.featureKind} size="2xl" />
        <div>
          <h2 className="wo-dphone__duty-title">{t('invasion.dutyTitle')}</h2>
          <p className="wo-subtitle">
            {t('invasion.dutyFeatureMeta', {
              description: request.featureDescription,
              tier: request.featureTier,
            })}
          </p>
        </div>
      </section>

      {isRolled ? (
        <section>
          <h3>{t('invasion.sentToGm')}</h3>
          {request.result ? <DiceFaces result={request.result} /> : null}
          <p className="wo-subtitle">{t('invasion.watchTheTable')}</p>
        </section>
      ) : (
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
            request.timesUsedBefore > 0
              ? t('invasion.dutyUsedBeforeFormula', { tier: request.featureTier })
              : t('invasion.dutyFreshFormula', { tier: request.featureTier })
          }
          formulaInfoMark={
            <GrimoireInfoMark entryKey="repeated-defenses" entryTitle="Repeated defenses" />
          }
          onRoll={handleRoll}
          tableConfirmLabel={t('actions.rolledIt')}
        />
      )}
    </PhoneShell>
  );
}
