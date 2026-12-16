import { ROLE } from '@wo/contracts';
import { useState } from 'react';
import { GrimoireEntryView } from '../../organisms/GrimoireEntryView/GrimoireEntryView';
import { GrimoireInfoMark } from '../../organisms/GrimoireInfoMark/GrimoireInfoMark';
import { GrimoirePanel } from '../../organisms/GrimoirePanel/GrimoirePanel';
import { GrimoireSearch } from '../../organisms/GrimoireSearch/GrimoireSearch';
import { GrimoireSheet } from '../../organisms/GrimoireSheet/GrimoireSheet';
import { GrimoireTrigger } from '../../organisms/GrimoireTrigger/GrimoireTrigger';
import { DEV_GM_AMBUSH_ENTRY, DEV_PLAYER_TRAP_ENTRY } from './DevGrimoireShowcase.utils';
import './DevGrimoireShowcase.styles.css';

const NOOP = () => {};

/** Dev UI showcase rendering desktop GrimoirePanel and phone GrimoireSheet for GM and player entries. */
export function DevGrimoireShowcase() {
  const [grimoirePinned, setGrimoirePinned] = useState(false);
  const [grimoireQuery, setGrimoireQuery] = useState('');

  return (
    <section className="wo-dev-ui__section">
      <h2>Grimoire — Trigger, Info Mark, Desktop Panel &amp; Phone Sheet (GM + Player)</h2>
      <div className="wo-dev-ui__row">
        <GrimoireTrigger variant="desktop" isOpen={false} controlsId="dev-grim-panel-gm" />
        <div className="wo-rail-surface wo-dev-grim__phone-wrap">
          <GrimoireTrigger
            variant="phone"
            isOpen={false}
            pinned={grimoirePinned}
            controlsId="dev-grim-sheet-player"
          />
        </div>
        <span>
          Loot dice <GrimoireInfoMark entryKey="loot-dice" entryTitle="Loot dice" />
        </span>
      </div>

      <div className="wo-dev-grim__grid">
        <GrimoirePanel
          id="dev-grim-panel-gm"
          pinned={grimoirePinned}
          onPinnedChange={setGrimoirePinned}
          onClose={NOOP}
          entryKey="raid-ambush"
          inlinePreview
          search={
            <GrimoireSearch
              query={grimoireQuery}
              results={[]}
              onQueryChange={setGrimoireQuery}
              onSelectEntry={NOOP}
            />
          }
        >
          <GrimoireEntryView
            entry={DEV_GM_AMBUSH_ENTRY}
            role={ROLE.Gm}
            relatedItems={[
              { key: 'raid-overview', title: 'Raiding' },
              { key: 'loot-dice', title: 'Loot dice' },
            ]}
            onSelectRelated={NOOP}
          />
        </GrimoirePanel>

        <GrimoirePanel
          id="dev-grim-panel-player"
          pinned={false}
          onPinnedChange={NOOP}
          onClose={NOOP}
          entryKey="duty-trap"
          inlinePreview
          search={
            <GrimoireSearch query="" results={[]} onQueryChange={NOOP} onSelectEntry={NOOP} />
          }
        >
          <GrimoireEntryView
            entry={DEV_PLAYER_TRAP_ENTRY}
            role={ROLE.Player}
            values={{ pool: 2, tier: 2 }}
            relatedItems={[
              { key: 'duty-overview', title: 'Dungeon duty' },
              { key: 'invasion-overview', title: 'Dungeon invasion' },
            ]}
            onSelectRelated={NOOP}
          />
        </GrimoirePanel>
      </div>

      <div className="wo-dev-grim__grid">
        <GrimoireSheet
          id="dev-grim-sheet-gm"
          isOpen
          onOpenChange={NOOP}
          entryKey="raid-ambush"
          inlinePreview
          search={
            <GrimoireSearch query="" results={[]} onQueryChange={NOOP} onSelectEntry={NOOP} />
          }
        >
          <GrimoireEntryView
            entry={DEV_GM_AMBUSH_ENTRY}
            role={ROLE.Gm}
            relatedItems={[
              { key: 'raid-overview', title: 'Raiding' },
              { key: 'loot-dice', title: 'Loot dice' },
            ]}
            onSelectRelated={NOOP}
          />
        </GrimoireSheet>

        <GrimoireSheet
          id="dev-grim-sheet-player"
          isOpen
          onOpenChange={NOOP}
          entryKey="duty-trap"
          inlinePreview
          search={
            <GrimoireSearch query="" results={[]} onQueryChange={NOOP} onSelectEntry={NOOP} />
          }
        >
          <GrimoireEntryView
            entry={DEV_PLAYER_TRAP_ENTRY}
            role={ROLE.Player}
            values={{ pool: 2, tier: 2 }}
            relatedItems={[
              { key: 'duty-overview', title: 'Dungeon duty' },
              { key: 'invasion-overview', title: 'Dungeon invasion' },
            ]}
            onSelectRelated={NOOP}
          />
        </GrimoireSheet>
      </div>
    </section>
  );
}
