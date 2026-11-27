import { useEffect, useState } from 'react';
import BoardsPage from './pages/BoardsPage';
import BoardView from './pages/BoardView';
import SearchBar from './components/SearchBar';

const getBoardIdFromHash = () => Number(location.hash.replace('#', '')) || null;

export default function App() {
  const [boardId, setBoardId] = useState(getBoardIdFromHash);
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleHashChange = () => { setBoardId(getBoardIdFromHash()); setSearchQuery(''); };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const notify = (text, type = 'success') => {
    if (type === 'error') { setError(text); setTimeout(() => setError(''), 4000); }
    else { setSuccessMessage(text); setTimeout(() => setSuccessMessage(''), 3000); }
  };
  const openBoard = (id) => { location.hash = id ? String(id) : ''; };
  const message = error || successMessage;

  return (
    <div className="w-full max-w-[1540px] mx-auto bg-[#f8fafc]/95 backdrop-blur-md rounded-[32px] overflow-hidden border border-white/80 app-card-shadow min-h-[900px] flex flex-col" data-purpose="app-window">
      <header className="px-8 py-5 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-white/70 backdrop-blur-sm" data-purpose="header-navigation">
        <div className="flex items-center space-x-6 flex-1 sm:flex-none">
          <a href="#" onClick={() => openBoard(null)} className="flex items-center space-x-2 bg-gradient-to-r from-pink-500 to-rose-500 text-white px-3.5 py-1.5 rounded-full shadow-sm shadow-pink-500/20">
            <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">T</div>
            <span className="text-xs font-extrabold tracking-wider">TASK</span>
          </a>
          <SearchBar searchQuery={searchQuery} onSearchChange={setSearchQuery} />
        </div>
        <div className="flex items-center space-x-8 text-sm font-semibold">
          <nav className="hidden md:flex items-center space-x-7">
            <a className="text-pink-600 transition-colors" href="#" onClick={() => openBoard(null)}>Projects</a>
            <a className="text-slate-500 hover:text-slate-800 transition-colors" href="#">Settings</a>
            <a className="text-slate-500 hover:text-slate-800 transition-colors" href="#">Help</a>
          </nav>
          <button aria-label="Notifications" className="relative p-2 text-slate-400 hover:text-slate-600 transition">
            <i className="fa-solid fa-bell text-slate-400 text-lg"></i>
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full border-2 border-white"></span>
          </button>
        </div>
      </header>
      {boardId
        ? <BoardView key={boardId} boardId={boardId} onBack={() => openBoard(null)} notify={notify} searchQuery={searchQuery} />
        : <BoardsPage onOpenBoard={openBoard} notify={notify} searchQuery={searchQuery} />}
      {message && <div role="status" className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] text-white text-xs font-semibold px-5 py-3 rounded-xl shadow-lg ${error ? 'bg-rose-500' : 'bg-slate-800'}`}>{message}</div>}
    </div>
  );
}
