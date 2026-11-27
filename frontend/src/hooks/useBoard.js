import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';
import { DEFAULT_COLUMN_NAMES, getStatusByColumnName } from '../components/ui';

const byPosition = (a, b) => a.position - b.position;

// Вся бизнес-логика доски. Данные приходят только с сервера.
export default function useBoard(boardId, notify) {
  const [currentBoard, setCurrentBoard] = useState(null);
  const [columns, setColumns] = useState([]);
  const [activities, setActivities] = useState(null); // null — API истории недоступен
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBoard = useCallback(async () => {
    try {
      setError('');
      const [board, boardColumns] = await Promise.all([api.getBoardById(boardId), api.getColumnsByBoardId(boardId)]);
      const columnsWithTasks = await Promise.all(
        [...boardColumns].sort(byPosition).map(async (column) => ({
          ...column,
          tasks: (await api.getTasksByColumnId(column.id)).sort(byPosition),
        }))
      );
      setCurrentBoard(board);
      setColumns(columnsWithTasks);
      api.getActivitiesByBoardId(boardId).then(setActivities).catch(() => setActivities(null));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsLoading(false);
    }
  }, [boardId]);

  useEffect(() => { setIsLoading(true); loadBoard(); }, [loadBoard]);

  const runAction = async (action, successMessage) => {
    try {
      await action();
      if (successMessage) notify(successMessage);
      await loadBoard();
      return true;
    } catch (e) {
      notify(errorText(e), 'error');
      return false;
    }
  };

  const columnPayload = (column, changes = {}) => ({ id: column.id, boardId, name: column.name, position: column.position, ...changes });

  return {
    currentBoard, columns, activities, isLoading, error, reloadBoard: loadBoard,

    createColumn: (columnName) =>
      runAction(() => api.createColumn(boardId, { name: columnName, position: columns.length }), 'Колонка создана'),
    createDefaultColumns: () =>
      runAction(async () => {
        for (const [index, columnName] of DEFAULT_COLUMN_NAMES.entries()) {
          await api.createColumn(boardId, { name: columnName, position: columns.length + index });
        }
      }, 'Колонки созданы'),
    renameColumn: (columnId, columnName) => {
      const column = columns.find((c) => c.id === columnId);
      return runAction(() => api.updateColumn(columnId, columnPayload(column, { name: columnName })), 'Колонка переименована');
    },
    deleteColumn: (columnId) => runAction(() => api.deleteColumn(columnId), 'Колонка удалена'),
    moveColumn: (columnId, direction) => {
      const index = columns.findIndex((c) => c.id === columnId);
      const target = index + direction;
      if (target < 0 || target >= columns.length) return;
      return runAction(async () => {
        await api.updateColumn(columns[index].id, columnPayload(columns[index], { position: target }));
        await api.updateColumn(columns[target].id, columnPayload(columns[target], { position: index }));
      });
    },

    saveTask: (columnId, taskData, taskId) => {
      const column = columns.find((c) => c.id === columnId);
      const payload = {
        ...taskData, boardId, columnId, status: getStatusByColumnName(column?.name),
        position: taskData.position ?? column?.tasks.length ?? 0,
      };
      return runAction(
        () => (taskId ? api.updateTask(taskId, payload) : api.createTask(columnId, payload)),
        taskId ? 'Задача сохранена' : 'Задача создана'
      );
    },
    deleteTask: (taskId) => runAction(() => api.deleteTask(taskId), 'Задача удалена'),
    moveTask: async (taskId, targetColumnId, position) => {
      let movedTask;
      setColumns((prev) => {
        const without = prev.map((c) => ({ ...c, tasks: c.tasks.filter((t) => (t.id === taskId ? ((movedTask = t), false) : true)) }));
        return without.map((c) => {
          if (c.id !== targetColumnId || !movedTask) return c;
          const tasks = [...c.tasks];
          tasks.splice(position, 0, { ...movedTask, columnId: targetColumnId });
          return { ...c, tasks };
        });
      });
      const target = columns.find((c) => c.id === targetColumnId);
      try { await api.moveTask(taskId, targetColumnId, position, getStatusByColumnName(target?.name)); }
      catch (e) { notify(errorText(e), 'error'); loadBoard(); }
    },
  };
}
