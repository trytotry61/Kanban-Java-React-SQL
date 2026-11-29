import { useEffect, useState } from 'react';
import BoardsPage from './pages/BoardsPage';
import BoardView from './pages/BoardView';
import AuthPage from './pages/AuthPage';
import SearchBar from './components/SearchBar';
import UserAvatar from './components/UserAvatar';
import { api, errorText, TOKEN_KEY } from './services/api';

// #12 — доска, #invite/TOKEN — приглашение
const parseHash = () => {
  const hash = location.hash.replace('#', '');
  if (hash.startsWith('invite/')) return { boardId: null, inviteToken: hash.slice(7) };
  return { boardId: Number(hash) || null, inviteToken: null };
};

export default function App() {
  const [route, setRoute] = useState(parseHash);
  const [currentUser, setCurrentUser] = useState(null);
  const [isAuthChecking, setIsAuthChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));
  const [searchQuery, setSearchQuery] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [error, setError] = useState('');
  const isAuthenticated = Boolean(currentUser);

  const notify = (text, type = 'success') => {
    if (type === 'error') { setError(text); setTimeout(() => setError(''), 4000); }
    else { setSuccessMessage(text); setTimeout(() => setSuccessMessage(''), 3000); }
  };
  const openBoard = (id) => { location.hash = id ? String(id) : ''; };

  const clearAuth = () => { localStorage.removeItem(TOKEN_KEY); setCurrentUser(null); };
  const handleAuthSuccess = ({ user, token }) => { localStorage.setItem(TOKEN_KEY, token); setCurrentUser(user); };
  const handleLogout = () => { api.logout().catch(() => {}); clearAuth(); location.hash = ''; };

  useEffect(() => {
    const handleHashChange = () => { setRoute(parseHash()); setSearchQuery(''); };
    const handleAuthExpired = () => clearAuth();
    window.addEventListener('hashchange', handleHashChange);
    window.addEventListener('auth:expired', handleAuthExpired);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.removeEventListener('auth:expired', handleAuthExpired);
    };
  }, []);

  // проверяем сохранённый токен при запуске
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api.getCurrentUser().then(setCurrentUser).catch(clearAuth).finally(() => setIsAuthChecking(false));
  }, []);

  // принимаем приглашение, когда пользователь вошёл
  useEffect(() => {
    if (!currentUser || !route.inviteToken) return;
    api.acceptInvitation(route.inviteToken)
      .then((data) => { notify('Вы присоединились к доске'); location.hash = String(data.boardId); })
      .catch((e) => { notify(errorText(e), 'error'); location.hash = ''; });
  }, [currentUser, route.inviteToken]);

  const message = error || successMessage;
  const toast = message && (
    <div role="status" className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-[60] text-white text-xs font-semibold px-5 py-3 rounded-xl shadow-lg ${error ? 'bg-rose-500' : 'bg-slate-800'}`}>{message}</div>
  );

  if (isAuthChecking) return <p className="text-center text-xs text-slate-500 py-24">Загрузка…</p>;
  if (!isAuthenticated) return <><AuthPage onAuthSuccess={handleAuthSuccess} hasInvite={Boolean(route.inviteToken)} />{toast}</>;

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
        <div className="flex items-center space-x-6 text-sm font-semibold">
          <nav className="hidden md:flex items-center space-x-7">
            <a className="text-pink-600 transition-colors" href="#" onClick={() => openBoard(null)}>Projects</a>
            <a className="text-slate-500 hover:text-slate-800 transition-colors" href="#">Settings</a>
            <a className="text-slate-500 hover:text-slate-800 transition-colors" href="#">Help</a>
          </nav>
          <div className="flex items-center space-x-2">
            <UserAvatar user={currentUser} ring={false} />
            <span className="hidden sm:block text-xs font-semibold text-slate-700">{currentUser.username}</span>
            <button onClick={handleLogout} className="text-[11px] font-semibold text-slate-400 hover:text-rose-500">Выйти</button>
          </div>
        </div>
      </header>
      {route.inviteToken
        ? <p className="text-center text-xs text-slate-400 py-24">Присоединяемся к доске…</p>
        : route.boardId
          ? <BoardView key={route.boardId} boardId={route.boardId} currentUser={currentUser} onBack={() => openBoard(null)} notify={notify} searchQuery={searchQuery} />
          : <BoardsPage onOpenBoard={openBoard} notify={notify} searchQuery={searchQuery} />}
      {toast}
    </div>
  );
}