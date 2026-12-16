import { Button } from 'react-aria-components';
import type { RelatedLinksProps } from './RelatedLinks.models';
import './RelatedLinks.styles.css';

/** Underlined 44px-tall button list navigating to related Grimoire entries. */
export function RelatedLinks({ items, onSelect }: RelatedLinksProps) {
  if (items.length === 0) {
    return null;
  }

  return (
    <ul className="wo-related-links">
      {items.map((item) => (
        <li key={item.key}>
          <Button
            type="button"
            className="wo-related-links__btn"
            onPress={() => onSelect(item.key)}
          >
            {item.title}
          </Button>
        </li>
      ))}
    </ul>
  );
}
