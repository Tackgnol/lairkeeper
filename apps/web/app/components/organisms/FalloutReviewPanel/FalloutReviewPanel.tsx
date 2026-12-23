import { CALAMITY_QUESTION_KEYS, FALLOUT_KIND, FALLOUT_TIERS } from '@wo/contracts';
import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { CalamityQuestionTick } from '@molecules/CalamityQuestionTick/CalamityQuestionTick';
import { RuledList } from '@molecules/RuledList/RuledList';
import { RuledRow } from '@molecules/RuledRow/RuledRow';
import type { FalloutReviewPanelProps } from './FalloutReviewPanel.models';
import './FalloutReviewPanel.styles.css';

/** Review checklist for Calamity or 3d/2d/1d notice-tier picker for Blowback. */
export function FalloutReviewPanel({
  kind,
  canEdit,
  answers,
  blowbackPool,
  onSelectBlowbackTier,
}: FalloutReviewPanelProps) {
  const { t } = useTranslation();

  if (kind === FALLOUT_KIND.Calamity) {
    return (
      <section>
        <h2>{t('fallout.calamityReview')}</h2>
        <p className="wo-subtitle">{t('fallout.calamityReviewHint')}</p>
        <RuledList>
          {CALAMITY_QUESTION_KEYS.map((key) => (
            <RuledRow key={key}>
              <CalamityQuestionTick
                questionKey={key}
                isNo={answers[key] === true}
                canEdit={canEdit}
              />
            </RuledRow>
          ))}
        </RuledList>
      </section>
    );
  }

  return (
    <section>
      <h2>{t('fallout.blowbackReview')}</h2>
      <RuledList>
        {FALLOUT_TIERS.map((tier) => (
          <Button
            key={tier}
            type="button"
            isDisabled={!canEdit}
            aria-pressed={blowbackPool === tier}
            onPress={() => onSelectBlowbackTier(tier)}
            className={clsx(
              'wo-fallout-review__btn',
              blowbackPool === tier && 'wo-fallout-review__btn--selected'
            )}
          >
            {t(`fallout.blowbackTiers.${tier}`)}
          </Button>
        ))}
      </RuledList>
    </section>
  );
}
