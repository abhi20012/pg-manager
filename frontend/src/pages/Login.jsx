import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Building2, ShieldCheck, TrendingUp, Loader2 } from 'lucide-react';
import { useAuth } from '../AuthContext';

export default function Login() {
  const { owner, login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (owner) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
    } catch (err) {
      const d = err.details?.[0];
      setError(d ? `${d.field}: ${d.message}` : err.message);
    } finally {
      setBusy(false);
    }
  }

  const input =
    'w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200';

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-12 text-white lg:flex">
        <div className="flex items-center gap-2 text-xl font-bold">
          <Building2 /> PG Manager
        </div>
        <div>
          <h1 className="text-4xl font-bold leading-tight">
            Run your PG
            <br />
            without the paperwork.
          </h1>
          <p className="mt-4 max-w-md text-indigo-100">
            Track rooms, tenants and monthly rent in one place, and see who has paid at a glance.
          </p>
          <div className="mt-8 space-y-3 text-sm text-indigo-100">
            <p className="flex items-center gap-2">
              <TrendingUp size={18} /> Live occupancy and revenue
            </p>
            <p className="flex items-center gap-2">
              <ShieldCheck size={18} /> Your data is private to you
            </p>
          </div>
        </div>
        <p className="text-xs text-indigo-200">© {new Date().getFullYear()} PG Manager</p>
      </div>

      <div className="flex items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-bold">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm text-slate-500">
            {mode === 'login'
              ? 'Sign in to manage your buildings.'
              : 'Start managing your PG in minutes.'}
          </p>

          {mode === 'register' && (
            <input
              className={input}
              placeholder="Full name"
              value={form.name}
              onChange={set('name')}
              required
            />
          )}
          <input
            className={input}
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={set('email')}
            required
          />
          <input
            className={input}
            type="password"
            placeholder="Password (min 8 characters)"
            value={form.password}
            onChange={set('password')}
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
          />

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

          <button
            disabled={busy}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy && <Loader2 size={16} className="animate-spin" />}
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </button>

          <p className="text-center text-sm text-slate-500">
            {mode === 'login' ? 'New here?' : 'Already registered?'}{' '}
            <button
              type="button"
              className="font-medium text-indigo-600 hover:underline"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
            >
              {mode === 'login' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
        </form>
      </div>
    </div>
  );
}
