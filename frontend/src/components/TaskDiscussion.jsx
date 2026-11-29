import { useCallback, useEffect, useRef, useState } from 'react';
import { api, errorText } from '../services/api';
import UserAvatar from './UserAvatar';
import { inputCls, primaryBtn } from './ui';

const MAX_FILE_SIZE = 10 * 1024 * 1024;

const formatSize = (bytes) => {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
  return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
};
const formatDateTime = (iso) =>
  new Date(iso).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function TaskDiscussion({ taskId, taskTitle, currentUser, canEdit, isOwner, onChanged, onActivity, notify }) {
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [isCommentSubmitting, setIsCommentSubmitting] = useState(false);
  const [editingCommentId, setEditingCommentId] = useState(null);
  const [editingText, setEditingText] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  const loadDiscussion = useCallback(async () => {
    try {
      const [loadedComments, loadedAttachments] = await Promise.all([api.getComments(taskId), api.getAttachments(taskId)]);
      setComments(loadedComments);
      setAttachments(loadedAttachments);
    } catch (e) { notify(errorText(e), 'error'); }
  }, [taskId]);

  useEffect(() => { loadDiscussion(); }, [loadDiscussion]);

  const handleAddComment = async () => {
    if (!commentText.trim() || isCommentSubmitting) return;
    setIsCommentSubmitting(true);
    try {
      await api.createComment(taskId, commentText.trim());
      setCommentText('');
      onActivity('COMMENT_ADDED', `прокомментировал(а) задачу «${taskTitle}»`);
      await loadDiscussion();
      onChanged();
    } catch (e) { notify(errorText(e), 'error'); }
    setIsCommentSubmitting(false);
  };

  const handleSaveComment = async (commentId) => {
    if (!editingText.trim()) return;
    try {
      await api.updateComment(commentId, editingText.trim());
      setEditingCommentId(null);
      await loadDiscussion();
    } catch (e) { notify(errorText(e), 'error'); }
  };

  const handleDeleteComment = async (commentId) => {
    try { await api.deleteComment(commentId); await loadDiscussion(); onChanged(); }
    catch (e) { notify(errorText(e), 'error'); }
  };

  const handleUpload = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setIsUploading(true);
    let uploadedCount = 0;
    for (const file of files) {
      if (file.size > MAX_FILE_SIZE) { notify(`«${file.name}» больше 10 МБ`, 'error'); continue; }
      try { await api.uploadAttachment(taskId, file); uploadedCount += 1; }
      catch (error) { notify(errorText(error), 'error'); }
    }
    if (uploadedCount) {
      onActivity('ATTACHMENT_ADDED', `прикрепил(а) файлов: ${uploadedCount} к задаче «${taskTitle}»`);
      await loadDiscussion();
      onChanged();
    }
    setIsUploading(false);
  };

  const handleDownload = async (attachment) => {
    try {
      const url = URL.createObjectURL(await api.downloadAttachment(attachment.id));
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.fileName;
      link.click();
      URL.revokeObjectURL(url);
    } catch (e) { notify('Не удалось скачать файл', 'error'); }
  };

  const handleDeleteAttachment = async (attachmentId) => {
    try { await api.deleteAttachment(attachmentId); await loadDiscussion(); onChanged(); }
    catch (e) { notify(errorText(e), 'error'); }
  };

  const link = 'text-[11px] font-semibold text-slate-400 hover:text-slate-700';

  return (
    <div className="border-t border-slate-100 pt-4 grid grid-cols-1 md:grid-cols-2 gap-6" data-purpose="task-discussion">
      { }
      <section className="flex flex-col space-y-3">
        <span className="text-xs font-bold text-slate-800">Комментарии ({comments.length})</span>
        <div className="flex flex-col space-y-3 max-h-64 overflow-y-auto custom-scrollbar pr-1">
          {!comments.length && <p className="text-[11px] text-slate-400">Комментариев пока нет.</p>}
          {comments.map((comment) => (
            <div key={comment.id} className="flex items-start space-x-2.5">
              <UserAvatar user={{ id: comment.authorId, username: comment.authorName }} size="w-7 h-7" ring={false} />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-700">{comment.authorName}</span> · {formatDateTime(comment.createdAt)}
                  {comment.updatedAt !== comment.createdAt && ' · изменён'}
                </p>
                {editingCommentId === comment.id ? (
                  <div className="flex flex-col space-y-2 mt-1">
                    <textarea rows={2} className={inputCls} value={editingText} onChange={(e) => setEditingText(e.target.value)} />
                    <div className="flex space-x-3">
                      <button type="button" className="text-[11px] font-semibold text-indigo-500" onClick={() => handleSaveComment(comment.id)}>Сохранить</button>
                      <button type="button" className={link} onClick={() => setEditingCommentId(null)}>Отмена</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap break-words">{comment.content}</p>
                    {canEdit && (
                      <div className="flex space-x-3 mt-0.5">
                        {comment.authorId === currentUser.id && (
                          <button type="button" className={link} onClick={() => { setEditingCommentId(comment.id); setEditingText(comment.content); }}>Изменить</button>
                        )}
                        {(comment.authorId === currentUser.id || isOwner) && (
                          <button type="button" className="text-[11px] font-semibold text-rose-400 hover:text-rose-600" onClick={() => handleDeleteComment(comment.id)}>Удалить</button>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
        {canEdit && (
          <div className="flex flex-col space-y-2">
            <textarea rows={2} maxLength={2000} className={inputCls} placeholder="Написать комментарий…" value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); handleAddComment(); } }} />
            <button type="button" className={`${primaryBtn} self-end`} disabled={isCommentSubmitting || !commentText.trim()} onClick={handleAddComment}>
              {isCommentSubmitting ? '…' : 'Отправить'}
            </button>
          </div>
        )}
      </section>

      {/* Файлы */}
      <section className="flex flex-col space-y-3">
        <span className="text-xs font-bold text-slate-800">Файлы ({attachments.length})</span>
        <div className="flex flex-col space-y-2 max-h-64 overflow-y-auto custom-scrollbar pr-1">
          {!attachments.length && <p className="text-[11px] text-slate-400">Файлов пока нет.</p>}
          {attachments.map((attachment) => (
            <div key={attachment.id} className="flex items-center space-x-2.5 bg-slate-50 rounded-xl px-3 py-2">
              <i className="fa-solid fa-paperclip text-slate-400 text-xs"></i>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-700 truncate" title={attachment.fileName}>{attachment.fileName}</p>
                <p className="text-[10px] text-slate-400">{formatSize(attachment.size)} · {attachment.uploaderName}</p>
              </div>
              <button type="button" className={link} onClick={() => handleDownload(attachment)} aria-label="Скачать"><i className="fa-solid fa-download"></i></button>
              {canEdit && (attachment.uploadedById === currentUser.id || isOwner) && (
                <button type="button" className="text-[11px] text-rose-400 hover:text-rose-600" onClick={() => handleDeleteAttachment(attachment.id)} aria-label="Удалить файл"><i className="fa-solid fa-trash"></i></button>
              )}
            </div>
          ))}
        </div>
        {canEdit && (
          <>
            <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleUpload} />
            <button type="button" className="px-4 py-2.5 border border-dashed border-slate-300 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-500 disabled:opacity-50"
              disabled={isUploading} onClick={() => fileInputRef.current.click()}>
              {isUploading ? 'Загрузка…' : '+ Прикрепить файл (до 10 МБ)'}
            </button>
          </>
        )}
      </section>
    </div>
  );
}