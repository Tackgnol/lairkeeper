import { ChevronRightIcon } from '@heroicons/react/24/outline';
import { Button, Disclosure, DisclosurePanel } from 'react-aria-components';
import { ICON_SIZE } from '~/lib/sizes';
import type { InkDisclosureProps } from './InkDisclosure.models';
import './InkDisclosure.styles.css';

/** Labelled section that opens on demand, built on React Aria Disclosure. */
export function InkDisclosure({ label, children }: InkDisclosureProps) {
  return (
    <Disclosure className="wo-disclosure">
      <Button slot="trigger" className="wo-disclosure__trigger">
        <ChevronRightIcon
          width={ICON_SIZE.md}
          height={ICON_SIZE.md}
          className="wo-disclosure__chevron"
          aria-hidden="true"
        />
        {label}
      </Button>
      <DisclosurePanel>{children}</DisclosurePanel>
    </Disclosure>
  );
}
