import { useEffect, useState } from "react";
import { LayoutDashboard, CheckCircle2, Trash2, Plus, Coffee, LogOut, Play, Pause, RotateCcw } from "lucide-react";

const API_BASE_URL = "https://taskflow-backend-9vod.onrender.com";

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

  // Timer Logic
  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    else if (timeLeft === 0) { clearInterval(interval); setIsActive(false); alert("Session complete!"); }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  // Fetch Tasks
  useEffect(() => {
    if (token) {
      fetch(`${API_BASE_URL}/tasks`, { headers: { "x-access-token": token } })
        .then(res => res.json())
        .then(data => Array.isArray(data) ? setTasks(data) : logout())
        .catch(() => console.error("API Error"));
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    const endpoint = isRegisterMode ? "/register" : "/login";
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(authForm),
    });
    const data = await res.json();
    if (isRegisterMode) {
      alert("Success! Now please Login.");
      setIsRegisterMode(false);
    } else if (data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("username", data.username);
      setToken(data.token);
      setUserName(data.username);
    } else {
      alert(data.message);
    }
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE_URL}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-access-token": token },
      body: JSON.stringify(taskForm),
    });
    if (res.ok) {
      const newTask = await res.json();
      setTasks([...tasks, newTask]);
      setShowModal(false);
      setTaskForm({ title: "", priority: "Medium", category: "Personal" });
    }
  };

  const logout = () => { localStorage.clear(); setToken(null); };
  const formatTime = (s) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6">
        <form onSubmit={handleAuth} className="bg-slate-800 p-10 rounded-3xl w-full max-w-md text-white border border-slate-700">
          <h2 className="text-3xl font-black mb-8 text-center">{isRegisterMode ? "Sign Up" : "Sign In"}</h2>
          <input required className="w-full bg-slate-700 p-4 rounded-xl mb-4" placeholder="Username" onChange={e => setAuthForm({...authForm, username: e.target.value})} />
          <input required type="password" placeholder="Password" className="w-full bg-slate-700 p-4 rounded-xl mb-6" onChange={e => setAuthForm({...authForm, password: e.target.value})} />
          <button type="submit" className="w-full bg-indigo-600 py-4 rounded-xl font-bold">Continue</button>
          <p onClick={() => setIsRegisterMode(!isRegisterMode)} className="text-center mt-6 text-slate-400 cursor-pointer">
            {isRegisterMode ? "Already have an account? Login" : "Need an account? Register"}
          </p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="w-64 bg-slate-900 text-white p-6 flex flex-col justify-between">
        <div>
          <h1 className="text-2xl font-black mb-10">TaskFlow</h1>
          <div className="bg-slate-800 p-4 rounded-2xl text-center mb-6">
            <h2 className="text-3xl font-bold mb-4">{formatTime(timeLeft)}</h2>
            <div className="flex justify-center gap-2">
              <button onClick={() => setIsActive(!isActive)} className="p-2 bg-indigo-600 rounded-lg">{isActive ? <Pause size={16}/> : <Play size={16}/>}</button>
              <button onClick={() => {setIsActive(false); setTimeLeft(25*60)}} className="p-2 bg-slate-700 rounded-lg"><RotateCcw size={16}/></button>
            </div>
          </div>
        </div>
        <button onClick={logout} className="flex items-center gap-2 text-rose-400 font-bold"><LogOut size={20}/> Logout</button>
      </aside>

      <main className="flex-1 p-10">
        <header className="flex justify-between items-center mb-10">
          <h2 className="text-4xl font-black text-slate-800">Welcome, {userName}!</h2>
          <button onClick={() => setShowModal(true)} className="bg-indigo-600 text-white px-6 py-3 rounded-xl font-bold">+ New Task</button>
        </header>

        <div className="bg-white rounded-2xl shadow-sm border overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b">
              <tr><th className="p-4">Status</th><th className="p-4">Task</th><th className="p-4">Action</th></tr>
            </thead>
            <tbody>
              {tasks.map(task => (
                <tr key={task.id} className="border-b last:border-0 hover:bg-slate-50">
                  <td className="p-4 text-center">
                    <button onClick={() => fetch(`${API_BASE_URL}/tasks/${task.id}/toggle`, {method:'PUT', headers:{'x-access-token':token}}).then(() => setTasks(tasks.map(t => t.id === task.id ? {...t, status: t.status === "Pending" ? "Completed" : "Pending"} : t)))}
                      className={`w-6 h-6 rounded-md border-2 ${task.status === "Completed" ? "bg-emerald-500 border-emerald-500 text-white" : "border-slate-200"}`}><CheckCircle2 size={14}/></button>
                  </td>
                  <td className="p-4 font-bold">{task.title}</td>
                  <td className="p-4 text-rose-500 cursor-pointer" onClick={() => fetch(`${API_BASE_URL}/tasks/${task.id}`, {method:'DELETE', headers:{'x-access-token':token}}).then(() => setTasks(tasks.filter(t => t.id !== task.id)))}><Trash2 size={18}/></td>
                </tr>
              ))}
            </tbody>
          </table>
          {tasks.length === 0 && <div className="p-10 text-center text-slate-400"><Coffee className="mx-auto mb-2 opacity-20"/> No tasks yet.</div>}
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-white p-8 rounded-3xl w-full max-w-md shadow-xl">
            <h3 className="text-2xl font-bold mb-6">Create New Task</h3>
            <form onSubmit={handleCreateTask} className="space-y-4">
              <input required className="w-full bg-slate-100 p-4 rounded-xl outline-none" placeholder="Task title..." value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} />
              <div className="flex gap-4">
                <select className="flex-1 bg-slate-100 p-4 rounded-xl" value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})}>
                  <option>High</option><option>Medium</option><option>Low</option>
                </select>
                <select className="flex-1 bg-slate-100 p-4 rounded-xl" value={taskForm.category} onChange={e => setTaskForm({...taskForm, category: e.target.value})}>
                  <option>Work</option><option>Personal</option><option>Study</option>
                </select>
              </div>
              <button type="submit" className="w-full bg-indigo-600 text-white py-4 rounded-xl font-bold">Add Task</button>
              <button type="button" onClick={() => setShowModal(false)} className="w-full text-slate-400 font-bold mt-2">Cancel</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}