import type { DungeonFeatureKind } from '@wo/contracts';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { Token } from '../../atoms/Token/Token';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { DefensePicker } from '../../molecules/DefensePicker/DefensePicker';
import { Field } from '../../molecules/Field/Field';
import { RoomDefenseRow } from '../../molecules/RoomDefenseRow/RoomDefenseRow';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import type { DungeonInspectorProps } from './DungeonInspector.models';
import {
  buildDefenseTierOptions,
  buildDutyOwnerOptions,
  indexOwnersById,
} from './DungeonInspector.utils';
import './DungeonInspector.styles.css';

/** Selected-room inspector panel for Dungeon Builder (WO-062). */
export function DungeonInspector({
  room,
  features,
  packs,
  dutyOwners,
  canEdit,
}: DungeonInspectorProps) {
  const { t } = useTranslation();
  const [addingKind, setAddingKind] = useState<DungeonFeatureKind | null>(null);
  const ownerById = indexOwnersById(dutyOwners);
  const tierOptions = buildDefenseTierOptions((tier) => t('dungeon.tierOption', { tier }));
  const ownerOptions = buildDutyOwnerOptions(dutyOwners);

  return (
    <aside className="wo-dungeon-inspector" aria-label={room.name}>
      <div className="wo-dungeon-inspector__head">
        <Token file={room.glyphFile} alt={room.name} size="xl" />
        <div>
          <h2>{room.name}</h2>
          <div className="wo-subtitle">{room.kind}</div>
        </div>
      </div>

      {room.effect ? <p className="wo-dungeon-inspector__effect">{room.effect}</p> : null}

      <div>
        <h3>{t('dungeon.defensesTitle')}</h3>
        {features.length === 0 ? (
          <p className="wo-subtitle">{t('dungeon.noDefenses')}</p>
        ) : (
          <RuledList>
            {features.map((feat) => {
              const owner = feat.dutyMemberId ? ownerById.get(feat.dutyMemberId) : null;
              return (
                <RuledRow key={feat.id}>
                  <RoomDefenseRow
                    kind={feat.kind}
                    tier={feat.tier}
                    description={feat.description}
                    tokenFile={feat.tokenFile}
                    ownerName={owner?.displayName}
                    ownerPortrait={owner?.portraitFile}
                  />
                </RuledRow>
              );
            })}
          </RuledList>
        )}
      </div>

      {canEdit ? (
        <div>
          <h3>{t('dungeon.addDefense')}</h3>
          <DefensePicker selectedKind={addingKind} onSelect={setAddingKind} />

          {addingKind ? (
            <Form
              method="post"
              className="wo-dungeon-inspector__form"
              onSubmit={() => setAddingKind(null)}
            >
              <CsrfInput />
              <input type="hidden" name="intent" value="add-feature" />
              <input type="hidden" name="roomId" value={room.id} />
              <input type="hidden" name="kind" value={addingKind} />
              <Field
                id="feat-desc"
                label={t('dungeon.newDefenseDesc', { kind: t(`dungeon.kinds.${addingKind}`) })}
              >
                <WriteInLine
                  id="feat-desc"
                  name="description"
                  placeholder={t('dungeon.defensePlaceholder')}
                  required
                />
              </Field>
              <Field id="feat-tier" label={t('dungeon.tierField')}>
                <InkSelect id="feat-tier" name="tier" defaultValue="2" options={tierOptions} />
              </Field>
              <Field id="feat-owner" label={t('dungeon.dutyOwner')}>
                <InkSelect
                  id="feat-owner"
                  name="dutyMemberId"
                  defaultValue={dutyOwners[0]?.memberId ?? ''}
                  options={ownerOptions}
                />
              </Field>
              <div className="wo-dungeon-inspector__actions">
                <InkButton type="submit" variant="primary">
                  {t('actions.save')}
                </InkButton>
                <InkButton variant="ghost" onPress={() => setAddingKind(null)}>
                  {t('actions.cancel')}
                </InkButton>
              </div>
            </Form>
          ) : null}
        </div>
      ) : null}

      <div className="wo-dungeon-inspector__meta">
        <div>
          <strong>{t('dungeon.atmosphere')}</strong>
          <div className="wo-subtitle">{room.atmosphericTraits.join(', ') || t('dungeon.none')}</div>
        </div>
        <div>
          <strong>{t('dungeon.stationed')}</strong>
          <div className="wo-subtitle">
            {packs.map((p) => p.name).join(', ') || t('dungeon.nobody')}
          </div>
        </div>
      </div>
    </aside>
  );
}
