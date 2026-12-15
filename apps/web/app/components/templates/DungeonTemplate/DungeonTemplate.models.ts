import type { ReactNode } from 'react';

export interface DungeonTemplateProps {
  title: string;
  tierBar: ReactNode;
  headerActions: ReactNode;
  drawer?: ReactNode;
  map: ReactNode;
  themeRooms: ReactNode;
  inspector?: ReactNode;
}
