import { Panel, useReactFlow } from '@xyflow/react';
import { useTranslation } from 'react-i18next';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { DungeonMapControlsProps } from './DungeonMapControls.models';
import './DungeonMapControls.styles.css';

/** Hand-drawn zoom and fit-view map controls styled as secondary InkButtons. */
export function DungeonMapControls({ fitViewPadding = 0.14 }: DungeonMapControlsProps) {
  const { t } = useTranslation();
  const { zoomIn, zoomOut, fitView } = useReactFlow();

  return (
    <Panel position="bottom-left" className="wo-dmap__controls">
      <InkButton
        variant="secondary"
        square
        seedKey="dmap-ctrl-zoom-in"
        className="wo-dmap__ctrl-btn"
        ariaLabel={t('dungeon.controls.zoomIn')}
        onPress={() => {
          void zoomIn();
        }}
      >
        <Icon name="plus" size="md" />
      </InkButton>
      <InkButton
        variant="secondary"
        square
        seedKey="dmap-ctrl-zoom-out"
        className="wo-dmap__ctrl-btn"
        ariaLabel={t('dungeon.controls.zoomOut')}
        onPress={() => {
          void zoomOut();
        }}
      >
        <Icon name="minus" size="md" />
      </InkButton>
      <InkButton
        variant="secondary"
        square
        seedKey="dmap-ctrl-fit-view"
        className="wo-dmap__ctrl-btn"
        ariaLabel={t('dungeon.controls.fitView')}
        onPress={() => {
          void fitView({ padding: fitViewPadding });
        }}
      >
        <Icon name="fit-view" size="md" />
      </InkButton>
    </Panel>
  );
}
