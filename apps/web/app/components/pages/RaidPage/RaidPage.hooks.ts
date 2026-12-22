import { zodResolver } from '@hookform/resolvers/zod';
import { computeLootDice } from '@wo/rules';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import {
  resolveRaidFormSchema,
  type ResolveRaidFormInput,
  type ResolveRaidFormValues,
} from '~/lib/route-schemas';

/** Own the resolution form and the loot total it feeds, so every place showing loot agrees. */
export function useRaidResolution(raid: {
  id: string | null;
  dungeonTier: number;
  targetTier: number | null;
  goodLootSources: number;
}) {
  const form = useForm<ResolveRaidFormInput, unknown, ResolveRaidFormValues>({
    resolver: zodResolver(resolveRaidFormSchema),
    defaultValues: { adventurersTakenOut: 0, succeeded: false },
  });
  const { control, reset } = form;
  const adventurersTakenOut = useWatch({ control, name: 'adventurersTakenOut' });

  useEffect(() => {
    if (raid.id === null) {
      reset();
    }
  }, [raid.id, reset]);

  const loot = computeLootDice({
    dungeonTier: raid.dungeonTier,
    targetFactionTier: raid.targetTier,
    goodLootSources: raid.goodLootSources,
    adventurersTakenOut:
      resolveRaidFormSchema.shape.adventurersTakenOut.safeParse(adventurersTakenOut).data ?? 0,
  });

  return { form, loot };
}
