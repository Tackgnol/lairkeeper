import { clsx } from 'clsx';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import type { BottomDrawerProps } from './BottomDrawer.models';
import './BottomDrawer.styles.css';

/** Accessible bottom sheet drawer built on React Aria ModalOverlay, Modal, and Dialog. */
export function BottomDrawer({
  isOpen,
  onOpenChange,
  ariaLabel,
  children,
  className,
}: BottomDrawerProps) {
  return (
    <ModalOverlay
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      isDismissable
      className="wo-drawer-overlay"
    >
      <Modal className={clsx('wo-drawer', className)}>
        <Dialog aria-label={ariaLabel} className="wo-drawer__dialog">
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
}
