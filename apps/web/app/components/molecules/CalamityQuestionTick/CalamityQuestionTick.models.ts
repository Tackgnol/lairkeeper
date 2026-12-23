import type { CalamityQuestionKey } from '@wo/contracts';

export interface CalamityQuestionTickProps {
  questionKey: CalamityQuestionKey;
  isNo: boolean;
  canEdit: boolean;
}
