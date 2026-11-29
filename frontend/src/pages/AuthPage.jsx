import { useState } from 'react';
import { api, errorText } from '../services/api';
import { inputCls, primaryBtn } from '../components/ui';

export default function AuthPage({ onAuthSuccess, hasInvite }) {
  const [isRegisterMode, setIsRegisterMode] = useState(hasInvite);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [registerForm, setRegisterForm] = useState({ username: '', email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setAuthError('');
    try {
      onAuthSuccess(await (isRegisterMode ? api.register(registerForm) : api.login(loginForm)));
    } catch (error) {
      setAuthError(errorText(error));
      setIsSubmitting(false);
    }
  };

  const form = isRegisterMode ? registerForm : loginForm;
  const setField = (field) => (e) => (isRegisterMode ? setRegisterForm : setLoginForm)({ ...form, [field]: e.target.value });

  return (
    <form onSubmit={handleSubmit} className="max-w-sm mx-auto bg-white rounded-3xl p-8 card-shadow border border-slate-100 flex flex-col space-y-4">
      <div className="flex items-center space-x-2 self-center bg-gradient-to-r from-pink-500 to-rose-500 text-white px-3.5 py-1.5 rounded-full">
        <div className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center font-bold text-xs">T</div>
        <span className="text-xs font-extrabold tracking-wider">TASK</span>
      </div>
      <h1 className="text-lg font-bold text-slate-800 text-center">{isRegisterMode ? 'Регистрация' : 'Вход'}</h1>
      {hasInvite && <p className="text-[11px] text-slate-500 text-center">Вас пригласили на доску. Войдите или зарегистрируйтесь с почтой из приглашения.</p>}
      {isRegisterMode && <input required className={inputCls} placeholder="Имя пользователя" value={form.username} onChange={setField('username')} />}
      <input required type="email" className={inputCls} placeholder="Почта" value={form.email} onChange={setField('email')} />
      <input required type="password" minLength={6} className={inputCls} placeholder="Пароль (от 6 символов)" value={form.password} onChange={setField('password')} />
      {authError && <p className="text-[11px] text-rose-500">{authError}</p>}
      <button className={primaryBtn} disabled={isSubmitting}>{isSubmitting ? '…' : isRegisterMode ? 'Создать аккаунт' : 'Войти'}</button>
      <button type="button" className="text-[11px] font-semibold text-slate-400 hover:text-slate-700"
        onClick={() => { setIsRegisterMode(!isRegisterMode); setAuthError(''); }}>
        {isRegisterMode ? 'Уже есть аккаунт? Войти' : 'Нет аккаунта? Зарегистрироваться'}
      </button>
    </form>
  );
}