import { useEffect, useState } from 'react';
import BoardList from '../components/BoardList';
import CreateBoardModal from '../components/CreateBoardModal';
import ConfirmDialog from '../components/ConfirmDialog';
import { primaryBtn, DEFAULT_COLUMN_NAMES } from '../components/ui';
import { api, errorText } from '../services/api';

export default function BoardsPage({ onOpenBoard, notify, searchQuery }) {
  const [boards, setBoards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [isBoardModalOpen, setIsBoardModalOpen] = useState(false);
  const [editingBoard, setEditingBoard] = useState(null);
  const [boardToDelete, setBoardToDelete] = useState(null);

  const loadBoards = async () => {
    try { setError(''); setBoards(await api.getBoards()); }
    catch (e) { setError(errorText(e)); }
    finally { setIsLoading(false); }
  };
  useEffect(() => { loadBoards(); }, []);

  const closeModal = () => { setIsBoardModalOpen(false); setEditingBoard(null); };

  const handleSaveBoard = async (boardData) => {
    try {
      if (editingBoard) {
        await api.updateBoard(editingBoard.id, { ...editingBoard, ...boardData });
      } else {
        // новая доска сразу получает стандартные колонки
        const newBoard = await api.createBoard(boardData);
        for (const [index, columnName] of DEFAULT_COLUMN_NAMES.entries()) {
          await api.createColumn(newBoard.id, { name: columnName, position: index });
        }
      }
      notify(editingBoard ? 'Доска сохранена' : 'Доска создана');
      closeModal(); loadBoards(); return true;
    } catch (e) { notify(errorText(e), 'error'); return false; }
  };

  const handleDeleteBoard = async () => {
    try { await api.deleteBoard(boardToDelete.id); notify('Доска удалена'); loadBoards(); }
    catch (e) { notify(errorText(e), 'error'); }
    setBoardToDelete(null);
  };

  const query = searchQuery.trim().toLowerCase();
  const visibleBoards = boards.filter((board) => !query || (board.name || '').toLowerCase().includes(query));

  return (
    <div className="px-8 pt-7 pb-8 flex-1">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800 tracking-tight">Projects</h1>
        <button className={primaryBtn} onClick={() => setIsBoardModalOpen(true)}>+ Новая доска</button>
      </div>
      {isLoading && <p className="text-center text-xs text-slate-400 py-16">Загрузка…</p>}
      {error && <div className="bg-rose-50 text-rose-600 text-xs rounded-xl p-3 flex items-center justify-between">{error}<button className={primaryBtn} onClick={loadBoards}>Повторить</button></div>}
      {!isLoading && !error && (
        <BoardList boards={visibleBoards} onOpenBoard={onOpenBoard}
          onEditBoard={(board) => { setEditingBoard(board); setIsBoardModalOpen(true); }} onDeleteBoard={setBoardToDelete} />
      )}
      {isBoardModalOpen && <CreateBoardModal editingBoard={editingBoard} onSubmit={handleSaveBoard} onClose={closeModal} />}
      {boardToDelete && <ConfirmDialog message={`Удалить доску «${boardToDelete.name}» со всеми задачами?`} onConfirm={handleDeleteBoard} onCancel={() => setBoardToDelete(null)} />}
    </div>
  );
}
