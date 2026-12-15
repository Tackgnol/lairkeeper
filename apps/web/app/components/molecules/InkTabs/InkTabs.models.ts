export interface InkTabItem {
  id: string;
  label: string;
}

export interface InkTabsProps {
  tabs: readonly InkTabItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  size?: 'normal' | 'display';
  ariaLabel: string;
  className?: string;
}
