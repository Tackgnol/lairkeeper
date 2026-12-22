import type { UseFormReturn } from 'react-hook-form';
import type { ResolveRaidFormInput, ResolveRaidFormValues } from '~/lib/route-schemas';

export interface RaidResolveFormProps {
  form: UseFormReturn<ResolveRaidFormInput, unknown, ResolveRaidFormValues>;
  lootTotal: number;
  goodLootSources: number;
}
