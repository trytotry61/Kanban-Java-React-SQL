export default function Modal({ title, onClose, onSubmit, children, narrow, wide }) {
  const Tag = onSubmit ? 'form' : 'div';
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/30 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <Tag onSubmit={onSubmit} onClick={(e) => e.stopPropagation()}
        className={`bg-white rounded-2xl p-6 w-full ${wide ? 'max-w-2xl' : narrow ? 'max-w-sm' : 'max-w-md'} card-shadow border border-slate-100 flex flex-col space-y-4 max-h-[92vh] overflow-y-auto`}>
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-800">{title}</span>
          <button type="button" onClick={onClose} aria-label="Закрыть" className="text-slate-400 hover:text-slate-600"><i className="fa-solid fa-xmark text-xs"></i></button>
        </div>
        {children}
      </Tag>
    </div>
  );
}
