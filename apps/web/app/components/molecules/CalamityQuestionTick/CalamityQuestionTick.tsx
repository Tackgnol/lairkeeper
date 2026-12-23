import { useTranslation } from 'react-i18next';
import { useIntentSubmit } from '~/lib/use-intent-submit';
import { TickBox } from '@atoms/TickBox/TickBox';
import type { CalamityQuestionTickProps } from './CalamityQuestionTick.models';

/** One dungeon logic question; each saves on its own, so ticking several quickly cancels none of them. */
export function CalamityQuestionTick({ questionKey, isNo, canEdit }: CalamityQuestionTickProps) {
  const { t } = useTranslation();
  const { submitted, submitIntent } = useIntentSubmit();

  return (
    <TickBox
      label={t(`fallout.questions.${questionKey}`)}
      isSelected={submitted ? submitted.get('isNo') === 'true' : isNo}
      isDisabled={!canEdit}
      onChange={(checked) =>
        submitIntent({ intent: 'answer-calamity', questionKey, isNo: String(checked) })
      }
    />
  );
}
