// ВРЕМЕННО: пока Backend не хранит поле tag, метки запоминаются в браузере.
// Как только Backend начнёт отдавать tag в задаче — он имеет приоритет.
const KEY = 'kanban-task-tags';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
export const getTag = (id) => read()[id] || null;
export const setTag = (id, tag) => {
  if (id == null) return;
  const m = read();
  if (tag) m[id] = tag; else delete m[id];
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* ignore */ }
};
