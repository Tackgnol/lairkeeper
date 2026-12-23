import type { CampaignTurn } from '#tx';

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
