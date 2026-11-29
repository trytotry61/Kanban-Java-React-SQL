import axios from 'axios';

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000 });
const getData = (request) => request.then((response) => response.data);

// Backend хранит срок в поле deadline (строка 'YYYY-MM-DD'), в интерфейсе используется dueDate
const taskFromApi = (task) => ({ ...task, dueDate: task.deadline ? String(task.deadline).slice(0, 10) : '' });
const taskToApi = ({ dueDate, ...task }) => ({ ...task, deadline: dueDate || null });

export const api = {
  // Доски
  getBoards: () => getData(http.get('/boards')),
  getBoardById: (boardId) => getData(http.get(`/boards/${boardId}`)),
  createBoard: (boardData) => getData(http.post('/boards', boardData)),
  updateBoard: (boardId, boardData) => getData(http.put(`/boards/${boardId}`, boardData)),
  deleteBoard: (boardId) => getData(http.delete(`/boards/${boardId}`)),

  // Колонки
  getColumnsByBoardId: (boardId) => getData(http.get(`/columns/board/${boardId}`)),
  createColumn: (boardId, columnData) => getData(http.post('/columns', { ...columnData, boardId })),
  updateColumn: (columnId, columnData) => getData(http.put(`/columns/${columnId}`, columnData)),
  deleteColumn: (columnId) => getData(http.delete(`/columns/${columnId}`)),

  // Задачи
  getTasksByColumnId: (columnId) => getData(http.get(`/tasks/column/${columnId}`)).then((tasks) => tasks.map(taskFromApi)),
  createTask: (columnId, taskData) => getData(http.post('/tasks', { ...taskToApi(taskData), columnId })).then(taskFromApi),
  updateTask: (taskId, taskData) => getData(http.put(`/tasks/${taskId}`, taskToApi(taskData))),
  deleteTask: (taskId) => getData(http.delete(`/tasks/${taskId}`)),

  // История действий (в Backend пока нет — Sidebar покажет демо-записи)
  getActivitiesByBoardId: (boardId) => getData(http.get(`/boards/${boardId}/activities`)),
};

export const errorText = (e) =>
  e.response
    ? `${e.response.data?.message || 'Ошибка сервера'} (${e.response.status}: ${e.config?.method?.toUpperCase()} ${e.config?.url})`
    : 'Сервер недоступен. Убедитесь, что Backend запущен.';