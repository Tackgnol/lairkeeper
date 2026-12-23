import { cycleStepKeyAt } from '@wo/rules';
import { useTranslation } from 'react-i18next';
import { useIsNarrow } from '~/hooks/useIsNarrow';
import { useGrimoireMoment } from '~/lib/grimoire';
import { BottomDrawer } from '@atoms/BottomDrawer/BottomDrawer';
import { Icon } from '@atoms/Icon/Icon';
import { InkButton } from '@atoms/InkButton/InkButton';
import { CharacterActionsList } from '@organisms/CharacterActionsList/CharacterActionsList';
import { CharacterCondition } from '@organisms/CharacterCondition/CharacterCondition';
import { CharacterGearAndAbilities } from '@organisms/CharacterGearAndAbilities/CharacterGearAndAbilities';
import { CharacterHero } from '@organisms/CharacterHero/CharacterHero';
import { CharacterPlayStatus } from '@organisms/CharacterPlayStatus/CharacterPlayStatus';
import { CharacterProgressPanel } from '@organisms/CharacterProgressPanel/CharacterProgressPanel';
import { GrimoireInfoMark } from '@organisms/GrimoireInfoMark/GrimoireInfoMark';
import { RollPanel } from '@organisms/RollPanel/RollPanel';
import { AppShell } from '@templates/AppShell/AppShell';
import { useCharacterRoll } from './CharacterPage.hooks';
import type { CharacterPageProps } from './CharacterPage.models';
import './CharacterPage.styles.css';

/** Character sheet for any Wicked One (WO-068) and the viewer's own sheet at /me (WO-071); the roll panel sits inline, or in a bottom drawer on narrow screens. */
export function CharacterPage({
  layout,
  canEdit,
  canReturnToPlay,
  character,
  abilities,
  clocks,
  minionPacks,
  partyCharacters,
  lastRoll = null,
  ownSheet = false,
}: CharacterPageProps) {
  const { t } = useTranslation();
  const narrow = useIsNarrow();
  const roll = useCharacterRoll(character, lastRoll, narrow);
  const rollPanelProps = {
    title: roll.selectedAction.actionKey,
    pool: roll.pool,
    formulaNote: roll.formulaNote,
    canSpendHeart: character.hearts > 0,
    spendHeart: roll.spendHeart,
    onSpendHeartChange: roll.setSpendHeart,
    result: roll.activeResult,
    onRoll: roll.handleActionRoll,
  };

  useGrimoireMoment({
    screen: ownSheet ? 'my-sheet' : 'character',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: character.callingKey ? { calling: character.callingKey } : undefined,
  });

  return (
    <AppShell
      layout={layout}
      railSubtitle={character.name}
      currentPath={
        ownSheet
          ? `/c/${layout.campaignId}/me`
          : `/c/${layout.campaignId}/characters/${character.id}`
      }
    >
      <CharacterHero
        campaignId={layout.campaignId}
        characterId={character.id}
        name={character.name}
        race={character.race}
        callingKey={character.callingKey}
        portraitFile={character.portraitFile}
        raceTokenFile={character.raceTokenFile}
        active={character.active}
        impulse={character.impulse}
        revelry={character.revelry}
        vileFriend={character.vileFriend}
        partyCharacters={partyCharacters}
        ownCharacterId={layout.ownCharacterId}
      />

      <div className="wo-char__cols">
        <CharacterCondition
          stress={character.stress}
          feral={character.feral}
          shockedAttribute={character.shockedAttribute}
          bloodied={character.bloodied}
          hearts={character.hearts}
          maxHearts={character.maxHearts}
          gold={character.gold}
          goldCap={character.goldCap}
          canEdit={canEdit}
          onIntent={roll.submitIntent}
          shockInfoMark={
            <GrimoireInfoMark entryKey="harm-shock" entryTitle={t('character.harm')} />
          }
          bloodiedInfoMark={
            <GrimoireInfoMark entryKey="bloodied" entryTitle={t('character.bloodied')} />
          }
        />

        <section className="wo-char__col">
          <CharacterActionsList
            actionRatings={character.actionRatings}
            selectedActionKey={roll.selectedAction.actionKey}
            onSelectAction={(next) => {
              roll.setSelectedAction(next);
              if (narrow && canEdit) {
                roll.openDrawer();
              }
            }}
          />
          {canEdit && !narrow ? (
            <RollPanel {...rollPanelProps} className="wo-char__inline-roll" />
          ) : null}
        </section>

        <section className="wo-char__col wo-char__col--wide">
          <CharacterGearAndAbilities
            abilities={abilities}
            gear={character.gear}
            supply={character.supply}
            canEdit={canEdit}
            onUseSupply={(slotPos) =>
              roll.submitIntent({ intent: 'use-supply', index: String(slotPos) })
            }
          />
          <CharacterProgressPanel
            clocks={clocks}
            wickedXp={character.wickedXp}
            recklessXp={character.recklessXp}
            minionPacks={minionPacks}
            callingState={character.callingState}
            canEdit={canEdit}
            onMarkXp={(track, val) =>
              roll.submitIntent({ intent: 'mark-xp', track, value: String(val) })
            }
          />
        </section>
      </div>

      <CharacterPlayStatus
        key={character.id}
        name={character.name}
        canLeavePlay={canEdit}
        canReturnToPlay={canReturnToPlay}
        onLeavePlay={() => roll.submitIntent({ intent: 'leave-play', characterId: character.id })}
        onReturnToPlay={() =>
          roll.submitIntent({ intent: 'return-to-play', characterId: character.id })
        }
      />

      {canEdit && narrow ? (
        <BottomDrawer
          isOpen={roll.drawerOpen}
          onOpenChange={(open) => {
            if (!open) {
              roll.closeDrawer();
            }
          }}
          ariaLabel={t('character.rollActionAria', { action: roll.selectedAction.actionKey })}
        >
          <div className="wo-char__drawer-close">
            <InkButton
              variant="ghost"
              ariaLabel={t('character.closeRollDrawer')}
              onPress={roll.closeDrawer}
            >
              <Icon name="x-mark" size="lg" />
            </InkButton>
          </div>
          <RollPanel {...rollPanelProps} />
        </BottomDrawer>
      ) : null}
    </AppShell>
  );
}
