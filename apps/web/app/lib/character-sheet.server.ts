import { ROLE } from '@wo/contracts';
import { getCharacterSheet } from '@wo/db';
import { applyGrants } from '@wo/rules';
import type { getAppContext, getCampaignAccess } from '~/context';
import type { PlayIntent } from './character-sheet';

/** Load a character sheet with grant-derived limits and what this viewer may do with it; null when missing. */
export async function loadCharacterSheet(
  app: ReturnType<typeof getAppContext>,
  access: ReturnType<typeof getCampaignAccess>,
  campaignId: string,
  characterId: string
) {
  const sheet = await getCharacterSheet(app.db, campaignId, characterId);
  if (!sheet) {
    return null;
  }

  const limits = applyGrants(
    sheet.character.callingKey,
    sheet.abilities.map((a) => ({ key: a.abilityKey }))
  );
  const isGm = access.role === ROLE.Gm;
  const { active, memberId } = sheet.character;
  const canEdit = active && (isGm || access.memberId === memberId);

  let playIntent: PlayIntent | null = null;
  if (canEdit) {
    playIntent = 'leave-play';
  } else if (isGm) {
    playIntent = 'return-to-play';
  }

  return {
    canEdit,
    playIntent,
    character: {
      ...sheet.character,
      maxHearts: limits.maxHearts,
      goldCap: limits.goldCap,
    },
    abilities: sheet.abilities,
    clocks: sheet.clocks,
    minionPacks: sheet.minionPacks,
    partyCharacters: sheet.partyCharacters,
  };
}
