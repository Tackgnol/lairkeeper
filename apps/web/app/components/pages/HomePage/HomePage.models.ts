import type { DemoCampaignInfo } from '../../organisms/DemoLauncher/DemoLauncher.models';

export interface HomePageProps {
  demoEnabled: boolean;
  demoCampaign: DemoCampaignInfo | null;
  sessionUserId: string | null;
}
