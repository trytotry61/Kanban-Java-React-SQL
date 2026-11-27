import { useState } from 'react';
import Modal from './Modal';
import { inputCls, primaryBtn, ghostBtn } from './ui';

// Создание и редактирование доски (editingBoard — доска при редактировании)
export default function CreateBoardModal({ editingBoard, onSubmit, onClose }) {
  const [boardName, setBoardName] = useState(editingBoard?.name || '');
  const [boardDescription, setBoardDescription] = useState(editingBoard?.description || '');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!boardName.trim() || isSubmitting) return;
    setIsSubmitting(true);
    const isSaved = await onSubmit({ name: boardName.trim(), description: boardDescription.trim() });
    if (!isSaved) setIsSubmitting(false);
  };

  return (
    <Modal title={editingBoard ? 'Изменить доску' : 'Новая доска'} onClose={onClose} onSubmit={handleSubmit}>
      <input autoFocus required maxLength={100} className={inputCls} placeholder="Название *" value={boardName} onChange={(e) => setBoardName(e.target.value)} />
      <textarea rows={3} className={inputCls} placeholder="Описание" value={boardDescription} onChange={(e) => setBoardDescription(e.target.value)} />
      <div className="flex justify-end space-x-2">
        <button type="button" className={ghostBtn} onClick={onClose}>Отмена</button>
        <button className={primaryBtn} disabled={isSubmitting || !boardName.trim()}>{isSubmitting ? 'Сохранение…' : 'Done'}</button>
      </div>
    </Modal>
  );
}
