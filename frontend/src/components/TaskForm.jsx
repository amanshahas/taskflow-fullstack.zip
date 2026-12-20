import { useState } from 'react';

export default function TaskForm({ onCreate }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    if (!title.trim()) return setError('Title is required.');
    setError('');
    setBusy(true);
    try {
      await onCreate({ title: title.trim(), description, dueDate: dueDate || null });
      setTitle(''); setDescription(''); setDueDate('');
    } catch { /* toast already shown by parent */ }
    finally { setBusy(false); }
  }

  return (
    <form className="task-form" onSubmit={submit} noValidate aria-label="Add a task">
      <div className="field">
        <label htmlFor="t-title">Title</label>
        <input id="t-title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)}
               aria-invalid={!!error} aria-describedby={error ? 't-err' : undefined} />
        {error && <span id="t-err" className="field-error">{error}</span>}
      </div>
      <div className="field">
        <label htmlFor="t-desc">Description</label>
        <textarea id="t-desc" rows={2} maxLength={1000} value={description}
                  onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="field">
        <label htmlFor="t-due">Due date</label>
        <input id="t-due" type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
      </div>
      <button className="btn primary" disabled={busy}>{busy ? 'Adding…' : 'Add task'}</button>
    </form>
  );
}
