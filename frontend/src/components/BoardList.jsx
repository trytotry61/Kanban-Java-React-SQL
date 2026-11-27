export default function BoardList({ boards, onOpenBoard, onEditBoard, onDeleteBoard }) {
  if (!boards.length) return <p className="text-center text-xs text-slate-400 py-16">Досок пока нет. Создайте первую.</p>;
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-start">
      {boards.map((board) => (
        <div key={board.id} onClick={() => onOpenBoard(board.id)} className="bg-white rounded-2xl p-4 card-shadow border border-slate-100 flex flex-col space-y-3 cursor-pointer hover:-translate-y-0.5 transition-transform">
          <p className="text-sm font-bold text-slate-800">{board.name}</p>
          <p className="text-xs text-slate-400 leading-snug min-h-[32px]">{board.description || 'Без описания'}</p>
          <div className="flex items-center justify-end space-x-3 pt-2 border-t border-slate-50 text-[11px] font-semibold" onClick={(e) => e.stopPropagation()}>
            <button className="text-slate-400 hover:text-slate-700" onClick={() => onEditBoard(board)}>Изменить</button>
            <button className="text-rose-400 hover:text-rose-600" onClick={() => onDeleteBoard(board)}>Удалить</button>
          </div>
        </div>
      ))}
    </div>
  );
}
