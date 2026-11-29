export const inputCls = 'w-full text-xs text-slate-700 placeholder:text-slate-300 rounded-xl border-slate-200 focus:border-pink-300 focus:ring-2 focus:ring-pink-200';
export const primaryBtn = 'px-4 py-2.5 bg-indigo-500 hover:bg-indigo-600 active:bg-indigo-700 text-white rounded-xl text-xs font-semibold shadow-sm shadow-indigo-500/25 transition disabled:opacity-50';
export const ghostBtn = 'px-4 py-2.5 text-slate-500 hover:bg-slate-100 rounded-xl text-xs font-semibold transition';
export const dangerBtn = 'px-4 py-2.5 bg-rose-500 hover:bg-rose-600 text-white rounded-xl text-xs font-semibold transition';

// Приоритеты (стандарт: LOW | MEDIUM | HIGH | URGENT) — метки на карточках
export const PRIORITIES = {
  LOW: { label: 'Low', badge: 'bg-emerald-50 text-emerald-600', bar: 'bg-emerald-500' },
  MEDIUM: { label: 'Medium', badge: 'bg-blue-50 text-blue-600', bar: 'bg-blue-500' },
  HIGH: { label: 'High', badge: 'bg-pink-50 text-pink-600', bar: 'bg-pink-500' },
  URGENT: { label: 'Urgent', badge: 'bg-rose-50 text-rose-600', bar: 'bg-rose-500' },
};

export const DEFAULT_COLUMN_NAMES = ['К выполнению', 'В процессе', 'На проверке', 'Завершено'];

// «Завершённая» колонка определяется по названию
export const isDone = (columnName = '') => /заверш|готов|done|complet|^выполнено$/i.test(columnName.trim());

// Статус задачи (стандарт: TODO | IN_PROGRESS | REVIEW | DONE) по названию колонки
export const getStatusByColumnName = (columnName = '') => {
  if (isDone(columnName)) return 'DONE';
  if (/процесс|progress/i.test(columnName)) return 'IN_PROGRESS';
  if (/проверк|review/i.test(columnName)) return 'REVIEW';
  return 'TODO';
};
