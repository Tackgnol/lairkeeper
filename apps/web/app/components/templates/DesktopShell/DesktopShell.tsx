import { ROLE } from '@wo/contracts';
import { useViewMode } from '../../../lib/view-mode';
import { Rail } from '../../organisms/Rail/Rail';
import type { DesktopShellProps } from './DesktopShell.models';
import './DesktopShell.styles.css';

/** Desktop parchment shell with charcoal rail (automatically hidden in table mode, WO-053). */
export function DesktopShell({
  campaignId,
  campaignName,
  railSubtitle,
  currentPath,
  firstCharacterId,
  children,
}: DesktopShellProps) {
  const { effectiveMode } = useViewMode();
  const showRail = effectiveMode !== ROLE.Table;

  return (
    <div className="wo-desktop-shell wo-sheet">
      {showRail ? (
        <Rail
          campaignId={campaignId}
          campaignName={campaignName}
          subtitle={railSubtitle}
          currentPath={currentPath}
          showGmLink={effectiveMode === ROLE.Gm}
          firstCharacterId={firstCharacterId}
        />
      ) : null}
      <main className="wo-desktop-shell__main">{children}</main>
    </div>
  );
}
