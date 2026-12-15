import type { ReactNode } from 'react';

export interface PhoneShellProps {
  header: ReactNode;
  footer?: ReactNode;
  bottomNav?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}
