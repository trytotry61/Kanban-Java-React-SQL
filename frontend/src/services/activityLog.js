const MAX_ITEMS = 30;
const storageKey = (boardId) => `kanban-activity-${boardId}`;
export const readActivities = (boardId) => {
  try { return JSON.parse(localStorage.getItem(storageKey(boardId))) || []; } catch { return []; }
};

export const addActivity = (boardId, actionType, description) => {
  const activity = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    boardId, actionType, description, createdAt: new Date().toISOString(),
  };
  const activities = [activity, ...readActivities(boardId)].slice(0, MAX_ITEMS);
  try { localStorage.setItem(storageKey(boardId), JSON.stringify(activities)); } catch { /* ignore */ }
  return activities;
};