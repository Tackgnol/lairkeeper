import { clsx } from 'clsx';
import { Button } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { TickBox } from '../../atoms/TickBox/TickBox';
import { Token } from '../../atoms/Token/Token';
import { DarkHeartTrack } from '../../molecules/DarkHeartTrack/DarkHeartTrack';
import type { CharacterConditionProps } from './CharacterCondition.models';
import './CharacterCondition.styles.css';

/** Condition column organism for stress clock, feral alert, shock chips, bloodied, dark hearts, and gold. */
export function CharacterCondition({
  stress,
  feral,
  shockedAttribute,
  bloodied,
  hearts,
  maxHearts,
  gold,
  goldCap,
  canEdit,
  onIntent,
  shockInfoMark,
  bloodiedInfoMark,
}: CharacterConditionProps) {
  const { t } = useTranslation();

  return (
    <section className="wo-char__col">
      <h2>{t('character.stress')}</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
        <InkClock name="Stress" size={6} filled={stress} diameter="xl" />
        <div>
          <strong>{stress} of 6</strong>
          {canEdit ? (
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              <InkButton
                variant="secondary"
                ariaLabel="Decrease stress"
                isDisabled={stress <= 0}
                onPress={() => onIntent({ intent: 'set-stress', delta: '-1' })}
              >
                <Icon name="minus" size="md" />
              </InkButton>
              <InkButton
                variant="secondary"
                ariaLabel="Increase stress"
                isDisabled={stress >= 6}
                onPress={() => onIntent({ intent: 'set-stress', delta: '1' })}
              >
                <Icon name="plus" size="md" />
              </InkButton>
            </div>
          ) : null}
        </div>
      </div>

      {feral ? (
        <div role="alert" className="wo-char__feral">
          {t('character.feralWarning')}
        </div>
      ) : null}

      <div>
        <h3>
          {t('character.harm')}
          {shockInfoMark}
        </h3>
        <div className="wo-char__shock-chips">
          {(['brains', 'muscles', 'guts'] as const).map((attr) => {
            const shocked = shockedAttribute === attr;
            return (
              <Button
                key={attr}
                type="button"
                isDisabled={!canEdit}
                aria-pressed={shocked}
                onPress={() => onIntent({ intent: 'set-shock', attribute: shocked ? '' : attr })}
                className={clsx('wo-char__chip', shocked && 'wo-char__chip--shocked')}
              >
                {attr}
                {shocked ? ' shocked' : ''}
              </Button>
            );
          })}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <TickBox
            label={t('character.bloodied')}
            isSelected={bloodied}
            isDisabled={!canEdit}
            onChange={(checked) =>
              onIntent({ intent: 'toggle-bloodied', bloodied: String(checked) })
            }
          />
          {bloodiedInfoMark}
        </div>
      </div>

      <div>
        <h3>{t('character.darkHearts')}</h3>
        <DarkHeartTrack
          label="Dark hearts"
          maxHearts={maxHearts}
          filledHearts={hearts}
          heartSize="lg"
          interactive={canEdit}
          onToggleHeart={(idx) =>
            onIntent({
              intent: 'toggle-heart',
              hearts: String(idx + 1 === hearts ? idx : idx + 1),
            })
          }
        />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Token file="tok-hoard.png" alt="Gold" size="lg" />
        <div>
          <strong>
            {gold} of {goldCap} gold
          </strong>
          <div className="wo-subtitle">Overflow goes to the hoard</div>
        </div>
      </div>
    </section>
  );
}
