export interface InkSelectOption {
  value: string;
  label: string;
}

export interface InkSelectProps {
  id?: string;
  name?: string;
  options: readonly InkSelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  onBlur?: () => void;
  isDisabled?: boolean;
  placeholder?: string;
  ariaLabel?: string;
  seedKey?: string;
  className?: string;
}
