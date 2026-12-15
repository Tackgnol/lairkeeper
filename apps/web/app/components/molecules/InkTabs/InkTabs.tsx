import { clsx } from 'clsx';
import { Tab, TabList, TabPanel, Tabs } from 'react-aria-components';
import type { InkTabsProps } from './InkTabs.models';
import './InkTabs.styles.css';

/** Underlined blood-accent tab list built on React Aria Tabs for keyboard-accessible switching. */
export function InkTabs({
  tabs,
  selectedId,
  onSelect,
  size = 'normal',
  ariaLabel,
  className,
}: InkTabsProps) {
  return (
    <Tabs
      selectedKey={selectedId}
      onSelectionChange={(key) => onSelect(String(key))}
    >
      <TabList
        aria-label={ariaLabel}
        className={clsx('wo-tabs', size === 'display' && 'wo-tabs--display', className)}
      >
        {tabs.map((tab) => (
          <Tab key={tab.id} id={tab.id} className="wo-tabs__tab">
            {tab.label}
          </Tab>
        ))}
      </TabList>
      {tabs.map((tab) => (
        <TabPanel key={tab.id} id={tab.id} className="wo-sr-only" />
      ))}
    </Tabs>
  );
}
