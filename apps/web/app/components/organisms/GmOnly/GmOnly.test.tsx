// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { ViewModeContext } from '../../../lib/view-mode';
import { GmOnly } from './GmOnly';

afterEach(() => cleanup());

describe('WO-053 GmOnly table view isolation', () => {
  it('renders GM-only content only in gm mode and omits it completely in player and table modes', () => {
    const { rerender } = render(
      <ViewModeContext.Provider
        value={{ role: 'gm', effectiveMode: 'gm', isTablePreview: false, toggleTablePreview: () => {} }}
      >
        <GmOnly>
          <div>Secret GM Plot</div>
        </GmOnly>
      </ViewModeContext.Provider>
    );
    expect(screen.getByText('Secret GM Plot')).toBeTruthy();

    rerender(
      <ViewModeContext.Provider
        value={{ role: 'gm', effectiveMode: 'table', isTablePreview: true, toggleTablePreview: () => {} }}
      >
        <GmOnly>
          <div>Secret GM Plot</div>
        </GmOnly>
      </ViewModeContext.Provider>
    );
    expect(screen.queryByText('Secret GM Plot')).toBeNull();

    rerender(
      <ViewModeContext.Provider
        value={{ role: 'player', effectiveMode: 'player', isTablePreview: false, toggleTablePreview: () => {} }}
      >
        <GmOnly>
          <div>Secret GM Plot</div>
        </GmOnly>
      </ViewModeContext.Provider>
    );
    expect(screen.queryByText('Secret GM Plot')).toBeNull();
  });
});
