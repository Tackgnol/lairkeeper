import type { Role } from '@wo/contracts';

export interface SetupRosterEntry {
  memberId: string;
  displayName: string;
  role: Role;
  character: {
    name: string;
    race: string;
    callingKey: string;
    portraitFile: string;
  } | null;
}

export interface SetupInviteRosterProps {
  joinCode: string;
  roster: readonly SetupRosterEntry[];
  canRotateCode: boolean;
  onRotateCode: () => void;
}
