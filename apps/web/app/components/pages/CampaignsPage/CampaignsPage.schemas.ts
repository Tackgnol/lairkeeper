import { dungeonThemeKeySchema } from '@wo/contracts';
import { z } from 'zod';

export const createCampaignSchema = z.object({
  name: z.string().trim().min(2, 'campaigns.nameRequired').max(80),
  themeKey: dungeonThemeKeySchema,
});
