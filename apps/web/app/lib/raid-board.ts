import type { FactionAlignment } from '@wo/contracts';
import { refRaidPlanDataSchema, type RaidBoardData } from '@wo/db';

export interface RaidFactionItem {
  id: string;
  key: string;
  name: string;
  shortName: string;
  alignment: FactionAlignment;
  stance: string;
  tier: number;
  mapX: number;
  mapY: number;
  clockName: string | null;
  clockFilled: number;
  clockSize: number;
  voterPortraits: string[];
}

export interface RaidPlanOption {
  key: string;
  name: string;
  desc: string;
  questions: string[];
  reviewCriterion: string;
  review: Record<string, string>;
  voterPortraits: string[];
}

/** Project raw getRaidBoard DB rows into view-ready factions, plans, and vote tallies. */
export function mapRaidBoardView(board: RaidBoardData): {
  factions: RaidFactionItem[];
  plans: RaidPlanOption[];
  voteSummary: { locked: number; total: number };
} {
  const factions: RaidFactionItem[] = board.factions.map((f) => ({
    id: f.id,
    key: f.key,
    name: f.name,
    shortName: f.shortName,
    alignment: f.alignment,
    stance: f.stance,
    tier: f.tier,
    mapX: f.mapX,
    mapY: f.mapY,
    clockName: f.clock?.name ?? null,
    clockFilled: f.clock?.filled ?? 0,
    clockSize: f.clock?.size ?? 6,
    voterPortraits: board.votes
      .filter((v) => v.targetFactionId === f.id)
      .map((v) => v.portraitFile),
  }));

  const plans: RaidPlanOption[] = board.plans.map((p) => {
    const d = refRaidPlanDataSchema.parse(p.data);
    return {
      key: p.key,
      name: d.name,
      desc: d.desc,
      questions: d.questions,
      reviewCriterion: d.review_criterion,
      review: d.review,
      voterPortraits: board.votes.filter((v) => v.planKey === p.key).map((v) => v.portraitFile),
    };
  });

  const voteSummary = {
    locked: board.votes.filter((v) => v.locked).length,
    total: Math.max(board.playerCount, board.votes.length),
  };

  return { factions, plans, voteSummary };
}
