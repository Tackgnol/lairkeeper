import { z } from 'zod';

export const DUNGEON_THEME_KEYS = [
  'stronghold',
  'enclave',
  'forge',
  'hideout',
  'temple',
] as const;

export const createCampaignSchema = z.object({
  name: z.string().trim().min(2, 'campaigns.nameRequired').max(80),
  themeKey: z.enum(DUNGEON_THEME_KEYS),
});
