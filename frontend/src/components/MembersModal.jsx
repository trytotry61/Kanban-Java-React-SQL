import { useState } from 'react';
import Modal from './Modal';
import UserAvatar from './UserAvatar';
import { inputCls, primaryBtn } from './ui';

const ROLE_LABELS = { OWNER: 'Владелец', EDITOR: 'Редактор', VIEWER: 'Наблюдатель' };

export default function MembersModal({ members, currentUser, currentRole, onInvite, onChangeRole, onRemoveMember, onClose }) {
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('EDITOR');
  const [inviteLink, setInviteLink] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const isOwner = currentRole === 'OWNER';

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!inviteEmail.trim() || isSubmitting) return;
    setIsSubmitting(true);
    const invitation = await onInvite(inviteEmail.trim(), inviteRole);
    setIsSubmitting(false);
    if (invitation) {
      setInviteLink(`${location.origin}${location.pathname}#invite/${invitation.token}`);
      setInviteEmail('');
      setIsCopied(false);
    }
  };

  const copyLink = async () => {
    try { await navigator.clipboard.writeText(inviteLink); setIsCopied(true); } catch { /* ignore */ }
  };

  return (
    <Modal title="Участники доски" onClose={onClose}>
      <div className="flex flex-col space-y-3">
        {members.map((member) => {
          const isSelf = member.userId === currentUser.id;
          return (
            <div key={member.userId} className="flex items-center space-x-3">
              <UserAvatar user={member} ring={false} />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-800 truncate">{member.username}{isSelf && ' (вы)'}</p>
                <p className="text-[10px] text-slate-400 truncate">{member.email}</p>
              </div>
              {isOwner && member.role !== 'OWNER' ? (
                <select className="text-[11px] rounded-lg border-slate-200 py-1 pl-2 pr-7" value={member.role}
                  onChange={(e) => onChangeRole(member.userId, e.target.value)}>
                  <option value="EDITOR">{ROLE_LABELS.EDITOR}</option>
                  <option value="VIEWER">{ROLE_LABELS.VIEWER}</option>
                </select>
              ) : (
                <span className="text-[11px] font-semibold text-slate-500">{ROLE_LABELS[member.role]}</span>
              )}
              {((isOwner && member.role !== 'OWNER') || (isSelf && member.role !== 'OWNER')) && (
                <button className="text-[11px] font-semibold text-rose-400 hover:text-rose-600" onClick={() => onRemoveMember(member)}>
                  {isSelf ? 'Выйти' : 'Убрать'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {isOwner && (
        <form onSubmit={handleInvite} className="border-t border-slate-100 pt-4 flex flex-col space-y-3">
          <span className="text-xs font-bold text-slate-800">Пригласить по почте</span>
          <input type="email" required className={inputCls} placeholder="email@example.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} />
          <div className="flex space-x-2">
            <select className={`${inputCls} flex-1`} value={inviteRole} onChange={(e) => setInviteRole(e.target.value)}>
              <option value="EDITOR">Редактор — может менять задачи</option>
              <option value="VIEWER">Наблюдатель — только просмотр</option>
            </select>
            <button className={primaryBtn} disabled={isSubmitting || !inviteEmail.trim()}>Создать ссылку</button>
          </div>
          {inviteLink && (
            <div className="flex flex-col space-y-2">
              <p className="text-[11px] text-slate-500">Отправьте ссылку человеку. Он должен зарегистрироваться с этой же почтой.</p>
              <div className="flex space-x-2">
                <input readOnly className={`${inputCls} flex-1`} value={inviteLink} onFocus={(e) => e.target.select()} />
                <button type="button" onClick={copyLink} className={primaryBtn}>{isCopied ? 'Готово' : 'Копировать'}</button>
              </div>
            </div>
          )}
        </form>
      )}
    </Modal>
  );
}