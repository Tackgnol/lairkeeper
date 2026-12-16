import type { Role } from '@wo/contracts';
import type { GrimoireValues, LoadedGrimoireEntry } from '@wo/grimoire';
import type { RefObject } from 'react';
import type { RelatedLinkItem } from '../../molecules/RelatedLinks/RelatedLinks.models';

export interface GrimoireEntryViewProps {
  entry: LoadedGrimoireEntry | null;
  role: Role;
  lines?: readonly string[];
  values?: GrimoireValues;
  relatedItems?: readonly RelatedLinkItem[];
  loading?: boolean;
  loadError?: boolean;
  onRetry?: () => void;
  isPinnedEntry?: boolean;
  canGoBack?: boolean;
  titleRef?: RefObject<HTMLHeadingElement | null>;
  onSelectRelated?: (key: string) => void;
  onBack?: () => void;
  onBackToNow?: () => void;
}
