import axios from 'axios';

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000 });
const getData = (request) => request.then((response) => response.data);

// dueDate: в интерфейсе 'YYYY-MM-DD', в API — LocalDateTime (ISO 8601)
const taskFromApi = (task) => ({ ...task, dueDate: task.dueDate ? String(task.dueDate).slice(0, 10) : '' });
const taskToApi = (task) => ({ ...task, dueDate: task.dueDate ? `${task.dueDate}T00:00:00` : null });
const tasksFromApi = (request) => getData(request).then((tasks) => tasks.map(taskFromApi));

// Маршруты — по стандарту проекта (раздел 11)
export const api = {
  // Доски
  getBoards: () => getData(http.get('/boards')),
  getBoardById: (boardId) => getData(http.get(`/boards/${boardId}`)),
  createBoard: (boardData) => getData(http.post('/boards', boardData)),
  updateBoard: (boardId, boardData) => getData(http.put(`/boards/${boardId}`, boardData)),
  deleteBoard: (boardId) => getData(http.delete(`/boards/${boardId}`)),

  // Колонки
  getColumnsByBoardId: (boardId) => getData(http.get(`/boards/${boardId}/columns`)),
  createColumn: async (boardId, columnData) => {
    const body = { ...columnData, boardId };
    try { return await getData(http.post(`/boards/${boardId}/columns`, body)); }
    catch (e) {
      if (e.response?.status !== 404) throw e; // запасной маршрут, если Backend его использует
      return getData(http.post('/columns', body));
    }
  },
  updateColumn: (columnId, columnData) => getData(http.put(`/columns/${columnId}`, columnData)),
  deleteColumn: (columnId) => getData(http.delete(`/columns/${columnId}`)),

  // Задачи
  getTasksByColumnId: (columnId) => tasksFromApi(http.get(`/columns/${columnId}/tasks`)),
  createTask: async (columnId, taskData) => {
    const body = { ...taskToApi(taskData), columnId };
    try { return taskFromApi(await getData(http.post(`/columns/${columnId}/tasks`, body))); }
    catch (e) {
      if (e.response?.status !== 404) throw e;
      return taskFromApi(await getData(http.post('/tasks', body)));
    }
  },
  updateTask: (taskId, taskData) => getData(http.put(`/tasks/${taskId}`, taskToApi(taskData))),
  deleteTask: (taskId) => getData(http.delete(`/tasks/${taskId}`)),
  moveTask: (taskId, columnId, position, status) => getData(http.put(`/tasks/${taskId}/move`, { columnId, position, status })),

  // История действий
  getActivitiesByBoardId: (boardId) => getData(http.get(`/boards/${boardId}/activities`)),
};

export const errorText = (e) =>
  e.response
    ? `${e.response.data?.message || 'Ошибка сервера'} (${e.response.status}: ${e.config?.method?.toUpperCase()} ${e.config?.url})`
    : 'Сервер недоступен. Убедитесь, что Backend запущен.';
