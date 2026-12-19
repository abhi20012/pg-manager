import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, Check, Undo2, IndianRupee } from 'lucide-react';
import { api, inr } from '../api';
import { inputCls, btnPrimary } from '../ui';

const badge = {
  PAID: 'bg-emerald-50 text-emerald-700',
  PENDING: 'bg-amber-50 text-amber-700',
  OVERDUE: 'bg-red-50 text-red-700',
};
const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function Payments() {
  const [month, setMonth] = useState(thisMonth());
  const [status, setStatus] = useState('');
  const [payments, setPayments] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => {
    const qs = new URLSearchParams();
    if (month) qs.set('month', month);
    if (status) qs.set('status', status);
    return api
      .get(`/payments?${qs}`)
      .then((d) => {
        setPayments(d.payments);
        setError('');
      })
      .catch((e) => setError(e.message));
  };
  useEffect(() => {
    setPayments(null);
    load();
  }, [month, status]);

  async function generate() {
    setBusy(true);
    setNotice('');
    try {
      const r = await api.post('/payments/generate', { month });
      setNotice(`${r.created} new due(s) created, ${r.skipped} already existed for ${r.month}.`);
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(p) {
    try {
      await api.post(`/payments/${p.id}/${p.status === 'PAID' ? 'unpay' : 'pay'}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  const sum = (s) =>
    (payments ?? []).filter((p) => p.status === s).reduce((a, p) => a + p.amount, 0);

  const cards = [
    ['Collected', sum('PAID'), 'text-emerald-600'],
    ['Pending', sum('PENDING'), 'text-amber-600'],
    ['Overdue', sum('OVERDUE'), 'text-red-600'],
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-sm text-slate-500">Monthly rent dues and collections</p>
        </div>
        <button className={btnPrimary} onClick={generate} disabled={busy || !month}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
          Generate dues for month
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <input
          type="month"
          className={`${inputCls} !w-auto`}
          value={month}
          max={thisMonth()}
          onChange={(e) => setMonth(e.target.value)}
        />
        <select
          className={`${inputCls} !w-auto`}
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          <option value="PENDING">Pending</option>
          <option value="PAID">Paid</option>
          <option value="OVERDUE">Overdue</option>
        </select>
        {month && (
          <button className="text-sm text-indigo-600 hover:underline" onClick={() => setMonth('')}>
            Show all months
          </button>
        )}
      </div>

      {notice && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</p>}
      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <div className="grid gap-4 sm:grid-cols-3">
        {cards.map(([name, value, color]) => (
          <div key={name} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm text-slate-500">{name} (listed below)</p>
            <p className={`mt-2 text-2xl font-bold ${color}`}>{inr(value)}</p>
          </div>
        ))}
      </div>

      {!payments ? (
        <div className="flex justify-center py-20 text-indigo-600">
          <Loader2 className="animate-spin" />
        </div>
      ) : payments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <IndianRupee className="mx-auto text-slate-300" size={40} />
          <h2 className="mt-3 font-semibold">No payments here</h2>
          <p className="mt-1 text-sm text-slate-500">
            Click "Generate dues for month" to create rent entries for your tenants.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Month</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{p.tenant.name}</p>
                    <p className="text-xs text-slate-500">{p.tenant.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    {p.tenant.room.number}
                    <span className="block text-xs text-slate-500">
                      {p.tenant.room.building.name}
                    </span>
                  </td>
                  <td className="px-4 py-3">{p.month}</td>
                  <td className="px-4 py-3 font-medium">{inr(p.amount)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge[p.status]}`}
                    >
                      {p.status}
                    </span>
                    {p.paidOn && (
                      <span className="block text-xs text-slate-400">
                        {new Date(p.paidOn).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => toggle(p)}
                      className={
                        p.status === 'PAID'
                          ? 'inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100'
                          : 'inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700'
                      }
                    >
                      {p.status === 'PAID' ? (
                        <>
                          <Undo2 size={14} /> Undo
                        </>
                      ) : (
                        <>
                          <Check size={14} /> Mark paid
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
