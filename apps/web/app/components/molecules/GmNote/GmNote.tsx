import { clsx } from 'clsx';
import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useMeasuredFrameSize } from '../../../hooks/useMeasuredFrameSize';
import { useInkSeed } from '../../../lib/ink/ink';
import { GrimoireSectionLabel } from '../../atoms/GrimoireSectionLabel/GrimoireSectionLabel';
import type { GmNoteProps } from './GmNote.models';
import { buildGmNoteFrame } from './GmNote.utils';
import './GmNote.styles.css';

/** Dashed hand-drawn blood callout box displaying GM-facing rulebook procedures. */
export function GmNote({ text, seedKey }: GmNoteProps) {
  const { t } = useTranslation('grimoire');
  const boxRef = useRef<HTMLDivElement | null>(null);
  const size = useMeasuredFrameSize(boxRef, true);
  const seed = useInkSeed(seedKey);
  const paths = size ? buildGmNoteFrame(seed, size.width, size.height) : [];

  return (
    <section
      ref={boxRef}
      className={clsx('wo-gm-note', paths.length > 0 && 'wo-gm-note--drawn')}
      aria-label={t('forGm')}
    >
      {size && paths.length > 0 ? (
        <svg
          viewBox={`0 0 ${size.width} ${size.height}`}
          className="wo-ink-layer"
          aria-hidden="true"
        >
          {paths.map((p, i) => (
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

      <div className="wo-gm-note__head">
        <GrimoireSectionLabel>{t('forGm')}</GrimoireSectionLabel>
        <span className="wo-gm-note__tag">{t('onlyYouSeeThis')}</span>
      </div>
      <p className="wo-gm-note__body">{text}</p>
    </section>
  );
}
