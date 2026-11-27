import { PRIORITIES, isDone } from './ui';

// Демо-данные: показываются, пока API /boards/{boardId}/activities не отвечает
const DEMO_ACTIVITIES = [
  { id: 1, actionType: 'TASK_CREATED', description: 'Andrea uploaded 3 documents' },
  { id: 2, actionType: 'COMMENT_ADDED', description: 'Karen leave some comments' },
  { id: 3, actionType: 'TASK_UPDATED', description: 'Karen change project descriptions' },
  { id: 4, actionType: 'TASK_CREATED', description: 'Andrea uploaded 3 documents' },
  { id: 5, actionType: 'COMMENT_ADDED', description: 'Karen leave some comments' },
];
const ACTION_STYLE = {
  COMMENT_ADDED: ['fa-regular fa-comment', 'bg-emerald-500/10 text-emerald-500'],
  TASK_UPDATED: ['fa-solid fa-pen', 'bg-indigo-500/10 text-indigo-500'],
  TASK_MOVED: ['fa-solid fa-right-left', 'bg-indigo-500/10 text-indigo-500'],
  DEFAULT: ['fa-solid fa-paperclip', 'bg-amber-500/10 text-amber-500'],
};
const formatDate = (createdAt) => (createdAt ? new Date(createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'Aug 10');

export default function Sidebar({ columns, activities }) {
  const allTasks = columns.flatMap((column) => column.tasks.map((task) => ({ ...task, isDone: isDone(column.name) })));
  const shownActivities = activities?.length ? activities.slice(0, 5) : activities === null ? DEMO_ACTIVITIES : [];

  return (
    <aside className="col-span-12 lg:col-span-3 lg:border-l border-slate-200/70 lg:pl-7 flex flex-col space-y-8" data-purpose="right-sidebar">
      <section>
        <h2 className="text-xs font-bold text-slate-800 mb-5">Task Progress</h2>
        <div className="space-y-4">
          {Object.entries(PRIORITIES).map(([key, { label, bar }]) => {
            const tasks = allTasks.filter((task) => task.priority === key);
            const doneCount = tasks.filter((task) => task.isDone).length;
            return (
              <div key={key}>
                <div className="flex justify-between items-center text-xs mb-1.5 font-medium">
                  <span className="text-slate-700">{label}</span>
                  <span className="text-slate-400 text-[11px]">{doneCount}/{tasks.length}</span>
                </div>
                <div className="w-full bg-slate-200/80 rounded-full h-1.5 overflow-hidden">
                  <div className={`${bar} h-1.5 rounded-full`} style={{ width: `${tasks.length ? (doneCount / tasks.length) * 100 : 0}%` }}></div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      <section>
        <h2 className="text-xs font-bold text-slate-800 mb-4">Recent Activity</h2>
        <div className="space-y-4">
          {!shownActivities.length && <p className="text-[11px] text-slate-400">Пока нет действий.</p>}
          {shownActivities.map((activity) => {
            const [icon, tone] = ACTION_STYLE[activity.actionType] || ACTION_STYLE.DEFAULT;
            return (
              <div key={activity.id} className="flex items-start space-x-3">
                <div className={`w-7 h-7 rounded-full ${tone} flex items-center justify-center shrink-0 mt-0.5`}><i className={`${icon} text-xs`}></i></div>
                <div className="flex-1">
                  <p className="text-xs font-medium text-slate-700 leading-snug">{activity.description}</p>
                  <span className="text-[10px] text-slate-400">{formatDate(activity.createdAt)}</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </aside>
  );
}
