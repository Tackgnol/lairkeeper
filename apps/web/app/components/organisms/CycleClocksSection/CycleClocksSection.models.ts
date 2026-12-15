export interface CycleClockEntry {
  id: string;
  name: string;
  subtitle: string;
  size: number;
  filled: number;
  gmOnly: boolean;
  iconFile: string | null;
}

export interface CycleClocksSectionProps {
  hoardGold: number;
  themeKey: string;
  dungeonTier: number;
  masterPlanCompleted: number;
  masterPlanTotal: number;
  clocks: readonly CycleClockEntry[];
}
