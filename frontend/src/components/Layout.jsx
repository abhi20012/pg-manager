import { NavLink, Navigate, Outlet } from 'react-router-dom';
import { LayoutDashboard, Building2, Users, IndianRupee, LogOut, Loader2 } from 'lucide-react';
import { useAuth } from '../AuthContext';

const links = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/buildings', label: 'Buildings', icon: Building2 },
  { to: '/tenants', label: 'Tenants', icon: Users },
  { to: '/payments', label: 'Payments', icon: IndianRupee },
];

export default function Layout() {
  const { owner, loading, logout } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-indigo-600">
        <Loader2 className="animate-spin" />
      </div>
    );
  }
  if (!owner) return <Navigate to="/login" replace />;

  const item = ({ isActive }) =>
    `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen md:flex">
      {/* Sidebar (desktop) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white p-4 md:flex">
        <div className="mb-8 flex items-center gap-2 px-2 text-lg font-bold text-indigo-700">
          <Building2 /> PG Manager
        </div>
        <nav className="flex-1 space-y-1">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={item}>
              <Icon size={18} /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-200 pt-4">
          <p className="truncate px-2 text-sm font-semibold">{owner.name}</p>
          <p className="truncate px-2 text-xs text-slate-500">{owner.email}</p>
          <button
            onClick={logout}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 p-4 pb-24 md:p-8 md:pb-8">
        <Outlet />
      </main>

      {/* Bottom nav (mobile) */}
      <nav className="fixed inset-x-0 bottom-0 flex justify-around border-t border-slate-200 bg-white py-2 md:hidden">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 px-3 py-1 text-xs ${isActive ? 'text-indigo-700' : 'text-slate-500'}`
            }
          >
            <Icon size={20} /> {label}
          </NavLink>
        ))}
        <button
          onClick={logout}
          className="flex flex-col items-center gap-0.5 px-3 py-1 text-xs text-slate-500"
        >
          <LogOut size={20} /> Exit
        </button>
      </nav>
    </div>
  );
}
