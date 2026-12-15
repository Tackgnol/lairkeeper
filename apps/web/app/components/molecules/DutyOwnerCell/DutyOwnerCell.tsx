import { Portrait } from '../../atoms/Portrait/Portrait';
import type { DutyOwnerCellProps } from './DutyOwnerCell.models';
import './DutyOwnerCell.styles.css';

/** Table cell molecule displaying the duty owner's portrait and name. */
export function DutyOwnerCell({ portraitFile, ownerName }: DutyOwnerCellProps) {
  return (
    <div className="wo-duty-owner">
      <Portrait file={portraitFile} alt={ownerName} size="xs" />
      <span>{ownerName}</span>
    </div>
  );
}
