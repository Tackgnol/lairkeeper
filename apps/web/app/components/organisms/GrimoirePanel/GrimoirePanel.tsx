import { clsx } from 'clsx';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMeasuredFrameSize } from '../../../hooks/useMeasuredFrameSize';
import { useResetScrollOnEntry } from '../../../hooks/useResetScrollOnEntry';
import { useInkSeed } from '../../../lib/ink/ink';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { TickBox } from '../../atoms/TickBox/TickBox';
import type { GrimoirePanelProps } from './GrimoirePanel.models';
import { buildGrimoirePanelEdge } from './GrimoirePanel.utils';
import './GrimoirePanel.styles.css';

/** Wide-viewport non-modal Grimoire side panel with hand-drawn left edge, search slot, entry view, and pin toggle. */
export function GrimoirePanel({
  id,
  pinned,
  onPinnedChange,
  onClose,
  entryKey,
  search,
  children,
  inlinePreview = false,
}: GrimoirePanelProps) {
  const { t } = useTranslation('grimoire');
  const asideRef = useRef<HTMLElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const size = useMeasuredFrameSize(asideRef, true);
  const seed = useInkSeed(inlinePreview ? 'grimoire-panel-preview' : 'grimoire-panel');
  const edgePaths = size ? buildGrimoirePanelEdge(seed, size.height) : [];

  useResetScrollOnEntry(scrollRef, entryKey);

  return (
    <aside
      ref={asideRef}
      id={id}
      aria-label={t('title')}
      className={clsx(
        'wo-grim-panel',
        'wo-sheet',
        edgePaths.length > 0 && 'wo-grim-panel--drawn',
        inlinePreview && 'wo-grim-panel--preview'
      )}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      {size && edgePaths.length > 0 ? (
        <svg
          viewBox={`0 0 6 ${size.height}`}
          className="wo-grim-panel__edge"
          aria-hidden="true"
        >
          {edgePaths.map((p, i) => (
            <path
              key={i}
              d={p.d}
              strokeWidth={p.strokeWidth}
              strokeDasharray={p.strokeDasharray}
              className={`wo-ink-stroke-${p.stroke} wo-ink-fill-${p.fill}`}
            />
          ))}
        </svg>
      ) : null}

      <header className="wo-grim-panel__head">
        <span className="wo-grim-panel__brand">
          <Icon name="book-open" size="lg" />
          <span>{t('title')}</span>
        </span>
        <InkButton variant="ghost" size="md" square ariaLabel={t('close')} onPress={onClose}>
          <Icon name="x-mark" size="lg" />
        </InkButton>
      </header>

      <div ref={scrollRef} className="wo-grim-panel__scroll">
        {search}
        {children}
      </div>

      <footer className="wo-grim-panel__foot">
        <TickBox
          label={t('keepOpen')}
          isSelected={pinned}
          onChange={onPinnedChange}
          seedKey="grimoire-keep-open"
        />
        <p className="wo-grim-panel__hint">{t('shortcutHint')}</p>
      </footer>
    </aside>
  );
}
