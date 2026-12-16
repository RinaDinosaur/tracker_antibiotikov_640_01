import { Button } from "@/components/Button";
import { Modal, ModalActions } from "@/components/Modal";

interface ConfirmModalProps {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function ConfirmModal({ title, text, confirmLabel, onConfirm, onClose }: ConfirmModalProps) {
  return (
    <Modal title={title} onClose={onClose}>
      <p>{text}</p>
      <ModalActions>
        <Button variant="quiet" onClick={onClose}>Отмена</Button>
        <Button variant="danger" onClick={onConfirm}>{confirmLabel}</Button>
      </ModalActions>
    </Modal>
  );
}
