import { useMemo, useState } from 'react';
import useBoard from '../hooks/useBoard';
import KanbanColumn from '../components/KanbanColumn';
import Sidebar from '../components/Sidebar';
import Modal from '../components/Modal';
import TaskModal from '../components/TaskModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { inputCls, primaryBtn, ghostBtn, DEFAULT_COLUMN_NAMES } from '../components/ui';

const selectCls = 'text-xs bg-slate-100/80 border-transparent rounded-full py-1.5 pl-3 pr-8 font-medium focus:bg-white focus:border-pink-300 focus:ring-2 focus:ring-pink-200';
const avatarCls = 'w-8 h-8 rounded-full ring-2 ring-white flex items-center justify-center text-white text-[11px] font-bold shadow-sm';

export default function BoardView({ boardId, onBack, notify, searchQuery }) {
  const board = useBoard(boardId, notify);
  const [columnFilter, setColumnFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState('none');
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [currentTask, setCurrentTask] = useState(null);
  const [taskColumnId, setTaskColumnId] = useState(null);
  const [isColumnModalOpen, setIsColumnModalOpen] = useState(false);
  const [editingColumnId, setEditingColumnId] = useState(null);
  const [columnName, setColumnName] = useState('');
  const [confirmAction, setConfirmAction] = useState(null); // { message, onConfirm }

  const isFiltered = searchQuery.trim() || sortOrder !== 'none' || columnFilter !== 'all';

  // поиск, фильтр и сортировка работают только на клиенте и не меняют данные в БД
  const visibleColumns = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return board.columns
      .filter((column) => columnFilter === 'all' || String(column.id) === columnFilter)
      .map((column) => {
        let tasks = column.tasks.filter((task) => !query || task.title.toLowerCase().includes(query) || (task.dueDate || '').includes(query));
        if (sortOrder !== 'none') {
          tasks = [...tasks].sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999') * (sortOrder === 'asc' ? 1 : -1));
        }
        return { ...column, visibleTasks: tasks };
      });
  }, [board.columns, searchQuery, columnFilter, sortOrder]);

  if (board.isLoading) return <p className="text-center text-xs text-slate-400 py-24">Загрузка…</p>;
  if (board.error) return <div className="m-8 bg-rose-50 text-rose-600 text-xs rounded-xl p-3 flex items-center justify-between">{board.error}<button className={primaryBtn} onClick={board.reloadBoard}>Повторить</button></div>;

  const openTaskModal = (task, columnId) => { setCurrentTask(task); setTaskColumnId(columnId); setIsTaskModalOpen(true); };
  const closeTaskModal = () => { setIsTaskModalOpen(false); setCurrentTask(null); };
  const openColumnModal = (column) => { setEditingColumnId(column?.id ?? null); setColumnName(column?.name || ''); setIsColumnModalOpen(true); };

  const handleSaveColumn = async (e) => {
    e.preventDefault();
    const name = columnName.trim();
    if (!name) return;
    await (editingColumnId ? board.renameColumn(editingColumnId, name) : board.createColumn(name));
    setIsColumnModalOpen(false);
  };

  return (
    <>
      <div className="px-8 pt-7 pb-4 flex flex-wrap gap-3 items-center justify-between" data-purpose="board-header">
        <div>
          <button onClick={onBack} className="text-[11px] font-semibold text-pink-600 mb-1"><i className="fa-solid fa-arrow-left text-[10px]"></i> Projects</button>
          <h1 className="text-2xl font-bold text-slate-800 tracking-tight">{board.currentBoard.name}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select className={selectCls} value={columnFilter} onChange={(e) => setColumnFilter(e.target.value)} aria-label="Колонка">
            <option value="all">Все колонки</option>
            {board.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
          </select>
          <select className={selectCls} value={sortOrder} onChange={(e) => setSortOrder(e.target.value)} aria-label="Сортировка">
            <option value="none">Без сортировки</option>
            <option value="asc">Срок ↑</option>
            <option value="desc">Срок ↓</option>
          </select>
          <button className="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2" onClick={() => openColumnModal(null)}>+ Колонка</button>
          {/* Участники — демо; появятся с API /boards/{boardId}/members */}
          <div className="flex items-center -space-x-1.5" data-purpose="avatar-group">
            <div className={`${avatarCls} bg-amber-400`}>JD</div>
            <div className={`${avatarCls} bg-pink-500`}>SK</div>
            <div className={`${avatarCls} bg-teal-500`}>AL</div>
            <button aria-label="Add Member" className="w-8 h-8 rounded-full border border-dashed border-slate-300 bg-white hover:bg-slate-50 text-slate-400 ring-2 ring-white flex items-center justify-center"><i className="fa-solid fa-plus text-[10px]"></i></button>
          </div>
        </div>
      </div>
      {isFiltered && <p className="px-8 text-[11px] text-slate-400">Перетаскивание отключено, пока активен поиск, фильтр или сортировка.</p>}

      <div className="flex-1 grid grid-cols-12 px-8 pb-8 pt-3 gap-7 overflow-x-auto custom-scrollbar" data-purpose="board-grid">
        <div className="col-span-12 lg:col-span-9 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-start" data-purpose="kanban-columns-container">
          {visibleColumns.map((column, columnIndex) => (
            <KanbanColumn key={column.id} column={column} columnIndex={columnIndex} columnsCount={visibleColumns.length}
              tasks={column.visibleTasks} canDrag={!isFiltered}
              onRenameColumn={openColumnModal} onMoveColumn={board.moveColumn} onMoveTask={board.moveTask}
              onDeleteColumn={(c) => setConfirmAction({ message: `Удалить колонку «${c.name}» и её задачи?`, onConfirm: () => board.deleteColumn(c.id) })}
              onCreateTask={(columnId, taskData) => board.saveTask(columnId, taskData)}
              onOpenTask={(task) => openTaskModal(task, column.id)} />
          ))}
          {!board.columns.length && (
            <div className="col-span-full text-center py-16 space-y-3">
              <p className="text-xs text-slate-400">На доске пока нет колонок.</p>
              <button className={primaryBtn} onClick={board.createDefaultColumns}>Добавить: {DEFAULT_COLUMN_NAMES.join(' · ')}</button>
            </div>
          )}
        </div>
        <Sidebar columns={board.columns} activities={board.activities} />
      </div>

      {isTaskModalOpen && (
        <TaskModal currentTask={currentTask} columns={board.columns} columnId={taskColumnId} onClose={closeTaskModal}
          onSubmit={async (taskData) => {
            const isSaved = await board.saveTask(taskData.columnId, { ...currentTask, ...taskData }, currentTask?.id);
            if (isSaved) closeTaskModal();
            return isSaved;
          }}
          onDelete={() => setConfirmAction({ message: 'Удалить задачу?', onConfirm: async () => { await board.deleteTask(currentTask.id); closeTaskModal(); } })} />
      )}
      {isColumnModalOpen && (
        <Modal narrow title={editingColumnId ? 'Переименовать колонку' : 'Новая колонка'} onClose={() => setIsColumnModalOpen(false)} onSubmit={handleSaveColumn}>
          <input autoFocus required className={inputCls} value={columnName} onChange={(e) => setColumnName(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            {DEFAULT_COLUMN_NAMES.map((name) => <button type="button" key={name} onClick={() => setColumnName(name)} className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 hover:bg-slate-200">{name}</button>)}
          </div>
          <div className="flex justify-end space-x-2"><button type="button" className={ghostBtn} onClick={() => setIsColumnModalOpen(false)}>Отмена</button><button className={primaryBtn}>Done</button></div>
        </Modal>
      )}
      {confirmAction && <ConfirmDialog message={confirmAction.message} onCancel={() => setConfirmAction(null)} onConfirm={async () => { await confirmAction.onConfirm(); setConfirmAction(null); }} />}
    </>
  );
}
