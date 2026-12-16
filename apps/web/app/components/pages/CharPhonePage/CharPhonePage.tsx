import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { BottomDrawer } from '../../atoms/BottomDrawer/BottomDrawer';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { CharPhoneActions } from '../../organisms/CharPhoneActions/CharPhoneActions';
import { CharPhoneDetails } from '../../organisms/CharPhoneDetails/CharPhoneDetails';
import { CharPhoneHeader } from '../../organisms/CharPhoneHeader/CharPhoneHeader';
import { CharPhoneStatus } from '../../organisms/CharPhoneStatus/CharPhoneStatus';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { PhoneTabs } from '../../organisms/PhoneTabs/PhoneTabs';
import { RollPanel } from '../../organisms/RollPanel/RollPanel';
import { PhoneShell } from '../../templates/PhoneShell/PhoneShell';
import { useCharPhoneRoll } from './CharPhonePage.hooks';
import type { CharPhonePageProps } from './CharPhonePage.models';
import './CharPhonePage.styles.css';

/** Player phone character sheet with gold coins, stress controls, shock banner, and slide-up RollPanel drawer (WO-071). */
export function CharPhonePage({ layout, character, abilities }: CharPhonePageProps) {
  const { t } = useTranslation();
  const roll = useCharPhoneRoll(character);
  const { activeRoll } = roll;

  useGrimoireMoment({
    screen: 'my-sheet',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: character.callingKey ? { calling: character.callingKey } : undefined,
  });

  return (
    <PhoneShell
      header={
        <CharPhoneHeader
          name={character.name}
          race={character.race}
          callingKey={character.callingKey}
          impulse={character.impulse}
          portraitFile={character.portraitFile}
          gold={character.gold}
          goldCap={character.goldCap}
        />
      }
      bottomNav={
        <PhoneTabs
          campaignId={layout.campaignId}
          currentPath={`/c/${layout.campaignId}/me`}
          currentCycleStep={layout.currentCycleStep}
          playersVoteOnRaids={layout.playersVoteOnRaids}
          hasActiveInvasion={layout.hasActiveInvasion}
          pendingDutyRequestId={layout.pendingDutyRequestId}
        />
      }
    >
      <CharPhoneStatus
        stress={character.stress}
        hearts={character.hearts}
        maxHearts={character.maxHearts}
        shockedAttribute={character.shockedAttribute}
        bloodied={character.bloodied}
        shockInfoMark={<GrimoireInfoMark entryKey="harm-shock" entryTitle={t('character.harm')} />}
        bloodiedInfoMark={
          <GrimoireInfoMark entryKey="bloodied" entryTitle={t('character.bloodied')} />
        }
        onAdjustStress={(delta) => roll.submitIntent({ intent: 'set-stress', delta: String(delta) })}
        onToggleHeart={(hearts) =>
          roll.submitIntent({ intent: 'toggle-heart', hearts: String(hearts) })
        }
      />

      <CharPhoneActions
        actionRatings={character.actionRatings}
        onSelectAction={roll.openRoll}
      />

      <CharPhoneDetails
        abilities={abilities}
        wickedXp={character.wickedXp}
        recklessXp={character.recklessXp}
      />

      <BottomDrawer
        isOpen={activeRoll !== null}
        onOpenChange={(open) => {
          if (!open) {
            roll.closeRoll();
          }
        }}
        ariaLabel={
          activeRoll
            ? t('character.rollActionAria', { action: activeRoll.actionKey })
            : t('character.rollDrawerAria')
        }
      >
        {activeRoll ? (
          <>
            <div className="wo-charphone__drawer-close">
              <InkButton
                variant="ghost"
                ariaLabel={t('character.closeRollDrawer')}
                onPress={roll.closeRoll}
              >
                <Icon name="x-mark" size="lg" />
              </InkButton>
            </div>
            <RollPanel
              title={activeRoll.actionKey}
              pool={activeRoll.pool}
              formulaNote={activeRoll.formulaNote}
              canSpendHeart={character.hearts > 0}
              spendHeart={roll.spendHeart}
              onSpendHeartChange={roll.setSpendHeart}
              result={roll.result}
              onRoll={roll.handleRoll}
            />
          </>
        ) : null}
      </BottomDrawer>
    </PhoneShell>
  );
}
