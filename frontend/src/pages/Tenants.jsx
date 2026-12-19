import { useEffect, useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, LogOut, Loader2, Users } from 'lucide-react';
import { api, inr } from '../api';
import Modal from '../components/Modal';
import { inputCls, btnPrimary, btnGhost, errText } from '../ui';

const ID_TYPES = {
  AADHAAR: 'Aadhaar',
  PAN: 'PAN',
  PASSPORT: 'Passport',
  DRIVING_LICENSE: 'Driving licence',
  VOTER_ID: 'Voter ID',
};
const label = 'mb-1 block text-xs font-medium text-slate-500';
const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

function TenantForm({ initial, onSaved, onClose }) {
  const [buildings, setBuildings] = useState([]);
  const [buildingId, setBuildingId] = useState('');
  const [rooms, setRooms] = useState([]);
  const [roomId, setRoomId] = useState('');
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    phone: initial?.phone ?? '',
    email: initial?.email ?? '',
    idProofType: initial?.idProofType ?? '',
    deposit: initial?.deposit ?? 0,
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  // Check-in only: pick a building, then a room that still has a free bed
  useEffect(() => {
    if (initial) return;
    api
      .get('/buildings')
      .then((d) => setBuildings(d.buildings))
      .catch((e) => setError(e.message));
  }, [initial]);

  useEffect(() => {
    if (!buildingId) {
      setRooms([]);
      setRoomId('');
      return;
    }
    api
      .get(`/buildings/${buildingId}`)
      .then((d) => setRooms(d.building.rooms.filter((r) => r._count.tenants < r.capacity)))
      .catch((e) => setError(e.message));
    setRoomId('');
  }, [buildingId]);

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!initial && !roomId) return setError('Please choose a room');
    setBusy(true);
    const body = {
      name: form.name,
      phone: form.phone,
      deposit: Number(form.deposit),
      ...(form.email && { email: form.email }),
      ...(form.idProofType && { idProofType: form.idProofType }),
    };
    try {
      if (initial) await api.patch(`/tenants/${initial.id}`, body);
      else await api.post(`/rooms/${roomId}/tenants`, body);
      onSaved();
    } catch (err) {
      setError(errText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      {!initial && (
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={label}>Building</label>
            <select
              className={inputCls}
              value={buildingId}
              onChange={(e) => setBuildingId(e.target.value)}
              required
            >
              <option value="">Select…</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={label}>Room (with a free bed)</label>
            <select
              className={inputCls}
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              required
              disabled={!buildingId}
            >
              <option value="">
                {buildingId && rooms.length === 0 ? 'No vacant rooms' : 'Select…'}
              </option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.number} · {r.capacity - r._count.tenants} free · {inr(r.rent)}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}
      <div>
        <label className={label}>Full name</label>
        <input className={inputCls} value={form.name} onChange={set('name')} required />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>Mobile number</label>
          <input
            className={inputCls}
            inputMode="numeric"
            maxLength={10}
            placeholder="9876543210"
            value={form.phone}
            onChange={set('phone')}
            required
          />
        </div>
        <div>
          <label className={label}>Email (optional)</label>
          <input className={inputCls} type="email" value={form.email} onChange={set('email')} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>ID proof type</label>
          <select className={inputCls} value={form.idProofType} onChange={set('idProofType')}>
            <option value="">Not collected</option>
            {Object.entries(ID_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={label}>Deposit (₹)</label>
          <input
            className={inputCls}
            type="number"
            min="0"
            value={form.deposit}
            onChange={set('deposit')}
            required
          />
        </div>
      </div>
      <p className="text-xs text-slate-400">We store only the type of ID, never the ID number.</p>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btnGhost} onClick={onClose}>
          Cancel
        </button>
        <button className={btnPrimary} disabled={busy}>
          {busy && <Loader2 size={16} className="animate-spin" />}
          {initial ? 'Save changes' : 'Check in'}
        </button>
      </div>
    </form>
  );
}

export default function Tenants() {
  const [tenants, setTenants] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('active'); // active | former | all
  const [q, setQ] = useState('');
  const [modal, setModal] = useState(null);

  const load = () => {
    const qs = status === 'all' ? '' : `?active=${status === 'active'}`;
    return api
      .get(`/tenants${qs}`)
      .then((d) => setTenants(d.tenants))
      .catch((e) => setError(e.message));
  };
  useEffect(() => {
    setTenants(null);
    load();
  }, [status]);

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!tenants) return [];
    return tenants.filter(
      (t) =>
        !s ||
        t.name.toLowerCase().includes(s) ||
        t.phone.includes(s) ||
        t.room.number.toLowerCase().includes(s)
    );
  }, [tenants, q]);

  async function act(fn) {
    try {
      await fn();
      load();
    } catch (e) {
      setError(e.message);
    }
  }
  const checkout = (t) =>
    window.confirm(`Check out ${t.name}?\n\nThe bed becomes free and payment history is kept.`) &&
    act(() => api.post(`/tenants/${t.id}/checkout`));
  const remove = (t) =>
    window.confirm(
      `Permanently delete ${t.name} and all their payment records?\n\nUse "Check out" instead to keep history.`
    ) && act(() => api.del(`/tenants/${t.id}`));

  const tab = (v, text) => (
    <button
      onClick={() => setStatus(v)}
      className={`rounded-lg px-3 py-1.5 text-sm font-medium ${status === v ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}
    >
      {text}
    </button>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Tenants</h1>
          <p className="text-sm text-slate-500">{tenants ? `${shown.length} shown` : 'Loading…'}</p>
        </div>
        <button className={btnPrimary} onClick={() => setModal({})}>
          <Plus size={16} /> Check in tenant
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Search size={16} className="absolute left-3 top-3 text-slate-400" />
          <input
            className={`${inputCls} pl-9`}
            placeholder="Search name, phone or room"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="flex gap-1 rounded-xl border border-slate-200 bg-white p-1">
          {tab('active', 'Current')}
          {tab('former', 'Former')}
          {tab('all', 'All')}
        </div>
      </div>

      {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      {!tenants ? (
        <div className="flex justify-center py-20 text-indigo-600">
          <Loader2 className="animate-spin" />
        </div>
      ) : shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <Users className="mx-auto text-slate-300" size={40} />
          <h2 className="mt-3 font-semibold">No tenants found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Check in a tenant to a room, or change the filter.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Room</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Deposit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.phone}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{t.room.number}</p>
                    <p className="text-xs text-slate-500">{t.room.building.name}</p>
                  </td>
                  <td className="px-4 py-3">{fmtDate(t.joinedOn)}</td>
                  <td className="px-4 py-3">{inr(t.deposit)}</td>
                  <td className="px-4 py-3">
                    {t.leftOn ? (
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                        Left {fmtDate(t.leftOn)}
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        Staying
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => setModal({ tenant: t })}
                        className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        title="Edit"
                      >
                        <Pencil size={16} />
                      </button>
                      {!t.leftOn && (
                        <button
                          onClick={() => checkout(t)}
                          className="rounded-lg p-2 text-slate-400 hover:bg-amber-50 hover:text-amber-600"
                          title="Check out"
                        >
                          <LogOut size={16} />
                        </button>
                      )}
                      <button
                        onClick={() => remove(t)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        title="Delete"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modal && (
        <Modal
          title={modal.tenant ? `Edit ${modal.tenant.name}` : 'Check in tenant'}
          onClose={() => setModal(null)}
        >
          <TenantForm
            initial={modal.tenant}
            onClose={() => setModal(null)}
            onSaved={() => {
              setModal(null);
              load();
            }}
          />
        </Modal>
      )}
    </div>
  );
}
