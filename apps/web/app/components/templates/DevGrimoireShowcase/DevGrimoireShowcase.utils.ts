import type { LoadedGrimoireEntry } from '@wo/grimoire';

export const DEV_GM_AMBUSH_ENTRY: LoadedGrimoireEntry = {
  key: 'raid-ambush',
  title: 'Ambush',
  crumb: ['Raids', 'Planning', 'Ambush'],
  appliesTo: [{ screen: 'raid', state: { plan: 'ambush' } }],
  priority: 0,
  now: {
    gm: [
      'Ask the three Ambush questions to set the opening scene, then roll engagement.',
      'At blowback, judge how well the group minimized its own losses.',
    ],
    player: [
      'Answer the Ambush detail questions so the raid opens with the trap already sprung.',
    ],
  },
  values: [],
  rule: {
    quote:
      "Ambush: hit them when they least expect it, making sure they don't take any of you down in the process.",
    list: ['Why is their guard down?', 'Where are you waiting?', "What's the signal?"],
    table: {
      caption: 'Blowback review: minimize your own losses',
      rows: [
        { label: '1d', text: 'You took heavy damage.' },
        { label: '2d', text: 'There were a few injuries.' },
        { label: '3d', text: 'Nobody in your group was injured.' },
      ],
    },
    source: { doc: 'Rules Reference 1.4', page: 3 },
  },
  gm: 'After the raid, review the raid plan together and how well they followed it. The GM is the final judge.',
  related: ['raid-overview', 'loot-dice'],
  keywords: ['ambush'],
};

export const DEV_PLAYER_TRAP_ENTRY: LoadedGrimoireEntry = {
  key: 'duty-trap',
  title: 'Your trap',
  crumb: ['Invasion', 'Duty', 'Trap'],
  appliesTo: [{ screen: 'duty', state: { duty: 'trap' } }],
  priority: 0,
  now: {
    gm: ['The player rolls {pool}d for this tier {tier} trap.'],
    player: [
      'Roll {pool}d: the trap is tier {tier}.',
      'Narrate what happens when the trap springs, and roll again on a success or critical.',
    ],
  },
  values: ['pool', 'tier'],
  rule: {
    quote:
      "Roll the trap's tier. Cannot damage the same adventurer twice in a row unless they're alone.",
    table: {
      caption: 'Trap rolls',
      rows: [
        { label: 'Failure', text: 'Trap is disabled or avoided.' },
        { label: 'Mixed', text: "Damage an adventurer of GM's choice." },
        { label: 'Success', text: 'Damage an adventurer of your choice. Roll again.' },
        { label: 'Critical', text: 'Damage two adventurers of your choice. Roll again.' },
      ],
    },
    source: { doc: 'Rules Reference 1.4', page: 5 },
  },
  related: ['duty-overview', 'invasion-overview'],
  keywords: ['trap'],
};
