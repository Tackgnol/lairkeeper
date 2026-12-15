export interface JoinCampaignSummary {
  id: string;
  name: string;
  themeKey: string;
  dungeonTier: number;
  joinCode: string;
}

export interface JoinPageProps {
  campaign: JoinCampaignSummary | null;
  code: string;
}

export type JoinRequestOutcome =
  | { ok: true; campaignId: string }
  | { ok: false; errorKey: string };

export interface JoinFormState {
  displayName: string;
  status: 'idle' | 'submitting';
  errorKey: string | null;
}

export type JoinFormAction =
  | { type: 'set-name'; displayName: string }
  | { type: 'submit-start' }
  | { type: 'submit-error'; errorKey: string };
