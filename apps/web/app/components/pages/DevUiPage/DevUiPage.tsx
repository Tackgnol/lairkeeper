import type { RollResult } from '@wo/contracts';
import { useState } from 'react';
import { Icon } from '../../atoms/Icon/Icon';
import { InkButton } from '../../atoms/InkButton/InkButton';
import { InkClock } from '../../atoms/InkClock/InkClock';
import { InkPip } from '../../atoms/InkPip/InkPip';
import { InkSelect } from '../../atoms/InkSelect/InkSelect';
import { Portrait } from '../../atoms/Portrait/Portrait';
import { TickBox } from '../../atoms/TickBox/TickBox';
import { Token } from '../../atoms/Token/Token';
import { WriteInLine } from '../../atoms/WriteInLine/WriteInLine';
import { BannerPlate } from '../../molecules/BannerPlate/BannerPlate';
import { DarkHeartTrack } from '../../molecules/DarkHeartTrack/DarkHeartTrack';
import { DiceFaces } from '../../molecules/DiceFaces/DiceFaces';
import { Field } from '../../molecules/Field/Field';
import { InkTabs } from '../../molecules/InkTabs/InkTabs';
import { InvaderHeartTrack } from '../../molecules/InvaderHeartTrack/InvaderHeartTrack';
import { PipTrack } from '../../molecules/PipTrack/PipTrack';
import { RuledList } from '../../molecules/RuledList/RuledList';
import { RuledRow } from '../../molecules/RuledRow/RuledRow';
import { RollPanel } from '../../organisms/RollPanel/RollPanel';
import { Stage } from '../../organisms/Stage/Stage';
import { DevGrimoireShowcase } from '../../templates/DevGrimoireShowcase/DevGrimoireShowcase';
import './DevUiPage.styles.css';

const SWATCHES = [
  { name: 'Ink', hex: '#2A1E18' },
  { name: 'Ink 2', hex: '#5A4636' },
  { name: 'Blood', hex: '#7E1A14' },
  { name: 'Parchment', hex: '#E8DCC3' },
  { name: 'Paper', hex: '#F4ECDC' },
  { name: 'Charcoal', hex: '#1E1B1A' },
  { name: 'Green', hex: '#2F4A2B' },
  { name: 'Gold', hex: '#E9C46A' },
];

/** Component gallery page for WO-051..WO-054 and Rough.js hand-drawn atom verification. */
export function DevUiPage() {
  const [ticked, setTicked] = useState(true);
  const [unticked, setUnticked] = useState(false);
  const [clockFilled, setClockFilled] = useState(3);
  const [pips, setPips] = useState(2);
  const [singlePip, setSinglePip] = useState(false);
  const [hearts, setHearts] = useState(2);
  const [tab, setTab] = useState('calamity');
  const [spendHeart, setSpendHeart] = useState(false);
  const [sampleResult, setSampleResult] = useState<RollResult | null>({
    dice: [2, 5, 6],
    kept: 6,
    keptIndex: 2,
    twoSixes: false,
  });

  return (
    <div className="wo-sheet">
      <main className="wo-dev-ui">
        <header>
          <h1>Parchment &amp; Ink UI Gallery</h1>
          <p className="wo-subtitle">
            Grenze Gotisch + Alegreya Sans · React Aria primitives · Rough.js ink · CC0 art tokens
          </p>
        </header>

        <section className="wo-dev-ui__section">
          <h2>Palette tokens</h2>
          <div className="wo-dev-ui__row">
            {SWATCHES.map((swatch) => (
              <div key={swatch.name} className="wo-dev-ui__swatch">
                <div
                  className="wo-dev-ui__swatch-color"
                  style={{ backgroundColor: swatch.hex }}
                />
                <div className="wo-dev-ui__swatch-label">
                  {swatch.name} {swatch.hex}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="wo-dev-ui__section">
          <h2>Atoms — InkButton variants</h2>
          <div className="wo-dev-ui__row">
            <InkButton variant="primary" seedKey="dev-btn-primary">
              Primary action
            </InkButton>
            <InkButton variant="secondary" seedKey="dev-btn-secondary">
              Secondary action
            </InkButton>
            <InkButton variant="done" seedKey="dev-btn-done">
              Done state
            </InkButton>
            <InkButton variant="dashed" seedKey="dev-btn-dashed">
              <Icon name="plus" size="md" /> Add a clock
            </InkButton>
            <InkButton variant="ghost" seedKey="dev-btn-ghost">
              Ghost action
            </InkButton>
          </div>
        </section>

        <section className="wo-dev-ui__section">
          <h2>Atoms — InkClock (4, 6, 8 segments at 54px and 112px)</h2>
          <div className="wo-dev-ui__row">
            <InkClock name="Scout 4" size={4} filled={2} diameter="md" seedKey="dev-clock-4" />
            <InkClock name="Stress 6" size={6} filled={4} diameter="md" seedKey="dev-clock-6" />
            <InkClock
              name="Build the War Room"
              size={8}
              filled={clockFilled}
              diameter="md"
              interactive
              seedKey="dev-clock-8"
              onTick={() => setClockFilled((n) => (n + 1) % 9)}
            />
          </div>
          <div className="wo-dev-ui__row">
            <InkClock name="Scout 4 large" size={4} filled={2} diameter="2xl" seedKey="dev-clock-4" />
            <InkClock name="Stress 6 large" size={6} filled={4} diameter="2xl" seedKey="dev-clock-6" />
            <InkClock name="War Room large" size={8} filled={5} diameter="2xl" seedKey="dev-clock-8" />
          </div>
        </section>

        <section className="wo-dev-ui__section">
          <h2>Atoms — TickBox, InkPip, WriteInLine, InkSelect</h2>
          <div className="wo-dev-ui__row">
            <TickBox
              label="Checked splatter tick box"
              isSelected={ticked}
              onChange={setTicked}
              strikeWhenSelected
              seedKey="dev-tick-checked"
            />
            <TickBox
              label="Unchecked tick box"
              isSelected={unticked}
              onChange={setUnticked}
              seedKey="dev-tick-unchecked"
            />
            <InkPip
              filled={singlePip}
              accent="ink"
              size="lg"
              seedKey="dev-pip-toggle"
              ariaLabel="Toggle demo ink pip"
              onPress={() => setSinglePip((v) => !v)}
            />
            <InkPip filled accent="blood" size="lg" seedKey="dev-pip-blood" />
            <Token file="tok-mech-pendulum.png" alt="Pendulum blade trap" size="lg" />
            <Portrait file="pc-grizzik.png" alt="Grizzik" size="md" shadow />
          </div>

          <div className="wo-dev-ui__row">
            <Field id="dev-body" label="Body write-in">
              <WriteInLine
                id="dev-body"
                name="devBody"
                defaultValue="Iron jaw, smoky cloak"
                sizeVariant="body"
                seedKey="dev-write-body"
              />
            </Field>
            <Field id="dev-name" label="Heading write-in">
              <WriteInLine
                id="dev-name"
                name="devName"
                defaultValue="The Gnawing Deep"
                sizeVariant="heading"
                seedKey="dev-write-heading"
              />
            </Field>
            <Field id="dev-plan" label="Raid plan">
              <InkSelect
                id="dev-plan"
                name="devPlan"
                defaultValue="stealth"
                seedKey="dev-select-plan"
                options={[
                  { value: 'stealth', label: 'Stealth' },
                  { value: 'assault', label: 'Assault' },
                  { value: 'trickery', label: 'Trickery' },
                ]}
              />
            </Field>
          </div>
        </section>

        <section className="wo-dev-ui__section">
          <h2>Deterministic seeds (same seedKey twice)</h2>
          <div className="wo-dev-ui__row">
            <InkButton variant="secondary" seedKey="same-seed-demo">
              Twin frame A
            </InkButton>
            <InkButton variant="secondary" seedKey="same-seed-demo">
              Twin frame B
            </InkButton>
            <InkClock name="Twin clock A" size={6} filled={3} diameter="md" seedKey="same-clock" />
            <InkClock name="Twin clock B" size={6} filled={3} diameter="md" seedKey="same-clock" />
          </div>
        </section>

        <section className="wo-dev-ui__section">
          <h2>Molecules</h2>
          <div className="wo-dev-ui__row">
            <PipTrack label="Tinker" max={3} value={pips} interactive onSelect={setPips} />
            <DarkHeartTrack
              label="Dark hearts"
              maxHearts={2}
              filledHearts={hearts}
              interactive
              onToggleHeart={(idx) => setHearts(idx + 1 === hearts ? idx : idx + 1)}
            />
            <InvaderHeartTrack label="Ser Aldric" maxHearts={4} slashes={3} />
          </div>

          <InkTabs
            ariaLabel="Example tabs"
            selectedId={tab}
            onSelect={setTab}
            tabs={[
              { id: 'calamity', label: 'Calamity' },
              { id: 'blowback', label: 'Blowback' },
            ]}
          />

          <div className="wo-dev-ui__row">
            <BannerPlate alignment="light" tier={3} name="The Iron Wardens" />
            <BannerPlate alignment="dark" tier={2} name="The Gravecourt" />
            <BannerPlate alignment="neutral" tier={3} name="The Azure Tower" />
          </div>

          <RuledList>
            <RuledRow>
              <strong>Pendulum blade on a tripwire</strong>
              <span>Tier 2 · Skarra</span>
            </RuledRow>
            <RuledRow highlighted>
              <strong>Iron door with a padlock</strong>
              <span>Tier 2 · Vex</span>
            </RuledRow>
          </RuledList>

          {sampleResult ? <DiceFaces result={sampleResult} /> : null}
        </section>

        <section className="wo-dev-ui__section">
          <h2>Organisms</h2>
          <Stage
            figures={[
              { file: 'imp-smug.png', alt: 'Smug imp' },
              { file: 'imp-hungry.png', alt: 'Hungry imp' },
            ]}
            poolLabel="2d"
            mood="The usual grumbling"
            subtitle="One dungeon logic question answered no."
          />
          <RollPanel
            title="Tinker"
            pool={2 + (spendHeart ? 1 : 0)}
            formulaNote="Tinker 3 − shock 1"
            canSpendHeart
            spendHeart={spendHeart}
            onSpendHeartChange={setSpendHeart}
            result={sampleResult}
            onRoll={() =>
              setSampleResult({ dice: [4, 6], kept: 6, keptIndex: 1, twoSixes: false })
            }
          />
        </section>

        <DevGrimoireShowcase />
      </main>
    </div>
  );
}
