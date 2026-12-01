import React, { useState, useEffect } from 'react';
import {
  Award,
  Plus,
  Edit2,
  Trash2,
  Building2,
  Calendar,
  TrendingUp,
  Target,
  Shield
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/layout/AdminLayout';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import AppSelect from '../../components/common/AppSelect';
import { request } from '../../utils/request';
import { API_ENDPOINTS } from '../../utils/endpoints';
import { getCurrentMonthISO, formatMonthYearID } from '../../utils/dateFormat';

export default function ManagementTargets() {
  const user = JSON.parse(localStorage.getItem('alsyifa_user') || '{}');
  const isOwner = user.role === 'owner';

  const [selectedMonth, setSelectedMonth] = useState(getCurrentMonthISO());
  const [targets, setTargets] = useState([]);
  const [mgmtUsers, setMgmtUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    user_id: '',
    month: getCurrentMonthISO(),
    target_rupiah: '',
    target_pack: '',
    notes: '',
  });

  const [deleteId, setDeleteId] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    fetchTargets();
  }, [selectedMonth]);

  const fetchTargets = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.OWNER.MANAGEMENT_TARGETS, {
        month: selectedMonth,
      });
      setTargets(res.data?.targets || []);
      setMgmtUsers(res.data?.management_users || []);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat target bulanan manajemen');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setForm({
      user_id: mgmtUsers[0]?.id ? String(mgmtUsers[0].id) : '',
      month: selectedMonth,
      target_rupiah: '',
      target_pack: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (item) => {
    setForm({
      user_id: String(item.user_id),
      month: item.month || selectedMonth,
      target_rupiah: item.target_rupiah || '',
      target_pack: item.target_pack || '',
      notes: item.notes || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.user_id || !form.month) {
      toast.error('Pilih akun Supervisor / Admin dan periode bulan');
      return;
    }
    setSaving(true);
    try {
      await request.post(API_ENDPOINTS.OWNER.MANAGEMENT_TARGETS, {
        user_id: Number(form.user_id),
        month: form.month,
        target_rupiah: Number(form.target_rupiah || 0),
        target_pack: Number(form.target_pack || 0),
        notes: form.notes,
      });
      toast.success('Target bulanan berhasil disimpan!');
      setModalOpen(false);
      fetchTargets();
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan target bulanan');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await request.del(`${API_ENDPOINTS.OWNER.MANAGEMENT_TARGETS}/${deleteId}`);
      toast.success('Target bulanan berhasil dihapus');
      setDeleteOpen(false);
      setDeleteId(null);
      fetchTargets();
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus target');
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Award className="h-6 w-6 text-emerald-600" />
            {isOwner ? 'Target Bulanan Supervisor & Admin' : 'Target Bulanan dari Owner'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {isOwner
              ? 'Tetapkan dan pantau realisasi target penjualan bulanan untuk masing-masing Supervisor dan Admin Cabang.'
              : 'Daftar target bulanan yang diberikan langsung oleh Owner kepada akun Anda untuk periode berjalan.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-sm">
            <Calendar className="h-4 w-4 text-emerald-600" />
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="text-xs font-bold text-slate-800 bg-transparent focus:outline-none"
            />
          </div>

          {isOwner && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200"
            >
              <Plus className="h-4 w-4" />
              <span>Tetapkan Target SPV / Admin</span>
            </button>
          )}
        </div>
      </div>

      {/* Cards / Table View */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-8 text-center text-xs text-slate-400">
          Memuat data target bulanan periode {formatMonthYearID(selectedMonth)}...
        </div>
      ) : targets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {targets.map((t) => {
            const targetRp = Number(t.target_rupiah || 0);
            const actualRp = Number(t.actual_rupiah || 0);
            const pctRp = targetRp > 0 ? Math.min(100, Math.round((actualRp / targetRp) * 100)) : 0;

            const targetPack = Number(t.target_pack || 0);
            const actualPack = Number(t.actual_pack || 0);
            const pctPack = targetPack > 0 ? Math.min(100, Math.round((actualPack / targetPack) * 100)) : 0;

            return (
              <div
                key={t.id || `user-${t.user_id}`}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                          t.user_role === 'supervisor'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}
                      >
                        <Shield className="h-3 w-3" /> {t.user_role}
                      </span>
                      {t.branch_city && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                          <Building2 className="h-3 w-3" /> {t.branch_city}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-black text-slate-800 mt-1.5">{t.user_name}</h3>
                    <p className="text-[11px] text-slate-400">Periode: {formatMonthYearID(t.month || selectedMonth)}</p>
                  </div>

                  {isOwner && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(t)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50"
                        title="Edit Target"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      {t.id && (
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteId(t.id);
                            setDeleteOpen(true);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50"
                          title="Hapus Target"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Progress Rupiah */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold flex items-center gap-1">
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> Target Omset (Rupiah)
                    </span>
                    <span className="font-black text-emerald-700">{pctRp}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-emerald-600 transition-all"
                      style={{ width: `${pctRp}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-600">
                    <span>Realisasi: <strong>Rp {actualRp.toLocaleString('id-ID')}</strong></span>
                    <span>Target: <strong>Rp {targetRp.toLocaleString('id-ID')}</strong></span>
                  </div>
                </div>

                {/* Progress Pack */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold flex items-center gap-1">
                      <Target className="h-3.5 w-3.5 text-blue-600" /> Target Volume (Pack)
                    </span>
                    <span className="font-black text-blue-700">{pctPack}%</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${pctPack}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px] font-mono text-slate-600">
                    <span>Realisasi: <strong>{actualPack.toLocaleString('id-ID')} Pack</strong></span>
                    <span>Target: <strong>{targetPack.toLocaleString('id-ID')} Pack</strong></span>
                  </div>
                </div>

                {t.notes && (
                  <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-[11px] text-amber-900">
                    <strong>Catatan Owner:</strong> {t.notes}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-xs text-slate-400">
          <Award className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <p className="font-bold text-slate-600">Belum ada target bulanan yang ditetapkan pada periode {formatMonthYearID(selectedMonth)}.</p>
          {isOwner && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="mt-3 px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs"
            >
              + Tetapkan Target Pertama
            </button>
          )}
        </div>
      )}

      {/* Modal Set Target (Owner Only) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Tetapkan Target Bulanan Supervisor / Admin"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Pilih Akun Supervisor / Admin *
            </label>
            <AppSelect
              value={form.user_id}
              onChange={(val) => setForm({ ...form, user_id: val })}
              placeholder="Pilih akun..."
              options={mgmtUsers.map((u) => ({
                value: String(u.id),
                label: `${u.name} (${u.role.toUpperCase()}${u.branch_city ? ` - ${u.branch_city}` : ''})`,
              }))}
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Bulan Target *
            </label>
            <input
              type="month"
              required
              value={form.month}
              onChange={(e) => setForm({ ...form, month: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 font-bold"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Target Omset (Rp) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.target_rupiah}
                onChange={(e) => setForm({ ...form, target_rupiah: e.target.value })}
                placeholder="50000000"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Target Volume (Pack) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={form.target_pack}
                onChange={(e) => setForm({ ...form, target_pack: e.target.value })}
                placeholder="3000"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 font-bold"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Instruksi / Catatan Owner
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Arahan target bulan ini..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow disabled:opacity-50"
            >
              {saving ? 'Menyimpan...' : 'Simpan Target'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Target Bulanan"
        message="Apakah Anda yakin ingin menghapus target bulanan ini?"
      />
    </AdminLayout>
  );
}
