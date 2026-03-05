import { useEffect, useState } from "react";
import { LayoutDashboard, CheckCircle2, Search, Trash2, Calendar, Plus, Coffee, LogOut, BarChart3, Play, Pause, RotateCcw } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

// Custom SVG Component for the Sidebar
const TaskFlowLogo = () => (
  <svg width="40" height="40" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="24" fill="#6366F1"/>
    <path d="M35 50L45 60L65 40" stroke="white" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/>
    <rect x="25" y="75" width="50" height="5" rx="2.5" fill="#22D3EE"/>
  </svg>
);

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [userName, setUserName] = useState(localStorage.getItem("username") || "User");
  const [view, setView] = useState("dashboard");
  const [tasks, setTasks] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [authForm, setAuthForm] = useState({ username: "", password: "" });
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isActive, setIsActive] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", date: "", priority: "Medium", category: "Personal" });
  const [searchQuery, setSearchQuery] = useState("");

  // YOUR NEW BACKEND URL
  const API_BASE_URL = "https://taskflow-backend-9vod.onrender.com";

  const getGreeting = () => {
    const hours = new Date().getHours();
    if (hours < 12) return "Good Morning";
    if (hours < 17) return "Good Afternoon";
    return "Good Evening";
  };

  // Browser Tab & Favicon Logic
  useEffect(() => {
    document.title = `TaskFlow | ${view.charAt(0).toUpperCase() + view.slice(1)}`;
    const link = document.querySelector("link[rel~='icon']") || document.createElement('link');
    link.rel = 'icon';
    link.href = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Crect width='100' height='100' rx='24' fill='%236366F1'/%3E%3Cpath d='M35 50L45 60L65 40' stroke='white' stroke-width='8' stroke-linecap='round' stroke-linejoin='round'/%3E%3Crect x='25' y='75' width='50' height='5' rx='2.5' fill='%2322D3EE'/%3E%3C/svg%3E";
    document.getElementsByTagName('head')[0].appendChild(link);
  }, [view]);

  useEffect(() => {
    let interval = null;
    if (isActive && timeLeft > 0) interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    else if (timeLeft === 0) { clearInterval(interval); setIsActive(false); alert("Focus session complete!"); }
    return () => clearInterval(interval);
  }, [isActive, timeLeft]);

  useEffect(() => {
    if (token) {
      fetch(`${API_BASE_URL}/tasks`, { headers: { "x-access-token": token } })
        .then(res => res.json()).then(data => Array.isArray(data) ? setTasks(data) : logout());
      if (view === "analytics") {
        fetch(`${API_BASE_URL}/analytics`, { headers: { "x-access-token": token } })
          .then(res => res.json()).then(data => setAnalytics(data));
      }
    }
  }, [token, tasks.length, view]);

  const handleAuth = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE_URL}/${isRegisterMode ? "register" : "login"}`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(authForm),
    });
    const data = await res.json();
    if (isRegisterMode) { alert("Registration successful!"); setIsRegisterMode(false); }
    else if (data.token) {
      localStorage.setItem("token", data.token);
      localStorage.setItem("username", data.username);
      setToken(data.token);
      setUserName(data.username);
    } else alert(data.message);
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE_URL}/tasks`, {
      method: "POST", headers: { "Content-Type": "application/json", "x-access-token": token },
      body: JSON.stringify({ title: taskForm.title, due_date: taskForm.date, priority: taskForm.priority, category: taskForm.category }),
    });
    if (res.ok) { 
        const newTask = await res.json(); 
        setTasks([...tasks, newTask]); 
        setShowModal(false); 
        setTaskForm({ title: "", date: "", priority: "Medium", category: "Personal" }); 
    }
  };

  const logout = () => { localStorage.clear(); setToken(null); setView("dashboard"); };
  const formatTime = (s) => `${Math.floor(s/60)}:${(s%60).toString().padStart(2,'0')}`;

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 p-6">
        <form onSubmit={handleAuth} className="bg-slate-800 p-12 rounded-[50px] w-full max-w-md text-white border border-slate-700 shadow-2xl">
          <div className="flex justify-center mb-6"><TaskFlowLogo /></div>
          <h2 className="text-3xl font-black mb-8 text-center">{isRegisterMode ? "Create Account" : "Sign In"}</h2>
          <input required className="w-full bg-slate-700 p-5 rounded-2xl mb-4" placeholder="Username" onChange={e => setAuthForm({...authForm, username: e.target.value})} />
          <input required type="password" placeholder="Password" className="w-full bg-slate-700 p-5 rounded-2xl mb-8" onChange={e => setAuthForm({...authForm, password: e.target.value})} />
          <button type="submit" className="w-full bg-indigo-600 py-5 rounded-2xl font-bold shadow-lg">Continue</button>
          <p onClick={() => setIsRegisterMode(!isRegisterMode)} className="text-center mt-6 text-slate-400 cursor-pointer">{isRegisterMode ? "Login" : "Register"}</p>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex font-sans text-slate-900">
      <aside className="w-72 bg-slate-900 text-white p-8 flex flex-col justify-between shadow-2xl">
        <div>
          <div className="flex items-center gap-3 mb-10"><TaskFlowLogo /><h1 className="text-2xl font-black">TaskFlow</h1></div>
          <nav className="space-y-4">
            <button onClick={() => setView("dashboard")} className={`w-full flex items-center gap-4 p-4 rounded-2xl font-bold transition-all ${view === 'dashboard' ? 'bg-indigo-600' : 'text-slate-400'}`}><LayoutDashboard size={20}/> Dashboard</button>
            <button onClick={() => setView("analytics")} className={`w-full flex items-center gap-4 p-4 rounded-2xl font-bold transition-all ${view === 'analytics' ? 'bg-indigo-600' : 'text-slate-400'}`}><BarChart3 size={20}/> Analytics</button>
          </nav>
          <div className="mt-12 bg-slate-800 p-6 rounded-[32px] border border-slate-700 text-center">
            <h2 className="text-4xl font-black text-white mb-6">{formatTime(timeLeft)}</h2>
            <div className="flex justify-center gap-3">
              <button onClick={() => setIsActive(!isActive)} className="p-3 bg-indigo-600 rounded-2xl">{isActive ? <Pause size={18}/> : <Play size={18}/>}</button>
              <button onClick={() => {setIsActive(false); setTimeLeft(25*60)}} className="p-3 bg-slate-700 rounded-2xl"><RotateCcw size={18}/></button>
            </div>
          </div>
        </div>
        <button onClick={logout} className="p-4 flex items-center gap-4 text-rose-400 font-bold"><LogOut size={20}/> Logout</button>
      </aside>

      <main className="flex-1 p-12 overflow-y-auto">
        <header className="mb-12"><h1 className="text-5xl font-black text-slate-900 tracking-tighter">{getGreeting()}, {userName}!</h1></header>
        {view === "dashboard" ? (
          <>
            <div className="flex justify-between items-center mb-12">
              <input type="text" placeholder="Search..." className="bg-white border p-4 rounded-2xl w-96 shadow-sm outline-none" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
              <button onClick={() => setShowModal(true)} className="bg-indigo-600 text-white px-8 py-4 rounded-2xl font-black shadow-xl"><Plus size={20}/> New Task</button>
            </div>
            <div className="bg-white rounded-[40px] border shadow-sm overflow-hidden">
              <table className="w-full text-left">
                <tbody>
                  {tasks.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase())).map(task => (
                    <tr key={task.id} className="hover:bg-slate-50 transition-all border-b last:border-0">
                      <td className="px-10 py-8 text-center"><button onClick={() => fetch(`${API_BASE_URL}/tasks/${task.id}/toggle`, {method: 'PUT', headers: {'x-access-token': token}}).then(res => res.json()).then(u => setTasks(tasks.map(t => t.id === task.id ? {...t, status: u.status} : t)))} className={`w-8 h-8 rounded-xl border-2 ${task.status === "Completed" ? "bg-emerald-500 border-emerald-500 text-white shadow-lg" : "border-slate-200"}`}><CheckCircle2 size={16}/></button></td>
                      <td className="px-6 py-8">
                        <p className={`font-bold text-xl ${task.status === "Completed" ? "text-slate-300 line-through" : "text-slate-800"}`}>{task.title}</p>
                        <div className="flex gap-2 mt-3">
                          <span className={`text-[10px] font-black px-2 py-1 rounded-lg uppercase ${task.priority === 'High' ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-600'}`}>{task.priority}</span>
                          <span className="text-[10px] bg-indigo-50 text-indigo-600 font-black px-2 py-1 rounded-lg uppercase">{task.category}</span>
                        </div>
                      </td>
                      <td className="px-10 py-8 text-right"><button onClick={() => fetch(`${API_BASE_URL}/tasks/${task.id}`, {method: 'DELETE', headers: {'x-access-token': token}}).then(() => setTasks(tasks.filter(t => t.id !== task.id)))} className="text-slate-300 hover:text-rose-500"><Trash2 size={20}/></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {tasks.length === 0 && <div className="py-24 text-center font-black text-slate-300"><Coffee size={40} className="mx-auto mb-4 opacity-20"/> No tasks found.</div>}
            </div>
          </>
        ) : (
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
              {analytics?.metrics.map((m, i) => (
                <div key={i} className="bg-white p-10 rounded-[40px] border shadow-sm"><p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">{m.label}</p><p className="text-5xl font-black text-indigo-600 mt-4 tracking-tighter">{m.value}</p></div>
              ))}
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
               <div className="bg-white p-12 rounded-[50px] border shadow-sm h-[450px]">
                 <h4 className="text-xl font-black mb-2 text-center">Workload Progress</h4>
                 <div style={{ width: '100%', height: '300px' }}>
                    <ResponsiveContainer>
                        <PieChart>
                            <Pie 
                              data={analytics?.completionData} 
                              innerRadius={60} 
                              outerRadius={80} 
                              paddingAngle={5} 
                              dataKey="value"
                              nameKey="name"
                            >
                                {analytics?.completionData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.fill} />
                                ))}
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                    </ResponsiveContainer>
                 </div>
               </div>
               
               <div className="bg-white p-12 rounded-[50px] border shadow-sm h-[450px]">
                 <h4 className="text-xl font-black mb-2 text-center">Category Distribution</h4>
                 <div style={{ width: '100%', height: '300px' }}>
                    <ResponsiveContainer>
                        <PieChart>
                            <Pie 
                                data={analytics?.categoryData} 
                                innerRadius={60} 
                                outerRadius={80} 
                                paddingAngle={5} 
                                dataKey="value" 
                                nameKey="name"
                            >
                                <Cell fill="#f59e0b"/><Cell fill="#3b82f6"/><Cell fill="#8b5cf6"/><Cell fill="#ec4899"/>
                            </Pie>
                            <Tooltip />
                            <Legend verticalAlign="bottom" height={36}/>
                        </PieChart>
                    </ResponsiveContainer>
                 </div>
               </div>
            </div>
          </div>
        )}
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xl flex items-center justify-center z-50 p-6">
          <div className="bg-white p-12 rounded-[50px] shadow-2xl w-full max-w-xl animate-in zoom-in duration-300">
            <h3 className="text-3xl font-black mb-10 text-slate-900 tracking-tight">Add Task.</h3>
            <form onSubmit={handleCreate} className="space-y-6">
              <input required className="w-full bg-slate-50 p-6 rounded-3xl outline-none font-bold text-lg" placeholder="Goal title..." value={taskForm.title} onChange={e => setTaskForm({...taskForm, title: e.target.value})} />
              <div className="grid grid-cols-3 gap-4">
                <input type="date" className="bg-slate-50 p-6 rounded-3xl outline-none font-bold text-slate-500 text-xs" value={taskForm.date} onChange={e => setTaskForm({...taskForm, date: e.target.value})} />
                <select className="bg-slate-50 p-6 rounded-3xl outline-none font-bold text-slate-500 text-xs" value={taskForm.priority} onChange={e => setTaskForm({...taskForm, priority: e.target.value})}>
                   <option value="High">High</option><option value="Medium">Medium</option><option value="Low">Low</option>
                </select>
                <select className="bg-slate-50 p-6 rounded-3xl outline-none font-bold text-slate-500 text-xs" value={taskForm.category} onChange={e => setTaskForm({...taskForm, category: e.target.value})}>
                   <option value="Personal">Personal</option><option value="Work">Work</option><option value="Study">Study</option><option value="Finance">Finance</option>
                </select>
              </div>
              <button type="submit" className="w-full py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl uppercase tracking-widest text-xs">Deploy</button>
              <button type="button" onClick={() => setShowModal(false)} className="w-full text-slate-400 font-bold">Cancel</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}