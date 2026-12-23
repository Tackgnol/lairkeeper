import type { Database } from '#client';
import { campaignTurn, commit, type CampaignTurn, type TurnActor } from '#tx';

/** Test helper: run one committed turn without publishing it; the actor is a GM unless told otherwise. */
export function takeTurn<T>(
  db: Database,
  { campaignId, ...actor }: { campaignId: string } & Pick<TurnActor, 'memberId'> & Partial<TurnActor>,
  fn: (turn: CampaignTurn) => Promise<T>
) {
  return commit(
    db,
    (ctx) => fn(campaignTurn(ctx, campaignId, { role: 'gm', displayName: 'GM', ...actor })),
    null
  );
}

/** Test helper: stop a turn after it wrote its rows and before its first event, where locks used to cross. */
export function pauseBeforeEvent() {
  let reach = () => {};
  let resume = () => {};
  const reached = new Promise<void>((resolve) => (reach = resolve));
  const resumed = new Promise<void>((resolve) => (resume = resolve));
  return {
    reached,
    resume: () => resume(),
    wrap: (turn: CampaignTurn): CampaignTurn => ({
      ...turn,
      emit: async (event) => {
        reach();
        await resumed;
        return turn.emit(event);
      },
    }),
  };
}
