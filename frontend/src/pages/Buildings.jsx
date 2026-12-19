import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, MapPin, DoorOpen, Plus, Pencil, Trash2, Loader2 } from 'lucide-react';
import { api } from '../api';
import Modal from '../components/Modal';
import { inputCls, btnPrimary, btnGhost, errText } from '../ui';

function BuildingForm({ initial, onSaved, onClose }) {
  const [form, setForm] = useState({
    name: initial?.name ?? '',
    address: initial?.address ?? '',
    city: initial?.city ?? '',
  });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (initial) await api.patch(`/buildings/${initial.id}`, form);
      else await api.post('/buildings', form);
      onSaved();
    } catch (err) {
      setError(errText(err));
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <input
        className={inputCls}
        placeholder="Building name (e.g. Sunrise PG)"
        value={form.name}
        onChange={set('name')}
        required
      />
      <input
        className={inputCls}
        placeholder="Address"
        value={form.address}
        onChange={set('address')}
        required
      />
      <input
        className={inputCls}
        placeholder="City"
        value={form.city}
        onChange={set('city')}
        required
      />
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className={btnGhost} onClick={onClose}>
          Cancel
        </button>
        <button className={btnPrimary} disabled={busy}>
          {busy && <Loader2 size={16} className="animate-spin" />}
          {initial ? 'Save changes' : 'Add building'}
        </button>
      </div>
    </form>
  );
}

export default function Buildings() {
  const [buildings, setBuildings] = useState(null);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // { building } -> edit, {} -> add

  const load = () =>
    api
      .get('/buildings')
      .then((d) => setBuildings(d.buildings))
      .catch((e) => setError(e.message));
  useEffect(() => {
    load();
  }, []);

  async function remove(b) {
    const ok = window.confirm(
      `Delete "${b.name}"?\n\nThis also deletes all its rooms, tenants and payment records. This cannot be undone.`
    );
    if (!ok) return;
    try {
      await api.del(`/buildings/${b.id}`);
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>;
  if (!buildings) {
    return (
      <div className="flex justify-center py-20 text-indigo-600">
        <Loader2 className="animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Buildings</h1>
          <p className="text-sm text-slate-500">
            {buildings.length} propert{buildings.length === 1 ? 'y' : 'ies'}
          </p>
        </div>
        <button className={btnPrimary} onClick={() => setModal({})}>
          <Plus size={16} /> Add building
        </button>
      </div>

      {buildings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-16 text-center">
          <Building2 className="mx-auto text-slate-300" size={40} />
          <h2 className="mt-3 font-semibold">No buildings yet</h2>
          <p className="mt-1 text-sm text-slate-500">
            Add your first PG building to start adding rooms.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {buildings.map((b) => (
            <div
              key={b.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
            >
              <div className="flex items-start justify-between">
                <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                  <Building2 size={20} />
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setModal({ building: b })}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                    title="Edit"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => remove(b)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
              <Link to={`/buildings/${b.id}`} className="mt-3 block">
                <h3 className="text-lg font-bold hover:text-indigo-700">{b.name}</h3>
                <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                  <MapPin size={14} /> {b.address}, {b.city}
                </p>
                <p className="mt-4 flex items-center gap-1 text-sm font-medium text-slate-600">
                  <DoorOpen size={16} /> {b._count.rooms} room(s){' '}
                  <span className="ml-auto text-indigo-600">Manage →</span>
                </p>
              </Link>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.building ? 'Edit building' : 'Add building'}
          onClose={() => setModal(null)}
        >
          <BuildingForm
            initial={modal.building}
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
