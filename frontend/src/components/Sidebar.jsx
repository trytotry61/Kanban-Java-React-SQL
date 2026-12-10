import { useEffect, useState } from 'react';
import { isDone } from './ui';

const BAR_COLORS = ['bg-pink-500', 'bg-blue-500', 'bg-indigo-500', 'bg-amber-500'];
const ACTION_STYLE = {
  TASK_CREATED: ['fa-solid fa-plus', 'bg-amber-500/10 text-amber-500'],
  TASK_UPDATED: ['fa-solid fa-pen', 'bg-indigo-500/10 text-indigo-500'],
  TASK_MOVED: ['fa-solid fa-arrow-right', 'bg-emerald-500/10 text-emerald-500'],
  TASK_DELETED: ['fa-solid fa-trash', 'bg-rose-500/10 text-rose-500'],
  COMMENT_ADDED: ['fa-regular fa-comment', 'bg-emerald-500/10 text-emerald-500'],
  DEFAULT: ['fa-solid fa-table-columns', 'bg-indigo-500/10 text-indigo-500'],
  ATTACHMENT_ADDED: ['fa-solid fa-paperclip', 'bg-amber-500/10 text-amber-500'],
};

const formatRelativeTime = (createdAt, now) => {
  const minutes = Math.floor((now - new Date(createdAt)) / 60000);
  if (minutes < 1) return 'только что';
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  return new Date(createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' });
};

export default function Sidebar({ columns, activities = [] }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timerId = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timerId);
  }, []);

  const totalTasks = columns.reduce((sum, column) => sum + column.tasks.length, 0);
  const doneTasks = columns.filter((column) => isDone(column.name)).reduce((sum, column) => sum + column.tasks.length, 0);
  const donePercent = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const today = new Date(new Date().toDateString());
  const overdueCount = columns.filter((column) => !isDone(column.name))
    .flatMap((column) => column.tasks)
    .filter((task) => task.dueDate && new Date(`${task.dueDate}T00:00:00`) < today).length;

  return (
    <aside className="col-span-12 lg:col-span-3 lg:border-l border-slate-200/70 lg:pl-7 flex flex-col space-y-8" data-purpose="right-sidebar">
      <section>
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-xs font-bold text-slate-800">Task Progress</h2>
          <span className="text-[11px] font-bold text-emerald-600">{donePercent}%</span>
        </div>
        <p className="text-[11px] text-slate-400 mb-5">Выполнено {doneTasks} из {totalTasks}</p>
        <div className="space-y-4">
          {columns.map((column, index) => (
            <div key={column.id}>
              <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
                <span className="text-slate-700">{column.name}</span>
                <span className="text-slate-400 text-[11px]">{column.tasks.length}/{totalTasks}</span>
              </div>
              <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                <div className={`${isDone(column.name) ? 'bg-emerald-500' : BAR_COLORS[index % BAR_COLORS.length]} h-1.5 rounded-full transition-all duration-500`}
                  style={{ width: `${totalTasks ? (column.tasks.length / totalTasks) * 100 : 0}%` }}></div>
              </div>
            </div>
          ))}
          {!columns.length && <p className="text-[11px] text-slate-400">Добавьте колонки, чтобы видеть прогресс.</p>}
          {overdueCount > 0 && <p className="text-[11px] font-semibold text-rose-500"><i className="fa-regular fa-clock"></i> Просрочено: {overdueCount}</p>}
        </div>
      </section>

      <section>
        <h2 className="text-xs font-bold text-slate-800 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {!activities.length && <p className="text-[11px] text-slate-400">Пока нет действий. Они появятся, когда вы начнёте работать с доской.</p>}
          {activities.slice(0, 6).map((activity) => {
            const [icon, tone] = ACTION_STYLE[activity.actionType] || ACTION_STYLE.DEFAULT;
            return (
              <div key={activity.id} className="flex items-start space-x-3">
                <div className={`w-7 h-7 rounded-full ${tone} flex items-center justify-center shrink-0 mt-0.5`}><i className={`${icon} text-xs`}></i></div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-700 leading-snug"><span className="font-semibold text-slate-800">{activity.username}</span> {activity.description}</p>
                  <span className="text-[10px] text-slate-400">{formatRelativeTime(activity.createdAt, now)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}