import { clsx } from 'clsx';
import type { PhoneShellProps } from './PhoneShell.models';
import './PhoneShell.styles.css';

/** Mobile-first parchment shell adapting cleanly from 320px phones to tablet and desktop viewports. */
export function PhoneShell({ header, footer, bottomNav, wide = false, children }: PhoneShellProps) {
  return (
    <div className={clsx('wo-phone-shell', 'wo-sheet', wide && 'wo-phone-shell--wide')}>
      <header className="wo-phone-shell__header wo-rail-surface">{header}</header>
      <main className="wo-phone-shell__main">{children}</main>
      {footer ? (
        <div
          className={clsx(
            'wo-phone-shell__footer',
            Boolean(bottomNav) && 'wo-phone-shell__footer--above-nav'
          )}
        >
          {footer}
        </div>
      ) : null}
      {bottomNav}
    </div>
  );
}
