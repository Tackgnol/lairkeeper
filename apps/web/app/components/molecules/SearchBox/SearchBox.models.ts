export interface SearchBoxProps {
  name: string;
  value: string;
  label: string;
  placeholder: string;
  clearLabel: string;
  seedKey?: string;
  onChange: (next: string) => void;
}
