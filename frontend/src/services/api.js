import axios from 'axios';

export const TOKEN_KEY = 'authToken';

const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || '/api', timeout: 10000 });
const getData = (request) => request.then((response) => response.data);

http.interceptors.request.use((config) => {
  const authToken = localStorage.getItem(TOKEN_KEY);
  if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
  return config;
});

http.interceptors.response.use((response) => response, (error) => {
  const url = error.config?.url || '';
  if (error.response?.status === 401 && !url.startsWith('/auth/')) window.dispatchEvent(new Event('auth:expired'));
  return Promise.reject(error);
});

const taskFromApi = (task) => ({ ...task, dueDate: task.deadline ? String(task.deadline).slice(0, 10) : '' });
const taskToApi = ({ dueDate, ...task }) => ({ ...task, deadline: dueDate || null });

export const api = {
  register: (registerForm) => getData(http.post('/auth/register', registerForm)),
  login: (loginForm) => getData(http.post('/auth/login', loginForm)),
  getCurrentUser: () => getData(http.get('/auth/me')),
  logout: () => getData(http.post('/auth/logout')),
  getBoards: () => getData(http.get('/boards')),
  getBoardById: (boardId) => getData(http.get(`/boards/${boardId}`)),
  createBoard: (boardData) => getData(http.post('/boards', boardData)),
  updateBoard: (boardId, boardData) => getData(http.put(`/boards/${boardId}`, boardData)),
  deleteBoard: (boardId) => getData(http.delete(`/boards/${boardId}`)),


  getColumnsByBoardId: (boardId) => getData(http.get(`/columns/board/${boardId}`)),
  createColumn: (boardId, columnData) => getData(http.post('/columns', { ...columnData, boardId })),
  updateColumn: (columnId, columnData) => getData(http.put(`/columns/${columnId}`, columnData)),
  deleteColumn: (columnId) => getData(http.delete(`/columns/${columnId}`)),

  getTasksByColumnId: (columnId) => getData(http.get(`/tasks/column/${columnId}`)).then((tasks) => tasks.map(taskFromApi)),
  createTask: (columnId, taskData) => getData(http.post('/tasks', { ...taskToApi(taskData), columnId })).then(taskFromApi),
  updateTask: (taskId, taskData) => getData(http.put(`/tasks/${taskId}`, taskToApi(taskData))),
  deleteTask: (taskId) => getData(http.delete(`/tasks/${taskId}`)),

  getMembers: (boardId) => getData(http.get(`/boards/${boardId}/members`)),
  updateMemberRole: (boardId, userId, role) => getData(http.put(`/boards/${boardId}/members/${userId}`, { role })),
  removeMember: (boardId, userId) => getData(http.delete(`/boards/${boardId}/members/${userId}`)),
  createInvitation: (boardId, invitationData) => getData(http.post(`/boards/${boardId}/invitations`, invitationData)),
  acceptInvitation: (token) => getData(http.post(`/invitations/${token}/accept`)),
  getComments: (taskId) => getData(http.get(`/tasks/${taskId}/comments`)),
    createComment: (taskId, content) => getData(http.post(`/tasks/${taskId}/comments`, { content })),
    updateComment: (commentId, content) => getData(http.put(`/comments/${commentId}`, { content })),
    deleteComment: (commentId) => getData(http.delete(`/comments/${commentId}`)),
    getAttachments: (taskId) => getData(http.get(`/tasks/${taskId}/attachments`)),
    uploadAttachment: (taskId, file) => {
      const formData = new FormData();
      formData.append('file', file);
      return getData(http.post(`/tasks/${taskId}/attachments`, formData, { timeout: 60000 }));
    },
    downloadAttachment: (attachmentId) =>
      http.get(`/attachments/${attachmentId}/download`, { responseType: 'blob', timeout: 60000 }).then((response) => response.data),
    deleteAttachment: (attachmentId) => getData(http.delete(`/attachments/${attachmentId}`)),
    getTaskCounts: (boardId) => getData(http.get(`/boards/${boardId}/task-counts`)),
  getActivitiesByBoardId: (boardId) => getData(http.get(`/boards/${boardId}/activities`)),
  createActivity: (boardId, activityData) => getData(http.post(`/boards/${boardId}/activities`, activityData)),
};

export const errorText = (e) => {
  if (!e.response) return 'Сервер недоступен. Убедитесь, что Backend запущен.';
  if (e.response.data?.message) return e.response.data.message;
  if (e.response.status === 403) return 'Недостаточно прав для этого действия';
  return `Ошибка сервера (${e.response.status}: ${e.config?.method?.toUpperCase()} ${e.config?.url})`;
};