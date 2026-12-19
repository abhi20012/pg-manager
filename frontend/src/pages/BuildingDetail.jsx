import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Plus, Pencil, Trash2, Loader2, Users } from 'lucide-react';
import { api, inr } from '../api';
import Modal from '../components/Modal';
import { inputCls, btnPrimary, btnGhost, errText } from '../ui';

function RoomForm({ buildingId, initial, onSaved, onClose }) {
  const [form, setForm] = useState({
    number: initial?.number ?? '',
    floor: initial?.floor ?? 0,
    capacity: initial?.capacity ?? 1,
    rent: initial?.rent ?? '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    const body = {
      number: form.number,
      floor: Number(form.floor),
      capacity: Number(form.capacity),
      rent: Number(form.rent),
    };
    try {
      if (initial) await api.patch(`/rooms/${initial.id}`, body);
      else await api.post(`/buildings/${buildingId}/rooms`, body);
      onSaved();
    } catch (err) {
      setError(errText(err));
      setBusy(false);
    }
  }

  const label = 'mb-1 block text-xs font-medium text-slate-500';
  return (
    <form onSubmit={submit} className="space-y-3">
      <div>
        <label className={label}>Room number</label>
        <input
          className={inputCls}
          placeholder="e.g. 101"
          value={form.number}
          onChange={set('number')}
          required
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={label}>Floor</label>
          <input
            className={inputCls}
            type="number"
            min="0"
            value={form.floor}
            onChange={set('floor')}
            required
          />
        </div>
        <div>
          <label className={label}>Beds (capacity)</label>
          <input
            className={inputCls}
            type="number"
            min="1"
            max="20"
            value={form.capacity}
            onChange={set('capacity')}
            required
          />
        </div>
      </div>
      <div>
        <label className={label}>Monthly rent per bed (₹)</label>
        <input
          className={inputCls}
          type="number"
          min="0"
          placeholder="6500"
          value={form.rent}
          onChange={set('rent')}
          required
        />
      </div>
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btnGhost} onClick={onClose}>
          Cancel
        </button>
        <button className={btnPrimary} disabled={busy}>
          {busy && <Loader2 size={16} className="animate-spin" />}
          {initial ? 'Save changes' : 'Add room'}
        </button>
      </div>
    </form>
  );
}

export default function BuildingDetail() {
  const { id } = useParams();
  const [building, setBuilding] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);

  const load = () =>
    api
      .get(`/buildings/${id}`)
      .then((d) => setBuilding(d.building))
      .catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, [id]);

  async function removeRoom(r) {
    const ok = window.confirm(
      `Delete room ${r.number}?\n\nThis also deletes its tenants and their payment records. This cannot be undone.`
    );
    if (!ok) return;
    try {
      await api.del(`/rooms/${r.id}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) {
    return (
      <div className="space-y-3">
        <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>
        <Link to="/buildings" className="text-sm text-indigo-600 hover:underline">
          ← Back to buildings
        </Link>
      </div>
    );
  }
  if (!building) {
    return (
      <div className="flex justify-center py-20 text-indigo-600">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  const totalBeds = building.rooms.reduce((s, r) => s + r.capacity, 0);
  const filled = building.rooms.reduce((s, r) => s + r._count.tenants, 0);

  return (
    <div className="space-y-6">
      <Link
        to="/buildings"
        className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-indigo-600"
      >
        <ArrowLeft size={16} /> All buildings
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{building.name}</h1>
          <p className="flex items-center gap-1 text-sm text-slate-500">
            <MapPin size={14} /> {building.address}, {building.city} · {filled}/{totalBeds} beds
            filled
          </p>
        </div>
        <button className={btnPrimary} onClick={() => setModal({})}>
          <Plus size={16} /> Add room
        </button>
      </div>

      {building.rooms.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <h2 className="font-semibold">No rooms yet</h2>
          <p className="mt-1 text-sm text-slate-500">Add rooms with their beds and monthly rent.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {building.rooms.map((r) => {
            const used = r._count.tenants;
            const pct = Math.round((used / r.capacity) * 100);
            const full = used >= r.capacity;
            return (
              <div
                key={r.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-lg font-bold">Room {r.number}</h3>
                    <p className="text-xs text-slate-500">Floor {r.floor}</p>
                  </div>
                  <div className="flex gap-1">
                    <button
                      onClick={() => setModal({ room: r })}
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                      title="Edit"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      onClick={() => removeRoom(r)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                <p className="mt-3 text-xl font-bold text-indigo-700">
                  {inr(r.rent)}{' '}
                  <span className="text-xs font-normal text-slate-500">/ bed / month</span>
                </p>

                <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${full ? 'bg-emerald-500' : 'bg-indigo-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                  <Users size={14} /> {used} of {r.capacity} beds
                  <span
                    className={`ml-auto rounded-full px-2 py-0.5 font-medium ${full ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
                  >
                    {full ? 'Full' : `${r.capacity - used} vacant`}
                  </span>
                </p>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.room ? `Edit room ${modal.room.number}` : 'Add room'}
          onClose={() => setModal(null)}
        >
          <RoomForm
            buildingId={building.id}
            initial={modal.room}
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
