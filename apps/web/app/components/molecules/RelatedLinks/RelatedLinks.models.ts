export interface RelatedLinkItem {
  key: string;
  title: string;
}

export interface RelatedLinksProps {
  items: readonly RelatedLinkItem[];
  onSelect: (key: string) => void;
}
