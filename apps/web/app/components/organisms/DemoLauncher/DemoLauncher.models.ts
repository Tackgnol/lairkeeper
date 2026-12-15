export interface DemoCampaignInfo {
  id: string;
  name: string;
  joinCode: string;
}

export interface DemoLauncherProps {
  campaign: DemoCampaignInfo | null;
}
