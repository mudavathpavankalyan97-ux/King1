import { useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, sendPasswordResetEmail, updateProfile, signOut
} from "firebase/auth";
import {
  addDoc, collection, deleteDoc, doc, onSnapshot, orderBy, query, updateDoc, serverTimestamp
} from "firebase/firestore";
import {
  CalendarDays, Check, CheckCircle2, Circle, Clock3, FolderKanban, House,
  LogOut, Moon, Pencil, Plus, Search, Sun, Trash2, UserRound, X, Sparkles,
  ListTodo, ChevronLeft, ChevronRight, Tag, Mail, Lock, Chrome, Eye, EyeOff
} from "lucide-react";
import { auth, db, googleProvider } from "./firebase";

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
};
const initialForm = { title:"", description:"", date:todayISO(), time:"10:00", priority:"Medium", project:"Personal", tags:"" };

function AuthScreen() {
  const [mode, setMode] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(""); setMessage(""); setBusy(true);
    try {
      if (mode === "reset") {
        await sendPasswordResetEmail(auth, email.trim());
        setMessage("Password reset email sent. Check your inbox.");
      } else if (mode === "signup") {
        const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
        if (name.trim()) await updateProfile(credential.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) { setError(authMessage(err.code)); }
    finally { setBusy(false); }
  }
  async function google() {
    setError(""); setBusy(true);
    try { await signInWithPopup(auth, googleProvider); }
    catch (err) { setError(authMessage(err.code)); }
    finally { setBusy(false); }
  }

  return <main className="auth-shell">
    <div className="auth-orb orb-one" /><div className="auth-orb orb-two" />
    <section className="auth-card">
      <div className="brand-mark"><ListTodo size={25}/></div>
      <div className="eyebrow">YOUR PERSONAL PRODUCTIVITY SPACE</div>
      <h1>{mode==="signup" ? "Create account" : mode==="reset" ? "Reset password" : "Welcome back"}</h1>
      <p className="muted center">{mode==="signup" ? "Set up your space and make every day count." : mode==="reset" ? "We'll email you a secure password reset link." : "Sign in to pick up where you left off."}</p>
      <form onSubmit={submit} className="auth-form">
        {mode==="signup" && <label>Full name<input value={name} onChange={e=>setName(e.target.value)} placeholder="Your name" required /></label>}
        <label>Email address<div className="input-icon"><Mail size={17}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required /></div></label>
        {mode!=="reset" && <label>Password<div className="input-icon"><Lock size={17}/><input type={showPassword?"text":"password"} minLength="6" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters" required /><button type="button" className="icon-button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>}
        {mode==="login" && <button type="button" className="text-link forgot" onClick={()=>{setMode("reset");setError("");setMessage("");}}>Forgot password?</button>}
        {error && <div className="alert error">{error}</div>}
        {message && <div className="alert success">{message}</div>}
        <button className="primary-button full" disabled={busy}>{busy?"Please wait…":mode==="signup"?"Create account":mode==="reset"?"Send reset link":"Sign in"}</button>
      </form>
      {mode!=="reset" && <><div className="separator"><span>OR CONTINUE WITH</span></div><button className="google-button" onClick={google} disabled={busy}><Chrome size={18}/> Continue with Google</button></>}
      <div className="auth-switch">
        {mode==="signup" ? <>Already have an account? <button className="text-link" onClick={()=>setMode("login")}>Sign in</button></> :
        mode==="reset" ? <>Remembered it? <button className="text-link" onClick={()=>setMode("login")}>Back to sign in</button></> :
        <>New here? <button className="text-link" onClick={()=>setMode("signup")}>Create an account</button></>}
      </div>
      <div className="secure-note"><Lock size={13}/> Secured with Firebase Authentication</div>
    </section>
  </main>;
}

function authMessage(code) {
  const messages = {
    "auth/invalid-credential":"Email or password is incorrect.",
    "auth/email-already-in-use":"An account already exists for this email.",
    "auth/weak-password":"Use a password with at least 6 characters.",
    "auth/invalid-email":"Enter a valid email address.",
    "auth/popup-closed-by-user":"Google sign-in was closed before completing.",
    "auth/unauthorized-domain":"Add this domain to Firebase Authentication's authorized domains.",
    "auth/network-request-failed":"Network error. Check your connection and try again."
  };
  return messages[code] || `Couldn't complete sign-in (${code || "unknown error"}).`;
}

function TaskModal({ initial, onClose, onSave }) {
  const [form,setForm] = useState(initial || initialForm);
  const [busy,setBusy] = useState(false);
  const change = (key,value) => setForm(old=>({...old,[key]:value}));
  async function submit(e) { e.preventDefault(); if(!form.title.trim()) return; setBusy(true); try { await onSave(form); onClose(); } finally { setBusy(false); } }
  return <div className="modal-backdrop" onMouseDown={e=>e.target===e.currentTarget&&onClose()}>
    <form className="task-modal" onSubmit={submit}>
      <div className="modal-head"><div><span className="eyebrow">TASK DETAILS</span><h2>{initial?.id?"Edit task":"Add new task"}</h2></div><button type="button" className="icon-button" onClick={onClose}><X/></button></div>
      <label>Task title<input autoFocus value={form.title} onChange={e=>change("title",e.target.value)} placeholder="What needs to get done?" required /></label>
      <label>Description<textarea rows="3" value={form.description} onChange={e=>change("description",e.target.value)} placeholder="Add a few details…" /></label>
      <div className="form-grid">
        <label>Due date<input type="date" value={form.date} onChange={e=>change("date",e.target.value)} required /></label>
        <label>Time<input type="time" value={form.time} onChange={e=>change("time",e.target.value)} /></label>
      </div>
      <div className="form-grid">
        <label>Priority<select value={form.priority} onChange={e=>change("priority",e.target.value)}><option>Low</option><option>Medium</option><option>High</option></select></label>
        <label>Project<select value={form.project} onChange={e=>change("project",e.target.value)}><option>Personal</option><option>Work</option><option>Content Creation</option><option>Study</option></select></label>
      </div>
      <label>Tags<input value={form.tags} onChange={e=>change("tags",e.target.value)} placeholder="Design, UI/UX, Work" /></label>
      <div className="modal-actions"><button type="button" className="soft-button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={busy}>{busy?"Saving…":"Save task"}</button></div>
    </form>
  </div>;
}

export default function App() {
  const [user,setUser] = useState(undefined);
  const [tasks,setTasks] = useState([]);
  const [page,setPage] = useState("Home");
  const [filter,setFilter] = useState("To Do");
  const [search,setSearch] = useState("");
  const [modal,setModal] = useState(null);
  const [dark,setDark] = useState(localStorage.getItem("taskflow-theme")==="dark");
  const [selectedDate,setSelectedDate] = useState(todayISO());
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  useEffect(()=>onAuthStateChanged(auth,u=>setUser(u)),[]);
  useEffect(()=>{
    if(!user){setTasks([]);return;}
    const q=query(collection(db,"users",user.uid,"tasks"),orderBy("createdAt","desc"));
    return onSnapshot(q,snapshot=>setTasks(snapshot.docs.map(d=>({id:d.id,...d.data()}))),err=>setError("Couldn't load tasks: "+err.message));
  },[user]);

  const completed=tasks.filter(t=>t.completed).length;
  const percent=tasks.length?Math.round(completed/tasks.length*100):0;
  const visible=useMemo(()=>tasks.filter(t=>{
    const matchesSearch=(t.title||"").toLowerCase().includes(search.toLowerCase());
    const matchesFilter=filter==="All"||(filter==="To Do"?!t.completed:filter==="Completed"?t.completed:false);
    const matchesDate=page!=="Calendar"||t.date===selectedDate;
    return matchesSearch&&matchesFilter&&matchesDate;
  }),[tasks,search,filter,page,selectedDate]);

  async function saveTask(data) {
    if(!user) return;
    const clean={title:data.title.trim(),description:data.description||"",date:data.date,time:data.time||"",priority:data.priority,project:data.project,tags:data.tags||"",completed:data.completed||false,updatedAt:serverTimestamp()};
    if(data.id) await updateDoc(doc(db,"users",user.uid,"tasks",data.id),clean);
    else await addDoc(collection(db,"users",user.uid,"tasks"),{...clean,createdAt:serverTimestamp()});
  }
  async function toggleTask(task){try{await updateDoc(doc(db,"users",user.uid,"tasks",task.id),{completed:!task.completed,updatedAt:serverTimestamp()});}catch(e){setError(e.message);}}
  async function removeTask(task){if(!confirm("Delete this task?"))return;try{await deleteDoc(doc(db,"users",user.uid,"tasks",task.id));}catch(e){setError(e.message);}}
  async function logout(){await signOut(auth);setPage("Home");}
  function changeTheme(){const next=!dark;setDark(next);localStorage.setItem("taskflow-theme",next?"dark":"light");}

  if(user===undefined) return <div className="loading-screen"><div className="spinner"/><p>Preparing your workspace…</p></div>;
  if(!user) return <AuthScreen/>;

  const nav=[["Home",House],["Projects",FolderKanban],["Calendar",CalendarDays],["Profile",UserRound]];
  return <div className={`app ${dark?"dark":""}`}>
    <header className="topbar">
      <div className="brand"><div className="brand-mark small"><ListTodo size={20}/></div><span>TaskFlow</span></div>
      <div className="top-actions"><button className="round-button" onClick={changeTheme} aria-label="Toggle theme">{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="avatar">{(user.displayName||user.email||"U").slice(0,1).toUpperCase()}</div></div>
    </header>
    <main className="workspace">
      <section className="welcome-row"><div><div className="eyebrow">YOUR PRODUCTIVITY SPACE</div><h1>{page==="Home"?"Let's make today productive":page==="Calendar"?"Task schedule":page==="Projects"?"Your projects":"Your profile"}</h1><p className="muted">{user.displayName?`Welcome back, ${user.displayName}.`:"Welcome back."}</p></div><button className="primary-button add-button" onClick={()=>setModal({})}><Plus size={18}/> Add task</button></section>
      {error&&<div className="alert error">{error}<button onClick={()=>setError("")}>Dismiss</button></div>}
      {page==="Home"&&<><section className="progress-card"><div className="progress-head"><div><span className="light-eyebrow">YOUR DAILY OVERVIEW</span><h2>Today's progress</h2></div><span className="progress-pill">{percent}% complete</span></div><div className="progress-content"><div className="progress-ring" style={{"--progress":`${percent*3.6}deg`}}><div><strong>{percent}%</strong><small>completed</small></div></div><div className="stats"><div><span>Total tasks</span><strong>{tasks.length}</strong></div><div><span>Completed</span><strong className="mint-text">{completed}</strong></div><div><span>Remaining</span><strong>{tasks.length-completed}</strong></div></div></div></section>
      <div className="section-heading"><div><span className="eyebrow">STAY ON TRACK</span><h2>Today's tasks</h2></div><span className="count-pill">{tasks.length} tasks</span></div></>}
      {page==="Calendar"&&<section className="panel calendar-panel"><div className="section-heading"><div><span className="eyebrow">PLAN YOUR DAYS</span><h2>{new Date(selectedDate+"T12:00:00").toLocaleDateString(undefined,{month:"long",year:"numeric"})}</h2></div><input className="date-compact" type="date" value={selectedDate} onChange={e=>setSelectedDate(e.target.value)}/></div><div className="calendar-strip">{Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-3+i);const iso=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;return <button key={iso} className={selectedDate===iso?"day selected":"day"} onClick={()=>setSelectedDate(iso)}><small>{d.toLocaleDateString(undefined,{weekday:"short"})}</small><strong>{d.getDate()}</strong><i/></button>})}</div></section>}
      {page==="Projects"&&<div className="project-grid">{["Work","Personal","Content Creation","Study"].map(p=><button className="project-card" key={p} onClick={()=>{setSearch("");setFilter("All");setPage("Home");}}><div className="project-icon"><FolderKanban/></div><h3>{p}</h3><p>{tasks.filter(t=>t.project===p).length} tasks</p></button>)}</div>}
      {page==="Profile"&&<section className="panel profile-panel"><div className="large-avatar">{(user.displayName||user.email||"U").slice(0,1).toUpperCase()}</div><h2>{user.displayName||"TaskFlow user"}</h2><p className="muted">{user.email}</p><div className="profile-stats"><div><strong>{tasks.length}</strong><span>Total tasks</span></div><div><strong>{completed}</strong><span>Completed</span></div></div><button className="soft-button logout-button" onClick={logout}><LogOut size={17}/> Sign out</button></section>}
      {(page==="Home"||page==="Calendar")&&<><div className="task-toolbar"><div className="filter-tabs">{["To Do","Completed","All"].map(f=><button key={f} className={filter===f?"active":""} onClick={()=>setFilter(f)}>{f}</button>)}</div><div className="search-box"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search tasks"/></div></div><section className="task-list">{visible.map(task=><article className={`task-card ${task.completed?"is-complete":""}`} key={task.id}><button className="check-task" onClick={()=>toggleTask(task)} aria-label="Toggle completion">{task.completed?<CheckCircle2/>:<Circle/>}</button><div className="task-main"><div className="task-title-row"><h3>{task.title}</h3><span className={`priority ${task.priority?.toLowerCase()}`}>{task.priority}</span></div>{task.description&&<p>{task.description}</p>}<div className="task-meta"><span><Clock3 size={14}/>{task.time||"No time"}</span><span><CalendarDays size={14}/>{task.date}</span><span><FolderKanban size={14}/>{task.project}</span></div>{task.tags&&<div className="tag-line"><Tag size={13}/>{task.tags}</div>}</div><div className="task-actions"><button className="icon-button" onClick={()=>setModal(task)} aria-label="Edit task"><Pencil size={16}/></button><button className="icon-button danger-hover" onClick={()=>removeTask(task)} aria-label="Delete task"><Trash2 size={16}/></button></div></article>)}{visible.length===0&&<div className="empty-state"><div className="empty-icon"><Sparkles/></div><h3>Nothing on this list</h3><p>Add a task or adjust your filters to get started.</p><button className="primary-button" onClick={()=>setModal({})}><Plus size={17}/> Add your first task</button></div>}</section></>}
    </main>
    <nav className="bottom-nav">{nav.map(([label,Icon])=><button key={label} className={page===label?"active":""} onClick={()=>setPage(label)}><Icon size={19}/><span>{label}</span></button>)}</nav>
    {modal&&<TaskModal initial={modal.id?{...initialForm,...modal}:null} onClose={()=>setModal(null)} onSave={saveTask}/>}
  </div>;
}
