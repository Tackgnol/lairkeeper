import { cycleStepKeyAt } from '@wo/contracts';
import { useTranslation } from 'react-i18next';
import { useGrimoireMoment } from '../../../lib/grimoire';
import { CharacterActionsList } from '../../organisms/CharacterActionsList/CharacterActionsList';
import { CharacterCondition } from '../../organisms/CharacterCondition/CharacterCondition';
import { CharacterGearAndAbilities } from '../../organisms/CharacterGearAndAbilities/CharacterGearAndAbilities';
import { CharacterHero } from '../../organisms/CharacterHero/CharacterHero';
import { CharacterProgressPanel } from '../../organisms/CharacterProgressPanel/CharacterProgressPanel';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { RollPanel } from '../../organisms/RollPanel/RollPanel';
import { DesktopShell } from '../../templates/DesktopShell/DesktopShell';
import { useCharacterRoll } from './CharacterPage.hooks';
import type { CharacterPageProps } from './CharacterPage.models';
import './CharacterPage.styles.css';

/** Desktop character sheet for any Wicked One with full condition tracks, action roll panel, and calling notes (WO-068). */
export function CharacterPage({
  layout,
  canEdit,
  character,
  abilities,
  clocks,
  minionPacks,
  partyCharacters,
  lastRoll = null,
}: CharacterPageProps) {
  const { t } = useTranslation();
  const roll = useCharacterRoll(character, lastRoll);

  useGrimoireMoment({
    screen: 'character',
    step: cycleStepKeyAt(layout.currentCycleStep),
    state: character.callingKey ? { calling: character.callingKey } : undefined,
  });

  return (
    <DesktopShell
      campaignId={layout.campaignId}
      campaignName={layout.campaignName}
      railSubtitle={character.name}
      currentPath={`/c/${layout.campaignId}/characters/${character.id}`}
      firstCharacterId={layout.firstCharacterId}
    >
      <CharacterHero
        campaignId={layout.campaignId}
        characterId={character.id}
        name={character.name}
        race={character.race}
        callingKey={character.callingKey}
        portraitFile={character.portraitFile}
        raceTokenFile={character.raceTokenFile}
        impulse={character.impulse}
        revelry={character.revelry}
        vileFriend={character.vileFriend}
        partyCharacters={partyCharacters}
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
          shockInfoMark={<GrimoireInfoMark entryKey="harm-shock" entryTitle={t('character.harm')} />}
          bloodiedInfoMark={
            <GrimoireInfoMark entryKey="bloodied" entryTitle={t('character.bloodied')} />
          }
        />

        <section className="wo-char__col">
          <CharacterActionsList
            actionRatings={character.actionRatings}
            selectedActionKey={roll.selectedAction.actionKey}
            onSelectAction={roll.setSelectedAction}
          />
          {canEdit ? (
            <RollPanel
              title={roll.selectedAction.actionKey}
              pool={roll.pool}
              formulaNote={roll.formulaNote}
              canSpendHeart={character.hearts > 0}
              spendHeart={roll.spendHeart}
              onSpendHeartChange={roll.setSpendHeart}
              result={roll.activeResult}
              onRoll={roll.handleActionRoll}
            />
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
    </DesktopShell>
  );
}
