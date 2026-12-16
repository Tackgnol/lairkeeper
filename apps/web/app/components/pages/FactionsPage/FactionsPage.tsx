import { ROLE } from '@wo/contracts';
import { cycleStepKeyAt } from '@wo/rules';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { Die } from '../../atoms/Die/Die';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { FactionAddForm } from '../../organisms/FactionAddForm/FactionAddForm';
import { GmOnly } from '../../organisms/GmOnly/GmOnly';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { QuietValleyMap } from '../../organisms/QuietValleyMap/QuietValleyMap';
import { ShowTableToggle } from '../../organisms/ShowTableToggle/ShowTableToggle';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import type { FactionsPageProps } from './FactionsPage.models';
import './FactionsPage.styles.css';

/** Factions & Quiet Valley map screen with faction table, roll-all action, clocks, and GM-only notes (WO-066). */
export function FactionsPage({ layout, factions }: FactionsPageProps) {
  const { t } = useTranslation();
  const { submitIntent } = useIntentSubmit();
  const [selectedId, setSelectedId] = useState<string>(factions[0]?.id ?? '');
  const [adding, setAdding] = useState(false);

  useGrimoireMoment({
    screen: 'factions',
    step: cycleStepKeyAt(layout.currentCycleStep),
    values: { tier: layout.dungeonTier },
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t('nav.factions')}
      currentPath={`/c/${layout.campaignId}/factions`}
      firstCharacterId={layout.firstCharacterId}
    >
      <header className="wo-factions__head">
        <div>
          <h1>{t('factions.title')}</h1>
          <p className="wo-subtitle">
            {factions.length} factions · your dungeon is tier {layout.dungeonTier}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <ShowTableToggle />
          <GmOnly>
            <InkButton variant="secondary" onPress={() => setAdding((v) => !v)}>
              {t('factions.addFaction')}
            </InkButton>
            <Form method="post" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <CsrfInput />
              <input type="hidden" name="intent" value="roll-all" />
              <InkButton type="submit" variant="primary">
                {t('factions.rollAll')}
              </InkButton>
              <GrimoireInfoMark entryKey="faction-rolls" entryTitle={t('factions.rollAll')} />
            </Form>
          </GmOnly>
        </div>
      </header>

      <GmOnly>
        {adding ? <FactionAddForm onSubmitted={() => setAdding(false)} /> : null}
      </GmOnly>

      <div className="wo-factions__cols">
        <div className="wo-factions__map">
          <QuietValleyMap
            lairName={layout.campaignName}
            factions={factions}
            selectedFactionId={selectedId}
            onSelectFaction={setSelectedId}
          />
        </div>

        <div className="wo-factions__table-col">
          <table className="wo-table">
            <thead>
              <tr>
                <th>Faction</th>
                <th>Tier</th>
                <th>Clock</th>
                <th>Faction roll</th>
              </tr>
            </thead>
            <tbody>
              {factions.map((fac) => {
                const rankLabel =
                  fac.tier > layout.dungeonTier
                    ? t('factions.aboveYou')
                    : fac.tier === layout.dungeonTier
                      ? t('factions.yourEqual')
                      : t('factions.belowYou');
                const selected = fac.id === selectedId;
                return (
                  <tr
                    key={fac.id}
                    style={selected ? { backgroundColor: 'var(--wo-blood-tint)' } : undefined}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                        <span className={`wo-factions__dot wo-factions__dot--${fac.alignment}`}>
                          {fac.tier}
                        </span>
                        <div>
                          <strong style={selected ? { color: 'var(--wo-blood)' } : undefined}>
                            {fac.name}
                          </strong>
                          <div className="wo-subtitle">{fac.stance}</div>
                          <GmOnly>
                            {fac.gmNote ? (
                              <div className="wo-subtitle" style={{ fontStyle: 'italic' }}>
                                {fac.gmNote}
                              </div>
                            ) : null}
                          </GmOnly>
                        </div>
                      </div>
                    </td>
                    <td>
                      <strong>{fac.tier}</strong>
                      <div
                        className="wo-subtitle"
                        style={
                          fac.tier > layout.dungeonTier ? { color: 'var(--wo-blood)' } : undefined
                        }
                      >
                        {rankLabel}
                      </div>
                    </td>
                    <td>
                      {fac.clock ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <InkClock
                            name={fac.clock.name}
                            size={fac.clock.size}
                            filled={fac.clock.filled}
                            diameter="sm"
                            interactive={layout.role === ROLE.Gm}
                            onTick={() =>
                              submitIntent({
                                intent: 'tick-clock',
                                clockId: fac.clock!.id,
                              })
                            }
                          />
                          <div>
                            <strong>{fac.clock.name}</strong>
                            <div className="wo-subtitle">
                              {fac.clock.filled} of {fac.clock.size}
                            </div>
                          </div>
                        </div>
                      ) : null}
                    </td>
                    <td>
                      {fac.lastRollDice && fac.lastRollDice.length > 0 ? (
                        <div>
                          <div style={{ display: 'flex', gap: 4 }}>
                            {fac.lastRollDice
                              .map((val, pos) => ({ uid: `${fac.id}-die-${pos}-${val}`, val, pos }))
                              .map((entry) => (
                                <Die
                                  key={entry.uid}
                                  value={entry.val}
                                  size="sm"
                                  faded={entry.pos !== fac.lastRollKeptIndex}
                                />
                              ))}
                          </div>
                          <div className="wo-subtitle">
                            {fac.lastRollTicks ? `+${fac.lastRollTicks}` : 'no change'}
                          </div>
                        </div>
                      ) : (
                        <span className="wo-subtitle">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </DesktopShell>
  );
}
