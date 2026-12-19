import { useEffect, useState } from 'react';
import { Bed, IndianRupee, Clock, AlertTriangle, Loader2 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { api, inr } from '../api';

function Stat({ icon: Icon, label, value, sub, tone }) {
  const tones = {
    indigo: 'bg-indigo-50 text-indigo-600',
    green: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    red: 'bg-red-50 text-red-600',
  };
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className={`rounded-lg p-2 ${tones[tone]}`}>
          <Icon size={18} />
        </span>
      </div>
      <p className="mt-3 text-2xl font-bold">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{sub}</p>
    </div>
  );
}

const monthLabel = (m) =>
  new Date(`${m}-01`).toLocaleString('en-IN', { month: 'short', year: 'numeric' });

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then(setData)
      .catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;
  if (!data) {
    return (
      <div className="flex justify-center py-20 text-indigo-600">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  const chart = data.revenueHistory.map((r) => ({ ...r, label: monthLabel(r.month) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-slate-500">
          {data.buildings} building(s) · {data.rooms} room(s) · overview for{' '}
          {monthLabel(data.month)}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={Bed}
          tone="indigo"
          label="Occupancy"
          value={`${data.occupancyRate}%`}
          sub={`${data.occupiedBeds} of ${data.totalBeds} beds filled`}
        />
        <Stat
          icon={IndianRupee}
          tone="green"
          label="Collected this month"
          value={inr(data.collectedThisMonth)}
          sub="Rent marked as paid"
        />
        <Stat
          icon={Clock}
          tone="amber"
          label="Pending this month"
          value={inr(data.pendingThisMonth)}
          sub="Yet to be received"
        />
        <Stat
          icon={AlertTriangle}
          tone="red"
          label="Overdue"
          value={inr(data.overdueAmount)}
          sub={`${data.overdueCount} payment(s) from earlier months`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="mb-4 font-semibold">Revenue collected</h2>
          {chart.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-500">
              No paid rent yet. Revenue will appear here once payments are marked as paid.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer>
                <BarChart data={chart}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} fontSize={12} />
                  <YAxis tickLine={false} axisLine={false} fontSize={12} width={60} />
                  <Tooltip formatter={(v) => inr(v)} cursor={{ fill: '#eef2ff' }} />
                  <Bar dataKey="amount" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 font-semibold">Beds</h2>
          <div className="h-3 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${data.occupancyRate}%` }}
            />
          </div>
          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-500">Total beds</dt>
              <dd className="font-semibold">{data.totalBeds}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Occupied</dt>
              <dd className="font-semibold">{data.occupiedBeds}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Vacant</dt>
              <dd className="font-semibold">{data.vacantBeds}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
