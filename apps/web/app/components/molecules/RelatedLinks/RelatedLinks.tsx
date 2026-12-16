import { InkButton } from '../../atoms/InkButton/InkButton';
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
          <InkButton variant="link" onPress={() => onSelect(item.key)}>
            {item.title}
          </InkButton>
        </li>
      ))}
    </ul>
  );
}
