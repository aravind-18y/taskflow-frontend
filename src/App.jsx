import { useEffect, useState } from "react";
import {
  CheckCircle2, Trash2, Coffee, LogOut,
  Play, Pause, RotateCcw, Loader2
} from "lucide-react";

const API_BASE_URL = "https://taskflow-backend-ubco.onrender.com";

// Wrapper that retries once if the server was sleeping (Render cold start)
async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const config = {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  };
  try {
    const res = await fetch(url, config);
    return res;
  } catch (err) {
    // Render free tier sleeps — wait 3s and retry once
    await new Promise((r) => setTimeout(r, 3000));
    return fetch(url, config);
  }
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [userName, setUserName] = useState(localStorage.getItem("username") || "User");
  const [tasks, setTasks] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authForm, setAuthForm] = useState({ username: "", password: "" });
  const [taskForm, setTaskForm] = useState({ title: "", priority: "Medium", category: "Personal" });
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [waking, setWaking] = useState(false); // Render cold-start indicator

  // Timer Logic
  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    } else if (timeLeft === 0) {
      clearInterval(interval);
      setIsActive(false);
      alert("Pomodoro session complete! Take a break.");
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  // Fetch Tasks
  useEffect(() => {
    if (token) {
      apiFetch("/tasks", { headers: { "x-access-token": token } })
        .then((res) => {
          if (res.status === 401) { logout(); return null; }
          return res.json();
        })
        .then((data) => {
          if (data && Array.isArray(data)) setTasks(data);
        })
        .catch(() => setError("Could not reach server. Please try again."));
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    setWaking(false);

    // Show "waking up" message after 2s if still waiting (Render cold start)
    const wakingTimer = setTimeout(() => setWaking(true), 2000);

    try {
      const endpoint = isRegisterMode ? "/register" : "/login";
      const res = await apiFetch(endpoint, {
        method: "POST",
        body: JSON.stringify(authForm),
      });
      clearTimeout(wakingTimer);
      setWaking(false);

      const data = await res.json();

      if (isRegisterMode) {
        if (res.ok) {
          alert("Registered successfully! Please log in.");
          setIsRegisterMode(false);
          setAuthForm({ username: "", password: "" });
        } else {
          setError(data.message || "Registration failed.");
        }
      } else {
        if (data.token) {
          localStorage.setItem("token", data.token);
          localStorage.setItem("username", data.username);
          setToken(data.token);
          setUserName(data.username);
        } else {
          setError(data.message || "Login failed. Check your credentials.");
        }
      }
    } catch {
      clearTimeout(wakingTimer);
      setWaking(false);
      setError("Cannot reach server. Make sure the backend is running on Render.");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const res = await apiFetch("/tasks", {
        method: "POST",
        headers: { "x-access-token": token },
        body: JSON.stringify(taskForm),
      });
      if (res.ok) {
        const newTask = await res.json();
        setTasks([...tasks, newTask]);
        setShowModal(false);
        setTaskForm({ title: "", priority: "Medium", category: "Personal" });
      } else {
        const data = await res.json();
        setError(data.message || "Failed to create task.");
      }
    } catch {
      setError("Could not reach server.");
    }
  };

  const handleToggle = async (taskId) => {
    try {
      const res = await apiFetch(`/tasks/${taskId}/toggle`, {
        method: "PUT",
        headers: { "x-access-token": token },
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks(tasks.map((t) => (t.id === taskId ? { ...t, status: updated.status } : t)));
      }
    } catch {
      setError("Could not update task.");
    }
  };

  const handleDelete = async (taskId) => {
    try {
      const res = await apiFetch(`/tasks/${taskId}`, {
        method: "DELETE",
        headers: { "x-access-token": token },
      });
      if (res.ok) setTasks(tasks.filter((t) => t.id !== taskId));
    } catch {
      setError("Could not delete task.");
    }
  };

  const logout = () => {
    localStorage.clear();
    setToken(null);
    setTasks([]);
    setIsActive(false);
    setTimeLeft(25 * 60);
  };

  const formatTime = (s) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  const priorityColor = {
    High: "text-rose-500 bg-rose-50",
    Medium: "text-amber-500 bg-amber-50",
    Low: "text-emerald-500 bg-emerald-50",
  };

  // --- AUTH SCREEN ---
  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6">
        <form
          onSubmit={handleAuth}
          className="bg-slate-800 p-10 rounded-3xl w-full max-w-md text-white border border-slate-700"
        >
          <h2 className="text-3xl font-black mb-2 text-center">
            {isRegisterMode ? "Create Account" : "Welcome Back"}
          </h2>
          <p className="text-slate-400 text-center mb-8">
            {isRegisterMode ? "Start managing your tasks" : "Sign in to TaskFlow"}
          </p>

          {error && (
            <div className="bg-rose-500/20 border border-rose-500 text-rose-300 rounded-xl p-3 mb-4 text-sm">
              {error}
            </div>
          )}

          {waking && (
            <div className="bg-amber-500/20 border border-amber-500 text-amber-300 rounded-xl p-3 mb-4 text-sm flex items-center gap-2">
              <Loader2 size={14} className="animate-spin" />
              Server is waking up (Render free tier). Please wait a moment...
            </div>
          )}

          <input
            required
            className="w-full bg-slate-700 p-4 rounded-xl mb-4 outline-none focus:ring-2 focus:ring-indigo-500"
            placeholder="Username"
            value={authForm.username}
            onChange={(e) => setAuthForm({ ...authForm, username: e.target.value })}
          />
          <input
            required
            type="password"
            placeholder="Password"
            className="w-full bg-slate-700 p-4 rounded-xl mb-6 outline-none focus:ring-2 focus:ring-indigo-500"
            value={authForm.password}
            onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 py-4 rounded-xl font-bold flex items-center justify-center gap-2 transition-colors"
          >
            {loading && <Loader2 size={18} className="animate-spin" />}
            {loading ? "Please wait..." : isRegisterMode ? "Create Account" : "Sign In"}
          </button>
          <p
            onClick={() => { setIsRegisterMode(!isRegisterMode); setError(""); }}
            className="text-center mt-6 text-slate-400 cursor-pointer hover:text-white transition-colors"
          >
            {isRegisterMode
              ? "Already have an account? Login"
              : "Need an account? Register"}
          </p>
        </form>
      </div>
    );
  }

  // --- DASHBOARD ---
  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white p-6 flex flex-col justify-between">
        <div>
          <h1 className="text-2xl font-black mb-10 text-indigo-400">TaskFlow</h1>
          {/* Pomodoro Timer */}
          <div className="bg-slate-800 p-4 rounded-2xl text-center mb-6">
            <p className="text-slate-400 text-xs uppercase tracking-widest mb-2">Pomodoro</p>
            <h2 className="text-4xl font-bold mb-4 font-mono">{formatTime(timeLeft)}</h2>
            <div className="flex justify-center gap-2">
              <button
                onClick={() => setIsActive(!isActive)}
                className="p-2 bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors"
              >
                {isActive ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button
                onClick={() => { setIsActive(false); setTimeLeft(25 * 60); }}
                className="p-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
              >
                <RotateCcw size={16} />
              </button>
            </div>
          </div>
          {/* Progress */}
          <div className="bg-slate-800 p-4 rounded-2xl">
            <p className="text-slate-400 text-xs uppercase tracking-widest mb-3">Progress</p>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-slate-300">Completed</span>
              <span className="font-bold text-emerald-400">
                {tasks.filter((t) => t.status === "Completed").length}/{tasks.length}
              </span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-2">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all"
                style={{
                  width: tasks.length
                    ? `${(tasks.filter((t) => t.status === "Completed").length / tasks.length) * 100}%`
                    : "0%",
                }}
              />
            </div>
          </div>
        </div>
        <button
          onClick={logout}
          className="flex items-center gap-2 text-rose-400 hover:text-rose-300 font-bold transition-colors"
        >
          <LogOut size={20} /> Logout
        </button>
      </aside>

      {/* Main */}
      <main className="flex-1 p-10 overflow-auto">
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-4xl font-black text-slate-800">Welcome, {userName}!</h2>
            <p className="text-slate-400 mt-1">
              {tasks.length === 0
                ? "No tasks yet — add one to get started."
                : `${tasks.filter((t) => t.status === "Pending").length} tasks pending`}
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-xl font-bold transition-colors"
          >
            + New Task
          </button>
        </header>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-600 rounded-xl p-4 mb-6 text-sm">
            {error}
          </div>
        )}

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b">
              <tr>
                <th className="p-4 text-slate-500 font-semibold text-sm">Done</th>
                <th className="p-4 text-slate-500 font-semibold text-sm">Task</th>
                <th className="p-4 text-slate-500 font-semibold text-sm">Priority</th>
                <th className="p-4 text-slate-500 font-semibold text-sm">Category</th>
                <th className="p-4 text-slate-500 font-semibold text-sm">Delete</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((task) => (
                <tr key={task.id} className="border-b last:border-0 hover:bg-slate-50 transition-colors">
                  <td className="p-4">
                    <button
                      onClick={() => handleToggle(task.id)}
                      className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-colors ${task.status === "Completed"
                          ? "bg-emerald-500 border-emerald-500 text-white"
                          : "border-slate-300 hover:border-indigo-400"
                        }`}
                    >
                      {task.status === "Completed" && <CheckCircle2 size={14} />}
                    </button>
                  </td>
                  <td className="p-4">
                    <span className={`font-semibold ${task.status === "Completed" ? "line-through text-slate-400" : "text-slate-800"}`}>
                      {task.title}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full ${priorityColor[task.priority] || priorityColor["Medium"]}`}>
                      {task.priority || "Medium"}
                    </span>
                  </td>
                  <td className="p-4 text-slate-500 text-sm">{task.category || "Personal"}</td>
                  <td className="p-4">
                    <button
                      onClick={() => handleDelete(task.id)}
                      className="text-slate-300 hover:text-rose-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {tasks.length === 0 && (
            <div className="p-16 text-center text-slate-400">
              <Coffee className="mx-auto mb-3 opacity-20" size={40} />
              <p className="font-medium">No tasks yet. Add one above!</p>
            </div>
          )}
        </div>
      </main>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-white p-8 rounded-3xl w-full max-w-md shadow-xl">
            <h3 className="text-2xl font-bold mb-6">Create New Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <input
                required
                className="w-full bg-slate-100 p-4 rounded-xl outline-none focus:ring-2 focus:ring-indigo-400"
                placeholder="What needs to be done?"
                value={taskForm.title}
                onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
              />
              <div className="flex gap-4">
                <select
                  className="flex-1 bg-slate-100 p-4 rounded-xl outline-none"
                  value={taskForm.priority}
                  onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}
                >
                  <option>High</option>
                  <option>Medium</option>
                  <option>Low</option>
                </select>
                <select
                  className="flex-1 bg-slate-100 p-4 rounded-xl outline-none"
                  value={taskForm.category}
                  onChange={(e) => setTaskForm({ ...taskForm, category: e.target.value })}
                >
                  <option>Work</option>
                  <option>Personal</option>
                  <option>Study</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-xl font-bold transition-colors"
              >
                Add Task
              </button>
              <button
                type="button"
                onClick={() => { setShowModal(false); setError(""); }}
                className="w-full text-slate-400 hover:text-slate-600 font-bold mt-2 transition-colors"
              >
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}