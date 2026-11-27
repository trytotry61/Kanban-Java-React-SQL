import Modal from './Modal';
import { ghostBtn, dangerBtn } from './ui';

export default function ConfirmDialog({ message, onConfirm, onCancel }) {
  return (
    <Modal title="Подтверждение" onClose={onCancel} narrow>
      <p className="text-xs text-slate-600">{message}</p>
      <div className="flex justify-end space-x-2">
        <button className={ghostBtn} onClick={onCancel}>Отмена</button>
        <button className={dangerBtn} onClick={onConfirm}>Удалить</button>
      </div>
    </Modal>
  );
}
