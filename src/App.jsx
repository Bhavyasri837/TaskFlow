import { useEffect, useMemo, useState } from "react";
import "./App.css";

// TaskFlow - Professional Task Management Application
// Uses React Hooks + CSS + LocalStorage only.

const STORAGE_KEYS = {
  tasks: "taskflow.tasks",
  darkMode: "taskflow.darkMode",
};

const PRIORITIES = ["High", "Medium", "Low"];
const FILTERS = ["All", "Active", "Completed"];

function todayISODate() {
  // Returns YYYY-MM-DD in local time.
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function isOverdue(task) {
  // Overdue if dueDate exists, not completed, and dueDate < today
  if (!task?.dueDate) return false;
  if (task.completed) return false;
  return task.dueDate < todayISODate();
}

function makeTaskFormEmpty() {
  return {
    title: "",
    priority: "Low",
    dueDate: "",
  };
}

function App() {
  const [tasks, setTasks] = useState(() => {
    const raw = localStorage.getItem(STORAGE_KEYS.tasks);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      // Basic shape guard.
      if (!Array.isArray(parsed)) return [];
      return parsed;
    } catch {
      return [];
    }
  });

  const [darkMode, setDarkMode] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.darkMode);
    return saved === "true";
  });

  const [form, setForm] = useState(makeTaskFormEmpty());
  const [editId, setEditId] = useState(null);

  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  // Persist tasks
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.tasks, JSON.stringify(tasks));
  }, [tasks]);

  // Persist dark mode
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.darkMode, String(darkMode));
  }, [darkMode]);

  // Apply theme to the whole app
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.completed).length;
    const pending = total - completed;
    const overdue = tasks.filter((t) => isOverdue(t)).length;
    return { total, completed, pending, overdue };
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    const q = query.trim().toLowerCase();

    return tasks
      .filter((t) => {
        if (filter === "Active") return !t.completed;
        if (filter === "Completed") return t.completed;
        return true;
      })
      .filter((t) => {
        if (!q) return true;
        return String(t.title || "").toLowerCase().includes(q);
      })
      .sort((a, b) => {
        // Sort: Overdue first (still not completed), then due date ascending, then createdAt desc
        const ao = isOverdue(a);
        const bo = isOverdue(b);
        if (ao !== bo) return ao ? -1 : 1;
        if (a.dueDate || b.dueDate) {
          const ad = a.dueDate || "9999-12-31";
          const bd = b.dueDate || "9999-12-31";
          if (ad !== bd) return ad.localeCompare(bd);
        }
        return (b.createdAt || 0) - (a.createdAt || 0);
      });
  }, [tasks, filter, query]);

  function resetForm() {
    setForm(makeTaskFormEmpty());
    setEditId(null);
  }

  function handleAddOrUpdate(e) {
    e.preventDefault();

    // Validate title not empty
    if (form.title.trim() === "") {
      alert("Task title cannot be empty.");
      return;
    }

    if (editId !== null) {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === editId
            ? {
                ...t,
                title: form.title.trim(),
                priority: form.priority,
                dueDate: form.dueDate || "",
                // createdAt stays the same for edited tasks
              }
            : t
        )
      );
      resetForm();
      return;
    }

    const newTask = {
      id: Date.now(),
      title: form.title.trim(),
      priority: form.priority,
      dueDate: form.dueDate || "",
      completed: false,
      createdAt: Date.now(),
    };

    setTasks((prev) => [newTask, ...prev]);
    resetForm();
  }

  function handleEdit(task) {
    setForm({
      title: task.title || "",
      priority: task.priority || "Low",
      dueDate: task.dueDate || "",
    });
    setEditId(task.id);
    // Scroll to top could be nice, but keep simple.
  }

  function handleDelete(id) {
    setTasks((prev) => prev.filter((t) => t.id !== id));
    if (editId === id) resetForm();
  }

  function toggleComplete(id) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  }

  function priorityClass(priority) {
    if (priority === "High") return "prio-high";
    if (priority === "Medium") return "prio-medium";
    return "prio-low";
  }

  return (
    <div className="tc-app" data-theme={darkMode ? "dark" : "light"}>
      <header className="tc-header">
        <div className="tc-brand">
          <div className="tc-logo" aria-hidden="true">
            <span className="tc-logo-dot" />
          </div>
          <div>
            <h1 className="tc-title">TaskFlow</h1>
            <p className="tc-tagline">Plan smarter, prioritize better, and finish tasks on time.</p>
          </div>
        </div>

        <div className="tc-header-actions">
          <div className="tc-search">
            <label className="tc-sr-only" htmlFor="taskSearch">Search tasks</label>
            <input
              id="taskSearch"
              type="text"
              placeholder="Search by title..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="tc-theme-toggle"
            onClick={() => setDarkMode((v) => !v)}
            aria-pressed={darkMode}
            title="Toggle dark mode"
          >
            <span className="tc-toggle-icon" aria-hidden="true">{darkMode ? "🌙" : "☀️"}</span>
            <span className="tc-toggle-text">{darkMode ? "Dark" : "Light"}</span>
          </button>
        </div>
      </header>

      <section className="tc-dashboard">
        <div className="tc-cards">
          <div className="tc-card">
            <div className="tc-card-head">
              <span className="tc-card-icon">📌</span>
              <span className="tc-card-label">Total Tasks</span>
            </div>
            <div className="tc-card-value">{stats.total}</div>
          </div>

          <div className="tc-card tc-card--completed">
            <div className="tc-card-head">
              <span className="tc-card-icon">✅</span>
              <span className="tc-card-label">Completed</span>
            </div>
            <div className="tc-card-value">{stats.completed}</div>
          </div>

          <div className="tc-card tc-card--pending">
            <div className="tc-card-head">
              <span className="tc-card-icon">⏳</span>
              <span className="tc-card-label">Pending</span>
            </div>
            <div className="tc-card-value">{stats.pending}</div>
          </div>

          <div className={`tc-card tc-card--overdue ${stats.overdue ? "tc-card--warn" : ""}`}>
            <div className="tc-card-head">
              <span className="tc-card-icon">⚠️</span>
              <span className="tc-card-label">Overdue</span>
            </div>
            <div className="tc-card-value">{stats.overdue}</div>
          </div>
        </div>

        <div className="tc-main">
          <aside className="tc-panel tc-panel--form">
            <h2 className="tc-panel-title">{editId !== null ? "Edit Task" : "Add Task"}</h2>
            <form onSubmit={handleAddOrUpdate} className="tc-form">
              <div className="tc-field">
                <label htmlFor="title" className="tc-label">Title</label>
                <input
                  id="title"
                  type="text"
                  placeholder="e.g. Prepare project report"
                  value={form.title}
                  onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                />
              </div>

              <div className="tc-grid">
                <div className="tc-field">
                  <label htmlFor="priority" className="tc-label">Priority</label>
                  <select
                    id="priority"
                    value={form.priority}
                    onChange={(e) => setForm((p) => ({ ...p, priority: e.target.value }))}
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                </div>

                <div className="tc-field">
                  <label htmlFor="dueDate" className="tc-label">Due Date</label>
                  <input
                    id="dueDate"
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                  />
                </div>
              </div>

              <div className="tc-form-actions">
                <button className="tc-btn tc-btn--primary" type="submit">
                  {editId !== null ? "Update Task" : "Add Task"}
                </button>

                {editId !== null && (
                  <button
                    className="tc-btn tc-btn--ghost"
                    type="button"
                    onClick={resetForm}
                  >
                    Cancel
                  </button>
                )}
              </div>

              <p className="tc-help">
                Tip: Mark tasks complete using the checkbox. Overdue tasks are highlighted.
              </p>
            </form>
          </aside>

          <main className="tc-panel tc-panel--list">
            <div className="tc-list-head">
              <h2 className="tc-panel-title">Your Tasks</h2>

              <div className="tc-filters" role="tablist" aria-label="Task filters">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    className={`tc-filter ${filter === f ? "tc-filter--active" : ""}`}
                    onClick={() => setFilter(f)}
                    role="tab"
                    aria-selected={filter === f}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filteredTasks.length === 0 ? (
              <div className="tc-empty">
                <div className="tc-empty-icon">🗂️</div>
                <div className="tc-empty-title">No tasks match your search.</div>
                <div className="tc-empty-sub">Try changing the filter or search term.</div>
              </div>
            ) : (
              <ul className="tc-task-list">
                {filteredTasks.map((t) => {
                  const overdue = isOverdue(t);
                  return (
                    <li
                      key={t.id}
                      className={`tc-task ${overdue ? "tc-task--overdue" : ""} ${t.completed ? "tc-task--done" : ""}`}
                    >
                      <div className="tc-task-left">
                        <input
                          type="checkbox"
                          checked={t.completed}
                          onChange={() => toggleComplete(t.id)}
                          aria-label={t.completed ? "Mark as incomplete" : "Mark as complete"}
                        />

                        <div className="tc-task-meta">
                          <div className="tc-task-title-row">
                            <span className={`tc-priority-badge ${priorityClass(t.priority)}`}>
                              {t.priority}
                            </span>
                            {overdue && <span className="tc-badge tc-badge--warn">Overdue</span>}
                            {t.completed && <span className="tc-badge tc-badge--ok">Completed</span>}
                          </div>

                          <div className={`tc-task-title ${t.completed ? "tc-text-done" : ""}`}>
                            {t.title}
                          </div>

                          <div className="tc-task-details">
                            <span className="tc-detail">
                              <span className="tc-detail-label">Due:</span> {t.dueDate ? t.dueDate : "—"}
                            </span>
                            <span className="tc-detail">
                              <span className="tc-detail-label">Created:</span>{" "}
                              {t.createdAt ? new Date(t.createdAt).toLocaleDateString() : "—"}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="tc-task-actions">
                        <button type="button" className="tc-btn tc-btn--small tc-btn--edit" onClick={() => handleEdit(t)}>
                          Edit
                        </button>
                        <button type="button" className="tc-btn tc-btn--small tc-btn--danger" onClick={() => handleDelete(t.id)}>
                          Delete
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </main>
        </div>
      </section>

      <footer className="tc-footer">
        <span>© 2026 TaskFlow for smoother Task Management.</span>
      </footer>
    </div>
  );
}

export default App;

