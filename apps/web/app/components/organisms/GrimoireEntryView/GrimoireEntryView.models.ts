import type { Role } from '@wo/contracts';
import type { GrimoireValues, LoadedGrimoireEntry } from '@wo/grimoire';
import type { RefObject } from 'react';
import type { GrimoireEntryNavProps } from '../../molecules/GrimoireEntryNav/GrimoireEntryNav.models';
import type { RelatedLinkItem } from '../../molecules/RelatedLinks/RelatedLinks.models';

export interface GrimoireEntryViewProps {
  entry: LoadedGrimoireEntry;
  role: Role;
  values?: GrimoireValues;
  relatedItems?: readonly RelatedLinkItem[];
  navigation?: GrimoireEntryNavProps;
  titleRef?: RefObject<HTMLHeadingElement | null>;
  onSelectRelated?: (key: string) => void;
}
