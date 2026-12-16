import { dutyPool } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { DutyActionsCell } from '../../molecules/DutyActionsCell/DutyActionsCell';
import { DutyDefenseCell } from '../../molecules/DutyDefenseCell/DutyDefenseCell';
import { DutyOwnerCell } from '../../molecules/DutyOwnerCell/DutyOwnerCell';
import type { InvasionDutiesTableProps } from './InvasionDutiesTable.models';

/** Current-room defenses table for Invasion Runner with Ask-to-roll and GM-roll actions. */
export function InvasionDutiesTable({
  roomName,
  features,
  showGmControls,
  onRequestDuty,
  onGmRollDuty,
  dutyPoolInfoMark,
}: InvasionDutiesTableProps) {
  const { t } = useTranslation();

  return (
    <section>
      <h2>
        {roomName}: {t('invasion.dutiesTitle')}
      </h2>
      {features.length === 0 ? (
        <p className="wo-subtitle">{t('dungeon.noDefenses')}</p>
      ) : (
        <table className="wo-table">
          <thead>
            <tr>
              <th>{t('invasion.columns.defense')}</th>
              <th>{t('invasion.columns.tier')}</th>
              <th>{t('invasion.columns.rolledBy')}</th>
              <th>
                {t('invasion.columns.roll')}
                {dutyPoolInfoMark}
              </th>
            </tr>
          </thead>
          <tbody>
            {features.map((feat) => {
              const pool = dutyPool(feat.tier, feat.timesUsedThisInvasion);
              return (
                <tr key={feat.id}>
                  <td>
                    <DutyDefenseCell
                      tokenFile={feat.tokenFile}
                      kind={feat.kind}
                      description={feat.description}
                      usedBefore={feat.timesUsedThisInvasion > 0}
                    />
                  </td>
                  <td>{feat.tier}</td>
                  <td>
                    <DutyOwnerCell
                      portraitFile={feat.dutyOwnerPortrait}
                      ownerName={feat.dutyOwnerName}
                    />
                  </td>
                  <td>
                    {showGmControls ? (
                      <DutyActionsCell
                        pool={pool}
                        canAskPlayer={Boolean(feat.dutyMemberId)}
                        onRequestDuty={() => onRequestDuty(feat, pool)}
                        onGmRollDuty={() => onGmRollDuty(feat, pool)}
                      />
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </section>
  );
}
