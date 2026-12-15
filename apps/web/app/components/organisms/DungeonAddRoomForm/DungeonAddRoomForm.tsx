import { useTranslation } from 'react-i18next';
import { Form } from 'react-router';
import { CsrfInput } from '../../atoms/CsrfInput/CsrfInput';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { Field } from '../../molecules/Field/Field';
import type { DungeonAddRoomFormProps } from './DungeonAddRoomForm.models';
import './DungeonAddRoomForm.styles.css';

const ROOM_TIERS = ['1', '2', '3'] as const;

/** GM-only form to add a new room and optional corridor link onto the dungeon map. */
export function DungeonAddRoomForm({
  rooms,
  defaultLinkRoomId,
  onClose,
}: DungeonAddRoomFormProps) {
  const { t } = useTranslation();

  return (
    <Form method="post" className="wo-dungeon-add-room" onSubmit={onClose}>
      <CsrfInput />
      <input type="hidden" name="intent" value="add-room" />
      <h3>{t('dungeon.drawRoom')}</h3>
      <div className="wo-dungeon-add-room__fields">
        <Field id="new-room-name" label={t('dungeon.roomNameLabel')}>
          <WriteInLine
            id="new-room-name"
            name="name"
            placeholder={t('dungeon.roomNamePlaceholder')}
            required
          />
        </Field>
        <Field id="new-room-link" label={t('dungeon.linkedToLabel')}>
          <InkSelect
            id="new-room-link"
            name="linkToRoomId"
            defaultValue={defaultLinkRoomId}
            options={rooms.map((r) => ({ value: r.id, label: r.name }))}
          />
        </Field>
        <Field id="new-room-tier" label={t('dungeon.tierField')}>
          <InkSelect
            id="new-room-tier"
            name="tier"
            defaultValue="2"
            options={ROOM_TIERS.map((tier) => ({
              value: tier,
              label: t(`dungeon.roomTiers.${tier}`),
            }))}
          />
        </Field>
      </div>
      <div className="wo-dungeon-add-room__actions">
        <InkButton type="submit" variant="primary">
          {t('dungeon.addRoomSubmit')}
        </InkButton>
        <InkButton variant="ghost" onPress={onClose}>
          {t('actions.cancel')}
        </InkButton>
      </div>
    </Form>
  );
}
