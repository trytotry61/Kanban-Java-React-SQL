import { useState } from 'react';
import TaskCard from './TaskCard';
import PriorityPicker from './PriorityPicker';
import { primaryBtn, isDone } from './ui';

export default function KanbanColumn({ column, columnIndex, columnsCount, tasks, canDrag,canEdit, onRenameColumn, onDeleteColumn, onMoveColumn, onMoveTask, onCreateTask, onOpenTask }) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskPriority, setTaskPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const columnIsDone = isDone(column.name);

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const draggedTaskId = Number(e.dataTransfer.getData('text/plain'));
    const cards = [...e.currentTarget.querySelectorAll('[data-card]')].filter((el) => el.dataset.id !== String(draggedTaskId));
    const position = cards.filter((el) => el.getBoundingClientRect().top + el.offsetHeight / 2 < e.clientY).length;
    onMoveTask(draggedTaskId, column.id, position);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim() || isSubmitting) return;
    setIsSubmitting(true);
    const isCreated = await onCreateTask(column.id, { title: taskTitle.trim(), description: '', priority: taskPriority, dueDate });
    setIsSubmitting(false);
    if (isCreated) { setTaskTitle(''); setDueDate(''); setTaskPriority('MEDIUM'); setIsCreating(false); }
  };

  const menuItem = 'px-4 py-2 text-left text-xs font-medium hover:bg-slate-50 disabled:opacity-40';
  return (
    <div className="flex flex-col space-y-4" data-purpose="kanban-column"
      onDragOver={(e) => { if (canDrag) { e.preventDefault(); setIsDragOver(true); } }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setIsDragOver(false); }}
      onDrop={canDrag ? handleDrop : undefined}>
      <div className="flex items-center justify-between px-1 relative">
        <span className="text-xs font-bold text-slate-700">{column.name}{columnIsDone && <i className="fa-solid fa-circle-check text-emerald-500 ml-1.5"></i>}</span>
        {canEdit && <button className="text-slate-400 hover:text-slate-600 text-xs px-1" aria-label="Меню колонки" onClick={() => setIsMenuOpen(!isMenuOpen)}><i className="fa-solid fa-ellipsis"></i></button>}
        {isMenuOpen && (
          <div className="absolute right-0 top-6 z-20 bg-white rounded-xl card-shadow border border-slate-100 flex flex-col min-w-[170px] overflow-hidden" onMouseLeave={() => setIsMenuOpen(false)}>
            <button className={menuItem} onClick={() => { setIsMenuOpen(false); onRenameColumn(column); }}>Переименовать</button>
            <button className={menuItem} disabled={columnIndex === 0} onClick={() => { setIsMenuOpen(false); onMoveColumn(column.id, -1); }}>Сдвинуть влево</button>
            <button className={menuItem} disabled={columnIndex === columnsCount - 1} onClick={() => { setIsMenuOpen(false); onMoveColumn(column.id, 1); }}>Сдвинуть вправо</button>
            <button className={`${menuItem} text-rose-500`} onClick={() => { setIsMenuOpen(false); onDeleteColumn(column); }}>Удалить</button>
          </div>
        )}
      </div>

      {tasks.map((task) => <TaskCard key={task.id} task={task} isDone={columnIsDone} draggable={canDrag} onOpen={onOpenTask} />)}
      {!tasks.length && !isCreating && !isDragOver && <p className="text-center text-[11px] text-slate-400">Задач нет</p>}
      {isDragOver && <div className="border-2 border-dashed border-slate-300/80 rounded-2xl h-28 w-full bg-slate-50/50"></div>}

      {isCreating && (
        <form onSubmit={handleCreate} className="bg-white rounded-2xl p-4 card-shadow border border-slate-100 flex flex-col space-y-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-800">Create New Card</span>
            <button type="button" onClick={() => setIsCreating(false)} className="text-slate-400 hover:text-slate-600" aria-label="Закрыть"><i className="fa-solid fa-xmark text-xs"></i></button>
          </div>
          <input autoFocus required maxLength={150} value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} placeholder="What is the task?"
            className="w-full text-xs text-slate-700 placeholder:text-slate-300 border-0 border-b border-slate-100 pb-2 px-0 focus:ring-0 focus:border-blue-400" />
          <PriorityPicker taskPriority={taskPriority} onChange={setTaskPriority} />
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} aria-label="Срок"
            className="w-full text-[11px] text-slate-500 border-slate-100 rounded-xl focus:ring-0 focus:border-blue-400" />
          <button className={`w-full ${primaryBtn}`} disabled={isSubmitting || !taskTitle.trim()}>{isSubmitting ? '…' : 'Done'}</button>
        </form>
      )}
      {canEdit && <button onClick={() => setIsCreating(true)} className="py-2.5 text-center text-xs font-medium text-slate-400 hover:text-slate-600 hover:bg-slate-100/50 rounded-xl transition">+ Add Card</button>}
    </div>
  );
}
