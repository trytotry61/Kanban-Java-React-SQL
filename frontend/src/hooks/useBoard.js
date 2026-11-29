import { useCallback, useEffect, useState } from 'react';
import { api, errorText } from '../services/api';
import { addActivity, readActivities } from '../services/activityLog';
import { DEFAULT_COLUMN_NAMES, getStatusByColumnName } from '../components/ui';

const byPosition = (a, b) => a.position - b.position;
export default function useBoard(boardId, notify) {
  const [currentBoard, setCurrentBoard] = useState(null);
  const [columns, setColumns] = useState([]);
  const [activities, setActivities] = useState(() => readActivities(boardId));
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
    } catch (e) {
      setError(errorText(e));
    } finally {
      setIsLoading(false);
    }
  }, [boardId]);

  useEffect(() => { setIsLoading(true); loadBoard(); }, [loadBoard]);

  const logActivity = (actionType, description) => setActivities(addActivity(boardId, actionType, description));
  const runAction = async (action, successMessage, activity) => {
    try {
      await action();
      if (successMessage) notify(successMessage);
      if (activity) logActivity(...activity);
      await loadBoard();
      return true;
    } catch (e) {
      notify(errorText(e), 'error');
      return false;
    }
  };

  const columnPayload = (column, changes = {}) => ({ id: column.id, boardId, name: column.name, position: column.position, ...changes });
  const allTasks = () => columns.flatMap((c) => c.tasks);

  return {
    currentBoard, columns, activities, isLoading, error, reloadBoard: loadBoard,

    createColumn: (columnName) =>
      runAction(() => api.createColumn(boardId, { name: columnName, position: columns.length }), 'Колонка создана',
        ['COLUMN_CREATED', `Создана колонка «${columnName}»`]),
    createDefaultColumns: () =>
      runAction(async () => {
        for (const [index, columnName] of DEFAULT_COLUMN_NAMES.entries()) {
          await api.createColumn(boardId, { name: columnName, position: columns.length + index });
        }
      }, 'Колонки созданы', ['COLUMN_CREATED', 'Добавлены стандартные колонки']),
    renameColumn: (columnId, columnName) => {
      const column = columns.find((c) => c.id === columnId);
      return runAction(() => api.updateColumn(columnId, columnPayload(column, { name: columnName })), 'Колонка переименована',
        ['COLUMN_UPDATED', `Колонка «${column.name}» переименована в «${columnName}»`]);
    },
    deleteColumn: (columnId) => {
      const column = columns.find((c) => c.id === columnId);
      return runAction(() => api.deleteColumn(columnId), 'Колонка удалена',
        ['COLUMN_DELETED', `Удалена колонка «${column?.name}»`]);
    },
    moveColumn: (columnId, direction) => {
      const index = columns.findIndex((c) => c.id === columnId);
      const target = index + direction;
      if (target < 0 || target >= columns.length) return;
      return runAction(async () => {
        await api.updateColumn(columns[index].id, columnPayload(columns[index], { position: target }));
        await api.updateColumn(columns[target].id, columnPayload(columns[target], { position: index }));
      }, null, ['COLUMN_UPDATED', `Колонка «${columns[index].name}» перемещена`]);
    },

    saveTask: (columnId, taskData, taskId) => {
      const column = columns.find((c) => c.id === columnId);
      const previousTask = allTasks().find((t) => t.id === taskId);
      const columnChanged = previousTask && previousTask.columnId !== columnId;
      const payload = {
        ...taskData, boardId, columnId, status: getStatusByColumnName(column?.name),
        position: columnChanged || taskData.position == null ? column?.tasks.length ?? 0 : taskData.position,
      };
      const activity = !taskId
        ? ['TASK_CREATED', `Создана задача «${taskData.title}» в «${column?.name}»`]
        : columnChanged
          ? ['TASK_MOVED', `Задача «${taskData.title}» перенесена в «${column?.name}»`]
          : ['TASK_UPDATED', `Изменена задача «${taskData.title}»`];
      return runAction(
        () => (taskId ? api.updateTask(taskId, payload) : api.createTask(columnId, payload)),
        taskId ? 'Задача сохранена' : 'Задача создана', activity
      );
    },
    deleteTask: (taskId) => {
      const task = allTasks().find((t) => t.id === taskId);
      return runAction(() => api.deleteTask(taskId), 'Задача удалена', ['TASK_DELETED', `Удалена задача «${task?.title}»`]);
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
      try {
        for (const changedTask of changed) await api.updateTask(changedTask.id, changedTask); // по очереди — SQLite не любит параллельную запись
        if (!isSameColumn) logActivity('TASK_MOVED', `«${task.title}»: ${sourceColumn.name} → ${targetColumn.name}`);
      } catch (e) {
        notify(errorText(e), 'error');
        loadBoard();
      }
    },
  };
}