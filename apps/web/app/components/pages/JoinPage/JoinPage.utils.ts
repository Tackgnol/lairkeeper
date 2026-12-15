import { fetchWithSafeRetry } from '../../../lib/fetch-client';
import type { JoinFormAction, JoinFormState, JoinRequestOutcome } from './JoinPage.models';

export const INITIAL_JOIN_STATE: JoinFormState = {
  displayName: '',
  status: 'idle',
  errorKey: null,
};

/** Pure state machine reducer for JoinPage display name, loading state, and error key. */
export function joinFormReducer(state: JoinFormState, action: JoinFormAction): JoinFormState {
  switch (action.type) {
    case 'set-name':
      return { ...state, displayName: action.displayName };
    case 'submit-start':
      return { ...state, status: 'submitting', errorKey: null };
    case 'submit-error':
      return { ...state, status: 'idle', errorKey: action.errorKey };
  }
}

/** Submit a campaign join request to POST /api/join and return a typed outcome. */
export async function submitJoinRequest(input: {
  joinCode: string;
  displayName: string;
  csrfToken: string;
}): Promise<JoinRequestOutcome> {
  try {
    const response = await fetchWithSafeRetry('/api/join', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-csrf-token': input.csrfToken,
      },
      body: JSON.stringify({
        code: input.joinCode,
        displayName: input.displayName.trim() || 'Wicked One',
      }),
    });
    if (response.status === 429) {
      return { ok: false, errorKey: 'join.rateLimited' };
    }
    if (!response.ok) {
      return { ok: false, errorKey: 'join.failed' };
    }
    const payload = (await response.json()) as { campaignId: string };
    return { ok: true, campaignId: payload.campaignId };
  } catch {
    return { ok: false, errorKey: 'join.networkError' };
  }
}
