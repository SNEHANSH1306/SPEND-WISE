import { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { LayoutDashboard, ArrowLeftRight, PiggyBank, FileText, UserCircle, LogOut, Moon, Sun, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  { to: '/', label: 'Dashboard', short: 'Home', icon: LayoutDashboard, end: true },
  { to: '/transactions', label: 'Transactions', short: 'History', icon: ArrowLeftRight },
  { to: '/budgets', label: 'Budgets', short: 'Budget', icon: PiggyBank },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/profile', label: 'Profile', icon: UserCircle },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggle = () => setTheme((t) => (t === 'light' ? 'dark' : 'light'));
  const signOut = () => { logout(); navigate('/login'); };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand"><Wallet size={26} /> SpendWise</div>
        <nav>
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className="nav-link"><Icon size={19} /> {label}</NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="user-chip"><span className="avatar">{user.name[0].toUpperCase()}</span><span>{user.name}</span></div>
          <button className="btn btn-ghost btn-block" onClick={toggle}>
            {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />} {theme === 'light' ? 'Dark mode' : 'Light mode'}
          </button>
          <button className="btn btn-ghost btn-block" onClick={signOut}><LogOut size={17} /> Logout</button>
        </div>
      </aside>

      <header className="mobile-top">
        <div className="brand"><Wallet size={22} /> SpendWise</div>
        <div>
          <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">{theme === 'light' ? <Moon size={19} /> : <Sun size={19} />}</button>
          <button className="icon-btn" onClick={signOut} aria-label="Logout"><LogOut size={19} /></button>
        </div>
      </header>

      <main className="main"><Outlet /></main>

      <nav className="bottom-nav">
        {links.map(({ to, label, short, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}><Icon size={21} /><span>{short || label}</span></NavLink>
        ))}
      </nav>
    </div>
  );
}
