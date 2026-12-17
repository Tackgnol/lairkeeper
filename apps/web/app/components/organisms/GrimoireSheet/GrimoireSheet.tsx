import { clsx } from 'clsx';
import { useRef } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { useTranslation } from 'react-i18next';
import { useMeasuredFrameSize } from '../../../hooks/useMeasuredFrameSize';
import { useResetScrollOnEntry } from '../../../hooks/useResetScrollOnEntry';
import { useInkSeed } from '../../../lib/ink/ink';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import type { GrimoireSheetProps } from './GrimoireSheet.models';
import { buildGrimoireSheetEdge } from './GrimoireSheet.utils';
import './GrimoireSheet.styles.css';

/** Modal bottom-sheet Grimoire for narrow viewports built on React Aria ModalOverlay, Modal, and Dialog. */
export function GrimoireSheet({
  id,
  isOpen,
  onOpenChange,
  entryKey,
  search,
  children,
  inlinePreview = false,
}: GrimoireSheetProps) {
  const { t } = useTranslation('grimoire');
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const size = useMeasuredFrameSize(sheetRef, isOpen || inlinePreview);
  const seed = useInkSeed(inlinePreview ? 'grimoire-sheet-preview' : 'grimoire-sheet');
  const edgePaths = size ? buildGrimoireSheetEdge(seed, size.width) : [];

  useResetScrollOnEntry(scrollRef, entryKey);

  if (inlinePreview) {
    return (
      <section
        ref={sheetRef}
        id={id}
        aria-label={t('title')}
        className={clsx(
          'wo-grim-sheet',
          'wo-grim-sheet--preview',
          'wo-sheet',
          edgePaths.length > 0 && 'wo-grim-sheet--drawn'
        )}
      >
        {size && edgePaths.length > 0 ? (
          <svg viewBox={`0 0 ${size.width} 6`} className="wo-grim-sheet__edge" aria-hidden="true">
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

        <div className="wo-grim-sheet__handle-wrap" aria-hidden="true">
          <div className="wo-grim-sheet__handle" />
        </div>

        <header className="wo-grim-sheet__head">
          <span className="wo-grim-sheet__brand">
            <Icon name="book-open" size="lg" />
            <span>{t('title')}</span>
          </span>
          <InkButton
            variant="ghost"
            size="md"
            square
            ariaLabel={t('close')}
            onPress={() => onOpenChange(false)}
          >
            <Icon name="x-mark" size="lg" />
          </InkButton>
        </header>

        <div ref={scrollRef} className="wo-grim-sheet__scroll">
          {search}
          {children}
        </div>
      </section>
    );
  }

  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="wo-grim-sheet-overlay"
    >
      <Modal
        className={clsx(
          'wo-grim-sheet',
          'wo-sheet',
          edgePaths.length > 0 && 'wo-grim-sheet--drawn'
        )}
      >
        <Dialog id={id} aria-label={t('title')} className="wo-grim-sheet__dialog">
          <div ref={sheetRef} className="wo-grim-sheet__dialog">
            {size && edgePaths.length > 0 ? (
              <svg
                viewBox={`0 0 ${size.width} 6`}
                className="wo-grim-sheet__edge"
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

            <div className="wo-grim-sheet__handle-wrap" aria-hidden="true">
              <div className="wo-grim-sheet__handle" />
            </div>

            <header className="wo-grim-sheet__head">
              <span className="wo-grim-sheet__brand">
                <Icon name="book-open" size="lg" />
                <span>{t('title')}</span>
              </span>
              <InkButton
                variant="ghost"
                size="md"
                square
                ariaLabel={t('close')}
                onPress={() => onOpenChange(false)}
              >
                <Icon name="x-mark" size="lg" />
              </InkButton>
            </header>

            <div ref={scrollRef} className="wo-grim-sheet__scroll">
              {search}
              {children}
            </div>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
