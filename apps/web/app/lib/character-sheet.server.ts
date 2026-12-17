import { ROLE } from '@wo/contracts';
import { getCharacterSheet } from '@wo/db';
import { applyGrants } from '@wo/rules';
import type { getAppContext, getCampaignAccess } from '../context';

/** Load a character sheet with grant-derived limits and whether this viewer may edit it; null when missing. */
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
  const canEdit = access.role === ROLE.Gm || access.memberId === sheet.character.memberId;

  return {
    canEdit,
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
