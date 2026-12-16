import { ROLE } from '@wo/contracts';
import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { useIntentSubmit } from '../../../lib/use-intent-submit';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { TickBox } from '../../atoms/TickBox/TickBox';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import { SetupInviteRoster } from '../../organisms/SetupInviteRoster/SetupInviteRoster';
import { SetupMasterPlan } from '../../organisms/SetupMasterPlan/SetupMasterPlan';
import { SetupThemePicker } from '../../organisms/SetupThemePicker/SetupThemePicker';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import type { SetupPageProps } from './SetupPage.models';
import './SetupPage.styles.css';

/** Campaign setup page for lair name, dungeon theme, master plan, invite code, and live roster (WO-060). */
export function SetupPage({
  layout,
  joinCode,
  playersVoteOnRaids,
  startingActionDots,
  themes,
  masterPlan,
  roster,
}: SetupPageProps) {
  const { t } = useTranslation();
  const { submitIntent } = useIntentSubmit();

  const players = roster.filter((r) => r.role === ROLE.Player);
  const readyCount = players.filter((r) => r.character !== null).length;
  const isGm = layout.role === ROLE.Gm;

  useGrimoireMoment({
    screen: 'setup',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: layout.themeKey ? { theme: layout.themeKey } : undefined,
    values: { tier: layout.dungeonTier },
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={t('nav.setup')}
      currentPath={`/c/${layout.campaignId}/setup`}
      firstCharacterId={layout.firstCharacterId}
    >
      <header className="wo-setup__head">
        <div>
          <h1>{t('setup.title')}</h1>
          <p className="wo-subtitle">{t('setup.subtitle')}</p>
        </div>
        {isGm ? (
          <Form method="post">
            <CsrfInput />
            <input type="hidden" name="intent" value="begin-cycle" />
            <InkButton type="submit" variant="primary">
              {t('setup.beginCycle', { ready: readyCount, total: Math.max(players.length, 1) })}
            </InkButton>
          </Form>
        ) : null}
      </header>

      <div className="wo-setup__cols">
        <div className="wo-setup__left">
          <Form method="post">
            <CsrfInput />
            <input type="hidden" name="intent" value="set-name" />
            <Field id="setup-lair-name" label={t('setup.lairName')}>
              <WriteInLine
                id="setup-lair-name"
                name="name"
                defaultValue={layout.campaignName}
                sizeVariant="display"
                disabled={!isGm}
                onBlur={(e) => {
                  if (isGm && e.target.value.trim() && e.target.value !== layout.campaignName) {
                    submitIntent({ intent: 'set-name', name: e.target.value.trim() });
                  }
                }}
              />
            </Field>
          </Form>

          <SetupThemePicker
            themes={themes}
            selectedThemeKey={layout.themeKey}
            canEdit={isGm}
            onSelectTheme={(themeKey) => submitIntent({ intent: 'set-theme', themeKey })}
          />

          <SetupMasterPlan steps={masterPlan} canEdit={isGm} />

          {isGm ? (
            <section>
              <h2>{t('setup.campaignRules')}</h2>
              <TickBox
                label={t('setup.playersVoteSetting')}
                isSelected={playersVoteOnRaids}
                onChange={(selected) =>
                  submitIntent({
                    intent: 'set-settings',
                    playersVoteOnRaids: String(selected),
                    startingActionDots: String(startingActionDots),
                  })
                }
              />
              <Field id="starting-dots" label={t('setup.startingDotsLabel')}>
                <WriteInLine
                  id="starting-dots"
                  type="number"
                  min={1}
                  max={18}
                  defaultValue={String(startingActionDots)}
                  onBlur={(e) =>
                    submitIntent({
                      intent: 'set-settings',
                      playersVoteOnRaids: String(playersVoteOnRaids),
                      startingActionDots: e.target.value,
                    })
                  }
                />
              </Field>
            </section>
          ) : null}
        </div>

        <aside className="wo-setup__right">
          <SetupInviteRoster
            joinCode={joinCode}
            roster={roster}
            canRotateCode={isGm}
            onRotateCode={() => submitIntent({ intent: 'rotate-code' })}
          />
        </aside>
      </div>
    </DesktopShell>
  );
}
