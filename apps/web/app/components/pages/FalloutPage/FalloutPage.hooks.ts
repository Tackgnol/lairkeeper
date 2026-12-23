import { useFetchers } from 'react-router';

const REVIEW_INTENTS = ['answer-calamity', 'review-blowback'];

/** Tell whether a review change is still being saved, since the server rolls the dice of the saved review. */
export function useIsSavingReview(): boolean {
  return useFetchers().some(({ formData }) =>
    REVIEW_INTENTS.includes(String(formData?.get('intent')))
  );
}
