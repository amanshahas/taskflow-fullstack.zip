import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { useToast } from '../components/Toasts.jsx';
import SkeletonGrid from '../components/Skeleton.jsx';
import TaskForm from '../components/TaskForm.jsx';
import TaskCard from '../components/TaskCard.jsx';

export default function Dashboard() {
  const { user, request, logout } = useAuth();
  const { notify } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      setTasks(await request('/tasks'));
    } catch (e) {
      setLoadError(e.message);
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Each handler re-throws so child components can reset their busy state.
  async function create(payload) {
    try {
      const task = await request('/tasks', { method: 'POST', body: payload });
      setTasks((t) => [task, ...t]);
      notify('Task added.', 'success');
    } catch (e) { notify(`Could not add task: ${e.message}`, 'error'); throw e; }
  }

  async function update(id, changes, isToggle = false) {
    try {
      const saved = await request(`/tasks/${id}`, { method: isToggle ? 'PATCH' : 'PUT', body: changes });
      setTasks((t) => t.map((x) => (x.id === id ? saved : x)));
      if (!isToggle) notify('Task updated.', 'success');
    } catch (e) { notify(`Could not update task: ${e.message}`, 'error'); throw e; }
  }

  // UI state changes ONLY after the server confirms deletion (204).
  async function remove(id) {
    try {
      await request(`/tasks/${id}`, { method: 'DELETE' });
      setTasks((t) => t.filter((x) => x.id !== id));
      notify('Task deleted.', 'success');
    } catch (e) { notify(`Could not delete task: ${e.message}`, 'error'); throw e; }
  }

  const remaining = tasks.filter((t) => !t.isCompleted).length;

  return (
    <div className="layout">
      <header className="topbar">
        <h1>TaskFlow</h1>
        <div className="topbar-right">
          <span className="muted">{user.email}</span>
          <button className="btn" onClick={() => logout()}>Log out</button>
        </div>
      </header>
      <main>
        <section aria-labelledby="add-h" className="panel">
          <h2 id="add-h">New task</h2>
          <TaskForm onCreate={create} />
        </section>
        <section aria-labelledby="list-h">
          <h2 id="list-h">Your tasks {!loading && <small className="muted">({remaining} open)</small>}</h2>
          {loading ? <SkeletonGrid /> : loadError ? (
            <div className="banner" role="alert">
              {loadError} <button className="btn" onClick={load}>Retry</button>
            </div>
          ) : tasks.length === 0 ? (
            <p className="muted empty">No tasks yet. Add your first one above.</p>
          ) : (
            <ul className="grid">
              {tasks.map((t) => <TaskCard key={t.id} task={t} onUpdate={update} onDelete={remove} />)}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
