import { cycleStepKeyAt } from '@wo/contracts';
import { clsx } from 'clsx';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { QR_CODE_SIZE } from '../../../lib/sizes';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { TickBox } from '../../atoms/TickBox/TickBox';
import { Token } from '../../atoms/Token/Token';
import { WriteInArea } from '../../atoms/WriteInArea/WriteInArea';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import { GmClocksPanel } from '../../organisms/GmClocksPanel/GmClocksPanel';
import { GmPocketedPanel } from '../../organisms/GmPocketedPanel/GmPocketedPanel';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import type { GmScreenPageProps } from './GmScreenPage.models';
import './GmScreenPage.styles.css';

/** GM-only screen for compels, reminders, pocketed fallout, GM clocks, notes, major invasions, and table-view QR link (WO-067). */
export function GmScreenPage({
  layout,
  sessionNumber,
  characters,
  reminders,
  pocketed,
  gmClocks,
  majorInvasions,
  sessionNote,
  tableUrl,
  tableQrDataUrl,
}: GmScreenPageProps) {
  const { t } = useTranslation();
  const { submitIntent } = useIntentSubmit();

  useGrimoireMoment({
    screen: 'gm',
    step: cycleStepKeyAt(layout.currentCycleStep),
    values: { tier: layout.dungeonTier },
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t('nav.gm')}
      currentPath={`/c/${layout.campaignId}/gm`}
      firstCharacterId={layout.firstCharacterId}
    >
      <header className="wo-gm__head">
        <div>
          <h1>{t('gm.title')}</h1>
          <p className="wo-subtitle">
            {t('gm.subtitle', { session: sessionNumber, cycle: layout.cycleNumber })}
          </p>
        </div>
        <Form method="post">
          <CsrfInput />
          <input type="hidden" name="intent" value="new-session" />
          <InkButton type="submit" variant="secondary">
            {t('gm.newSession')}
          </InkButton>
        </Form>
      </header>

      <div className="wo-gm__cols">
        <div className="wo-gm__left">
          <section>
            <h2>{t('gm.temptThem')}</h2>
            <RuledList>
              {characters.map((ch) => (
                <RuledRow key={ch.id}>
                  <div className="wo-gm__char-identity">
                    <Portrait file={ch.portraitFile} alt={ch.name} size="sm" />
                    <div>
                      <strong>{ch.name}</strong>
                      <div className="wo-subtitle">
                        {t('gm.charStress', {
                          race: ch.race,
                          calling: ch.callingKey,
                          stress: ch.stress,
                        })}
                      </div>
                    </div>
                  </div>
                  <div className="wo-gm__compel-ticks">
                    <TickBox
                      label={t('gm.impulseTick', { value: ch.impulse || '—' })}
                      isSelected={ch.impulseMarked}
                      onChange={(marked) =>
                        submitIntent({
                          intent: 'mark-compel',
                          characterId: ch.id,
                          kind: 'impulse',
                          marked: String(marked),
                        })
                      }
                    />
                    <TickBox
                      label={t('gm.revelryTick', { value: ch.revelry || '—' })}
                      isSelected={ch.revelryMarked}
                      onChange={(marked) =>
                        submitIntent({
                          intent: 'mark-compel',
                          characterId: ch.id,
                          kind: 'revelry',
                          marked: String(marked),
                        })
                      }
                    />
                  </div>
                </RuledRow>
              ))}
            </RuledList>
          </section>

          <section>
            <h2>{t('gm.dontForget')}</h2>
            <div className="wo-gm__reminders">
              {reminders.map((rem) => (
                <TickBox
                  key={rem.key}
                  label={t(`gm.reminders.${rem.key}`)}
                  isSelected={rem.marked}
                  strikeWhenSelected
                  onChange={(marked) =>
                    submitIntent({
                      intent: 'mark-reminder',
                      key: rem.key,
                      marked: String(marked),
                    })
                  }
                />
              ))}
            </div>
          </section>

          <section>
            <h2>{t('gm.notes')}</h2>
            <Form method="post">
              <CsrfInput />
              <input type="hidden" name="intent" value="save-note" />
              <WriteInArea
                name="content"
                rows={4}
                defaultValue={sessionNote}
                aria-label={t('gm.notes')}
                onBlur={(e) => submitIntent({ intent: 'save-note', content: e.target.value })}
              />
            </Form>
          </section>
        </div>

        <aside className="wo-gm__right">
          <GmPocketedPanel
            pocketed={pocketed}
            onToggleSlot={(slotId, nextHeld) =>
              submitIntent({ intent: 'toggle-pocket', slotId, held: String(nextHeld) })
            }
          />

          <GmClocksPanel
            clocks={gmClocks}
            onTickClock={(clockId) => submitIntent({ intent: 'tick-clock', clockId })}
          />

          <section>
            <h2>{t('gm.majorInvasions')}</h2>
            <RuledList>
              {majorInvasions.map((inv) => (
                <RuledRow key={inv.id}>
                  <span className={clsx(inv.status === 'repelled' && 'wo-gm__invasion--repelled')}>
                    {inv.position}. {inv.title}
                  </span>
                  {inv.tokenFile ? <Token file={inv.tokenFile} alt="" size="md" /> : null}
                </RuledRow>
              ))}
            </RuledList>
          </section>

          <section className="wo-gm__qr">
            {tableQrDataUrl ? (
              <img
                src={tableQrDataUrl}
                alt={t('gm.tableQrAlt')}
                width={QR_CODE_SIZE}
                height={QR_CODE_SIZE}
              />
            ) : null}
            <div>
              <h3>{t('gm.tableLinkTitle')}</h3>
              <p className="wo-subtitle">{t('gm.tableLinkDesc')}</p>
              <a href={tableUrl}>{t('gm.openTableView')}</a>
            </div>
          </section>
        </aside>
      </div>
    </DesktopShell>
  );
}
