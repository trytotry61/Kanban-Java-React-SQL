import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorText } from '../services/api';
import { DEFAULT_COLUMN_NAMES, getStatusByColumnName } from '../components/ui';

const byPosition = (a, b) => a.position - b.position;
const POLL_INTERVAL_MS = 5000;

// Вся бизнес-логика доски. Данные приходят только с сервера и обновляются каждые 5 секунд.
export default function useBoard(boardId, notify, currentUser) {
  const [currentBoard, setCurrentBoard] = useState(null);
  const [columns, setColumns] = useState([]);
  const [members, setMembers] = useState([]);
  const [activities, setActivities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const isBusyRef = useRef(false);     // идёт наша запись — опрос не мешает
  const isPausedRef = useRef(false);   // открыто окно
  const isDraggingRef = useRef(false); // тащим карточку

  const loadBoard = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setError('');
      const [board, boardColumns, boardMembers] = await Promise.all([
        api.getBoardById(boardId), api.getColumnsByBoardId(boardId), api.getMembers(boardId),
      ]);
      const columnsWithTasks = await Promise.all(
        [...boardColumns].sort(byPosition).map(async (column) => ({
          ...column,
          tasks: (await api.getTasksByColumnId(column.id)).sort(byPosition),
        }))
      );
      setCurrentBoard(board);
      setColumns(columnsWithTasks);
      setMembers(boardMembers);
      api.getActivitiesByBoardId(boardId).then(setActivities).catch(() => {});
    } catch (e) {
      // фоновый опрос не показывает ошибки, кроме потери доступа к доске
      if (!isSilent || [403, 404].includes(e.response?.status)) setError(errorText(e));
    } finally {
      setIsLoading(false);
    }
  }, [boardId]);

  useEffect(() => { setIsLoading(true); loadBoard(); }, [loadBoard]);

  useEffect(() => {
    const onDragStart = () => { isDraggingRef.current = true; };
    const onDragEnd = () => { isDraggingRef.current = false; };
    document.addEventListener('dragstart', onDragStart);
    document.addEventListener('dragend', onDragEnd);
    const timerId = setInterval(() => {
      if (document.hidden || isBusyRef.current || isPausedRef.current || isDraggingRef.current) return;
      loadBoard(true);
    }, POLL_INTERVAL_MS);
    return () => {
      clearInterval(timerId);
      document.removeEventListener('dragstart', onDragStart);
      document.removeEventListener('dragend', onDragEnd);
    };
  }, [loadBoard]);

  const logActivity = (actionType, description) =>
    api.createActivity(boardId, { actionType, description })
      .then(() => api.getActivitiesByBoardId(boardId))
      .then(setActivities)
      .catch(() => {});

  // activity = [actionType, description] — записывается в журнал после успешного запроса
  const runAction = async (action, successMessage, activity) => {
    isBusyRef.current = true;
    try {
      await action();
      if (successMessage) notify(successMessage);
      if (activity) logActivity(...activity);
      await loadBoard(true);
      return true;
    } catch (e) {
      notify(errorText(e), 'error');
      return false;
    } finally {
      isBusyRef.current = false;
    }
  };

  const columnPayload = (column, changes = {}) => ({ id: column.id, boardId, name: column.name, position: column.position, ...changes });
  const allTasks = () => columns.flatMap((c) => c.tasks);
  const currentRole = members.find((m) => m.userId === currentUser?.id)?.role ?? null;

  return {
    currentBoard, columns, members, activities, isLoading, error, currentRole,
    canEdit: currentRole === 'OWNER' || currentRole === 'EDITOR',
    reloadBoard: loadBoard,
    setPollingPaused: (isPaused) => { isPausedRef.current = isPaused; },

    // Участники
    inviteMember: async (email, role) => {
      try {
        const invitation = await api.createInvitation(boardId, { email, role });
        notify('Приглашение создано');
        return invitation;
      } catch (e) { notify(errorText(e), 'error'); return null; }
    },
    changeMemberRole: (userId, role) => runAction(() => api.updateMemberRole(boardId, userId, role), 'Роль изменена'),
    removeMember: (userId) => runAction(() => api.removeMember(boardId, userId), 'Участник удалён'),

    // Колонки
    createColumn: (columnName) =>
      runAction(() => api.createColumn(boardId, { name: columnName, position: columns.length }), 'Колонка создана',
        ['COLUMN_CREATED', `создал(а) колонку «${columnName}»`]),
    createDefaultColumns: () =>
      runAction(async () => {
        for (const [index, columnName] of DEFAULT_COLUMN_NAMES.entries()) {
          await api.createColumn(boardId, { name: columnName, position: columns.length + index });
        }
      }, 'Колонки созданы', ['COLUMN_CREATED', 'добавил(а) стандартные колонки']),
    renameColumn: (columnId, columnName) => {
      const column = columns.find((c) => c.id === columnId);
      return runAction(() => api.updateColumn(columnId, columnPayload(column, { name: columnName })), 'Колонка переименована',
        ['COLUMN_UPDATED', `переименовал(а) колонку «${column.name}» в «${columnName}»`]);
    },
    deleteColumn: (columnId) => {
      const column = columns.find((c) => c.id === columnId);
      return runAction(() => api.deleteColumn(columnId), 'Колонка удалена', ['COLUMN_DELETED', `удалил(а) колонку «${column?.name}»`]);
    },
    moveColumn: (columnId, direction) => {
      const index = columns.findIndex((c) => c.id === columnId);
      const target = index + direction;
      if (target < 0 || target >= columns.length) return;
      return runAction(async () => {
        await api.updateColumn(columns[index].id, columnPayload(columns[index], { position: target }));
        await api.updateColumn(columns[target].id, columnPayload(columns[target], { position: index }));
      }, null, ['COLUMN_UPDATED', `переместил(а) колонку «${columns[index].name}»`]);
    },

    // Задачи
    saveTask: (columnId, taskData, taskId) => {
      const column = columns.find((c) => c.id === columnId);
      const previousTask = allTasks().find((t) => t.id === taskId);
      const columnChanged = previousTask && previousTask.columnId !== columnId;
      const payload = {
        ...taskData, boardId, columnId, status: getStatusByColumnName(column?.name),
        position: columnChanged || taskData.position == null ? column?.tasks.length ?? 0 : taskData.position,
      };
      const activity = !taskId
        ? ['TASK_CREATED', `создал(а) задачу «${taskData.title}» в «${column?.name}»`]
        : columnChanged
          ? ['TASK_MOVED', `перенёс(ла) задачу «${taskData.title}» в «${column?.name}»`]
          : ['TASK_UPDATED', `изменил(а) задачу «${taskData.title}»`];
      return runAction(
        () => (taskId ? api.updateTask(taskId, payload) : api.createTask(columnId, payload)),
        taskId ? 'Задача сохранена' : 'Задача создана', activity
      );
    },
    deleteTask: (taskId) => {
      const task = allTasks().find((t) => t.id === taskId);
      return runAction(() => api.deleteTask(taskId), 'Задача удалена', ['TASK_DELETED', `удалил(а) задачу «${task?.title}»`]);
    },

    // В Backend нет отдельного адреса move: пересчитываем позиции и сохраняем изменённые задачи через PUT /tasks/{id}
    moveTask: async (taskId, targetColumnId, position) => {
      const sourceColumn = columns.find((c) => c.tasks.some((t) => t.id === taskId));
      const targetColumn = columns.find((c) => c.id === targetColumnId);
      if (!sourceColumn || !targetColumn) return;

      const task = sourceColumn.tasks.find((t) => t.id === taskId);
      const targetTasks = targetColumn.tasks.filter((t) => t.id !== taskId);
      targetTasks.splice(Math.max(0, Math.min(position, targetTasks.length)), 0,
        { ...task, columnId: targetColumnId, status: getStatusByColumnName(targetColumn.name) });

      const isSameColumn = sourceColumn.id === targetColumnId;
      const sourceTasks = isSameColumn ? [] : sourceColumn.tasks.filter((t) => t.id !== taskId);
      const renumber = (tasks) => tasks.map((t, index) => ({ ...t, position: index }));
      const newTarget = renumber(targetTasks);
      const newSource = renumber(sourceTasks);

      setColumns((prev) => prev.map((c) =>
        c.id === targetColumnId ? { ...c, tasks: newTarget } : c.id === sourceColumn.id && !isSameColumn ? { ...c, tasks: newSource } : c));

      const original = allTasks();
      const changed = [...newTarget, ...newSource].filter((t) => {
        const before = original.find((o) => o.id === t.id);
        return !before || before.position !== t.position || before.columnId !== t.columnId;
      });
      isBusyRef.current = true;
      try {
        for (const changedTask of changed) await api.updateTask(changedTask.id, changedTask); // по очереди — SQLite не любит параллельную запись
        if (!isSameColumn) logActivity('TASK_MOVED', `перенёс(ла) «${task.title}»: ${sourceColumn.name} → ${targetColumn.name}`);
      } catch (e) {
        notify(errorText(e), 'error');
        loadBoard(true);
      } finally {
        isBusyRef.current = false;
      }
    },
  };
}