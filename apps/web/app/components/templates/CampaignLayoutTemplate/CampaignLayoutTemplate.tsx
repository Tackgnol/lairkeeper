import { ROLE } from '@wo/contracts';
import { useCallback, useMemo, useState } from 'react';
import { GrimoireProvider } from '~/lib/grimoire';
import { IntentErrorProvider } from '~/lib/IntentErrorProvider';
import { ViewModeContext } from '~/lib/view-mode';
import {
  PresenceContext,
  useCampaignStream,
} from '~/realtime/use-campaign-stream';
import type { CampaignLayoutTemplateProps } from './CampaignLayoutTemplate.models';

/** Provides ViewModeContext, GrimoireProvider, and mounts the single campaign SSE stream per WO-042 & WO-053. */
export function CampaignLayoutTemplate({ data, children }: CampaignLayoutTemplateProps) {
  const [isTablePreview, setIsTablePreview] = useState(false);
  const stream = useCampaignStream(data.campaignId, true);

  const toggleTablePreview = useCallback(() => {
    setIsTablePreview((prev) => !prev);
  }, []);

  const viewModeValue = useMemo(
    () => ({
      role: data.role,
      effectiveMode: data.role === ROLE.Gm && isTablePreview ? ROLE.Table : data.role,
      isTablePreview,
      toggleTablePreview,
    }),
    [data.role, isTablePreview, toggleTablePreview]
  );

  return (
    <PresenceContext.Provider value={stream}>
      <ViewModeContext.Provider value={viewModeValue}>
        <GrimoireProvider initialPinned={Boolean(data.grimoirePinned)}>
          <IntentErrorProvider>{children}</IntentErrorProvider>
        </GrimoireProvider>
      </ViewModeContext.Provider>
    </PresenceContext.Provider>
  );
}
