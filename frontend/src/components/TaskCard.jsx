import { useState } from 'react';

const fmt = (d) => (d ? new Date(d + 'T00:00:00').toLocaleDateString(undefined, { dateStyle: 'medium' }) : 'No due date');

export default function TaskCard({ task, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(task);
  const [busy, setBusy] = useState(false);

  const overdue = !task.isCompleted && task.dueDate && task.dueDate < new Date().toISOString().slice(0, 10);

  async function run(fn) {
    setBusy(true);
    try { await fn(); return true; } catch { return false; } finally { setBusy(false); }
  }

  async function save(e) {
    e.preventDefault();
    if (!draft.title.trim()) return;
    const ok = await run(() => onUpdate(task.id, {
      title: draft.title.trim(), description: draft.description, dueDate: draft.dueDate || null,
    }));
    if (ok) setEditing(false);
  }

  if (editing) {
    return (
      <li className="card">
        <form onSubmit={save} aria-label={`Edit ${task.title}`}>
          <label htmlFor={`e-t-${task.id}`}>Title</label>
          <input id={`e-t-${task.id}`} value={draft.title} maxLength={120}
                 onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <label htmlFor={`e-d-${task.id}`}>Description</label>
          <textarea id={`e-d-${task.id}`} rows={2} value={draft.description}
                    onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <label htmlFor={`e-due-${task.id}`}>Due date</label>
          <input id={`e-due-${task.id}`} type="date" value={draft.dueDate || ''}
                 onChange={(e) => setDraft({ ...draft, dueDate: e.target.value })} />
          <div className="actions">
            <button className="btn primary" disabled={busy}>Save</button>
            <button type="button" className="btn" onClick={() => { setDraft(task); setEditing(false); }}>Cancel</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className={`card${task.isCompleted ? ' done' : ''}`}>
      <div className="card-head">
        <input type="checkbox" id={`c-${task.id}`} checked={task.isCompleted} disabled={busy}
               onChange={() => run(() => onUpdate(task.id, { isCompleted: !task.isCompleted }, true))} />
        <label htmlFor={`c-${task.id}`} className="card-title">{task.title}</label>
      </div>
      <p className="card-desc">{task.description || <span className="muted">No description</span>}</p>
      <p className={`due${overdue ? ' overdue' : ''}`}>
        <span aria-hidden="true">📅</span> {fmt(task.dueDate)}{overdue && ' · Overdue'}
      </p>
      <div className="actions">
        <button className="btn" onClick={() => { setDraft(task); setEditing(true); }} disabled={busy}>Edit</button>
        <button className="btn danger" disabled={busy}
                onClick={() => run(() => onDelete(task.id))}>{busy ? 'Working…' : 'Delete'}</button>
      </div>
    </li>
  );
}
