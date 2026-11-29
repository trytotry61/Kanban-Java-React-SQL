import { useState } from 'react';
import Modal from './Modal';
import PriorityPicker from './PriorityPicker';
import TaskDiscussion from './TaskDiscussion';
import { inputCls, primaryBtn, ghostBtn } from './ui';
export default function TaskModal({ currentTask, columns, columnId, currentUser, canEdit, isOwner, onChanged, onActivity, notify, onSubmit, onDelete, onClose }) {
  const [taskTitle, setTaskTitle] = useState(currentTask?.title || '');
  const [taskDescription, setTaskDescription] = useState(currentTask?.description || '');
  const [taskPriority, setTaskPriority] = useState(currentTask?.priority || 'MEDIUM');
  const [dueDate, setDueDate] = useState(currentTask?.dueDate || '');
  const [taskColumnId, setTaskColumnId] = useState(currentTask?.columnId || columnId);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim() || isSubmitting) return;
    setIsSubmitting(true);
    const isSaved = await onSubmit({
      title: taskTitle.trim(), description: taskDescription, priority: taskPriority,
      dueDate, columnId: Number(taskColumnId),
    });
    if (!isSaved) setIsSubmitting(false);
  };

  return (
    <Modal wide={Boolean(currentTask)} title={currentTask ? 'Задача' : 'Create New Card'} onClose={onClose} onSubmit={handleSubmit}>
      <input autoFocus required maxLength={150} className={inputCls} placeholder="What is the task?" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} />
      <textarea rows={4} className={inputCls} placeholder="Описание" value={taskDescription} onChange={(e) => setTaskDescription(e.target.value)} />
      <PriorityPicker taskPriority={taskPriority} onChange={setTaskPriority} />
      <div className="grid grid-cols-2 gap-3">
        <label className="text-[10px] font-bold text-slate-400 space-y-1 block">Срок
          <input type="date" className={inputCls} value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
        <label className="text-[10px] font-bold text-slate-400 space-y-1 block">Колонка
          <select className={inputCls} value={taskColumnId} onChange={(e) => setTaskColumnId(e.target.value)}>
            {columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
          </select></label>
      </div>
      <div className="flex justify-end space-x-2">
        {currentTask && <button type="button" onClick={onDelete} className="px-4 py-2.5 text-rose-500 hover:bg-rose-50 rounded-xl text-xs font-semibold">Удалить</button>}
        <button type="button" className={ghostBtn} onClick={onClose}>Отмена</button>
        <button className={primaryBtn} disabled={isSubmitting || !taskTitle.trim()}>{isSubmitting ? 'Сохранение…' : 'Done'}</button>
      </div>
      {currentTask && (
        <TaskDiscussion taskId={currentTask.id} taskTitle={currentTask.title} currentUser={currentUser}
          canEdit={canEdit} isOwner={isOwner} onChanged={onChanged} onActivity={onActivity} notify={notify} />
      )}
    </Modal>
  );
}