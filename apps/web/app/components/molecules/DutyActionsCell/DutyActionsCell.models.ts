export interface DutyActionsCellProps {
  pool: number;
  canAskPlayer: boolean;
  isAwaitingRoll: boolean;
  onRequestDuty: () => void;
  onGmRollDuty: () => void;
}
