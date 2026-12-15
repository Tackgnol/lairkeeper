import { useReducer } from 'react';
import { useNavigate } from 'react-router';
import { useCsrfToken } from '../../../lib/csrf';
import type { JoinCampaignSummary } from './JoinPage.models';
import { INITIAL_JOIN_STATE, joinFormReducer, submitJoinRequest } from './JoinPage.utils';

/** Manage join form state machine and POST /api/join submission for JoinPage. */
export function useJoinCampaign(campaign: JoinCampaignSummary | null) {
  const csrfToken = useCsrfToken();
  const navigate = useNavigate();
  const [state, dispatch] = useReducer(joinFormReducer, INITIAL_JOIN_STATE);

  const submit = async () => {
    if (!campaign) {
      return;
    }
    dispatch({ type: 'submit-start' });
    const outcome = await submitJoinRequest({
      joinCode: campaign.joinCode,
      displayName: state.displayName,
      csrfToken,
    });
    if (!outcome.ok) {
      dispatch({ type: 'submit-error', errorKey: outcome.errorKey });
      return;
    }
    void navigate(`/c/${outcome.campaignId}/build`);
  };

  return {
    displayName: state.displayName,
    joining: state.status === 'submitting',
    errorKey: state.errorKey,
    setDisplayName: (displayName: string) => dispatch({ type: 'set-name', displayName }),
    submit,
  };
}
