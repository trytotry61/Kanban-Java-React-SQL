import { PRIORITIES } from './ui';

const AVATAR_COLORS = ['bg-rose-400', 'bg-amber-500', 'bg-cyan-500', 'bg-teal-500', 'bg-rose-500', 'bg-cyan-600'];
const formatDate = (dueDate) => (dueDate ? new Date(`${dueDate}T00:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'No date');
const isOverdue = (dueDate) => dueDate && new Date(`${dueDate}T00:00:00`) < new Date(new Date().toDateString());

// commentsCount / attachmentsCount — необязательные поля, по умолчанию 0
export default function TaskCard({ task, isDone, draggable, onOpen }) {
  const meta = 'flex items-center space-x-1';
  const priority = PRIORITIES[task.priority];
  return (
    <div data-card data-id={task.id} draggable={draggable}
      onDragStart={(e) => { e.dataTransfer.setData('text/plain', String(task.id)); e.currentTarget.classList.add('opacity-50'); }}
      onDragEnd={(e) => e.currentTarget.classList.remove('opacity-50')}
      onClick={() => onOpen(task)}
      className={`bg-white rounded-2xl p-4 card-shadow border border-slate-100 flex flex-col space-y-3 ${draggable ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}>
      <div className="flex items-center justify-between">
        {priority ? <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${priority.badge}`}>{priority.label}</span> : <span />}
        <button className="text-slate-300 hover:text-slate-500" aria-label="Открыть"><i className="fa-solid fa-ellipsis text-xs"></i></button>
      </div>
      <p className={`text-xs font-semibold leading-snug ${isDone ? 'line-through text-slate-400' : 'text-slate-800'}`}>{task.title}</p>
      <div className="flex items-center justify-between pt-2 border-t border-slate-50 text-[10px] text-slate-400 font-medium">
        <div className="flex items-center space-x-3">
          <span className={`${meta} ${isOverdue(task.dueDate) ? 'text-rose-500' : ''}`}><i className="fa-regular fa-calendar text-[11px]"></i> <span>{formatDate(task.dueDate)}</span></span>
          {isDone && <i className="fa-solid fa-circle-check text-[12px] text-emerald-500" title="Завершено"></i>}
          <span className={meta}><i className="fa-regular fa-comment text-[11px]"></i> <span>{task.commentsCount ?? 0}</span></span>
          <span className={meta}><i className="fa-solid fa-paperclip text-[11px]"></i> <span>{task.attachmentsCount ?? 0}</span></span>
        </div>
        <div title={task.assigneeId ? `Исполнитель #${task.assigneeId}` : 'Не назначен'}
          className={`w-5 h-5 rounded-full ${AVATAR_COLORS[(task.assigneeId ?? task.id) % AVATAR_COLORS.length]} text-white flex items-center justify-center`}>
          <i className="fa-solid fa-user text-[8px]"></i>
        </div>
      </div>
    </div>
  );
}
