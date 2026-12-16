import { clsx } from 'clsx';
import { Portrait } from '../../atoms/Portrait/Portrait';
import type { StageProps } from './Stage.models';
import './Stage.styles.css';

/** Charcoal stage band displaying a cast of figures and the gold dice pool readout. */
export function Stage({
  figures,
  poolLabel,
  poolInfoMark,
  mood,
  subtitle,
  enlarged = false,
  className,
}: StageProps) {
  return (
    <section
      className={clsx('wo-stage', 'wo-rail-surface', enlarged && 'wo-stage--enlarged', className)}
      aria-label={mood}
    >
      <div className="wo-stage__cast">
        {figures.map((fig) => (
          <Portrait
            key={`${fig.file}-${fig.alt}`}
            file={fig.file}
            alt={fig.alt}
            size={enlarged ? 'xl' : 'lg'}
            shadow
          />
        ))}
      </div>
      <div className="wo-stage__readout">
        <div className="wo-stage__pool">
          {poolLabel}
          {poolInfoMark}
        </div>
        <p className="wo-stage__mood">{mood}</p>
        {subtitle ? <p className="wo-stage__sub">{subtitle}</p> : null}
      </div>
    </section>
  );
}
