import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Save,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Building2,
  CheckCircle2
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/layout/AdminLayout';
import { request } from '../../utils/request';
import { API_ENDPOINTS } from '../../utils/endpoints';
import { DEFAULT_FEATURE_FLAGS, saveFeatureFlagsToStorage } from '../../utils/featureFlags';

const ROLE_SECTIONS = [
  {
    role: 'sales',
    title: 'Akun Sales Lapangan (Mobile App)',
    desc: 'Atur menu dan fitur yang tampil di aplikasi mobile Sales.',
    icon: Smartphone,
    accent: 'emerald',
    items: [
      { key: 'attendance', label: 'Absensi Selfie & GPS' },
      { key: 'routes', label: 'Jadwal Rute Harian' },
      { key: 'customers', label: 'Database Toko / Outlet' },
      { key: 'orders', label: 'Pencatatan Order & Struk' },
      { key: 'van_stock', label: 'Stok Kendaraan (Van)' },
      { key: 'promos', label: 'Katalog Promo Pusat' },
      { key: 'allowances', label: 'Klaim Tunjangan Operasional' },
      { key: 'targets', label: 'Monitoring Target Penjualan' },
    ],
  },
  {
    role: 'supervisor',
    title: 'Akun Supervisor (SPV)',
    desc: 'Atur fitur operasional tim yang dapat diakses Supervisor (menu kas/setoran/produk/tunjangan terkunci permanen).',
    icon: UserCheck,
    accent: 'blue',
    items: [
      { key: 'dashboard', label: 'Dashboard & KPI Tim' },
      { key: 'targets', label: 'Target Bulanan & Mingguan Sales' },
      { key: 'tracking', label: 'Live GPS Tracking Sales' },
      { key: 'routes', label: 'Wilayah & Rute Kerja' },
      { key: 'orders', label: 'Persetujuan Pesanan' },
      { key: 'reports', label: 'Laporan & Hit Rate' },
      { key: 'customers', label: 'Database Toko / Outlet' },
      { key: 'promotions', label: 'Agenda Promo Bulanan' },
      { key: 'attendance', label: 'Monitoring Absensi (Lihat Saja)' },
      { key: 'users', label: 'Daftar Tim Sales (Lihat Saja)' },
    ],
  },
  {
    role: 'admin',
    title: 'Akun Admin Cabang / Manager',
    desc: 'Aktifkan atau nonaktifkan modul yang tersedia pada dashboard Admin cabang.',
    icon: Building2,
    accent: 'purple',
    items: [
      { key: 'dashboard', label: 'Dashboard & KPI Cabang' },
      { key: 'deposits', label: 'Setoran Harian Sales' },
      { key: 'targets', label: 'Target Mingguan & Target Owner' },
      { key: 'tracking', label: 'Live GPS Tracking' },
      { key: 'routes', label: 'Wilayah & Rute Kerja' },
      { key: 'orders', label: 'Persetujuan Pesanan' },
      { key: 'allowances', label: 'Tunjangan Operasional' },
      { key: 'reports', label: 'Laporan & Hit Rate' },
      { key: 'accounting', label: 'Sistem Pembukuan & Kas' },
      { key: 'customers', label: 'Database Toko / Outlet' },
      { key: 'products', label: 'Katalog Produk Snack' },
      { key: 'van_stocks', label: 'Stok Kendaraan (Van)' },
      { key: 'promotions', label: 'Agenda Promo Bulanan' },
      { key: 'attendance', label: 'Monitoring & Edit Absensi' },
      { key: 'users', label: 'Manajemen User & Sales' },
    ],
  },
];

export default function OwnerFeatureControl() {
  const [flags, setFlags] = useState(DEFAULT_FEATURE_FLAGS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchFlags();
  }, []);

  const fetchFlags = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.SETTINGS.FEATURE_FLAGS);
      const serverFlags = res.data?.flags;
      if (serverFlags) {
        setFlags({
          sales: { ...DEFAULT_FEATURE_FLAGS.sales, ...(serverFlags.sales || {}) },
          supervisor: { ...DEFAULT_FEATURE_FLAGS.supervisor, ...(serverFlags.supervisor || {}) },
          admin: { ...DEFAULT_FEATURE_FLAGS.admin, ...(serverFlags.admin || {}) },
        });
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memuat pengaturan fitur');
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = (role, key) => {
    setFlags((prev) => ({
      ...prev,
      [role]: {
        ...prev[role],
        [key]: prev[role]?.[key] === false,
      },
    }));
  };

  const handleSetAllRole = (role, enabled) => {
    const section = ROLE_SECTIONS.find((s) => s.role === role);
    if (!section) return;
    const nextRoleFlags = {};
    section.items.forEach((it) => {
      nextRoleFlags[it.key] = enabled;
    });
    setFlags((prev) => ({
      ...prev,
      [role]: { ...prev[role], ...nextRoleFlags },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await request.put(API_ENDPOINTS.OWNER.FEATURE_FLAGS, { flags });
      const updated = res.data?.flags || flags;
      saveFeatureFlagsToStorage(updated);
      toast.success('Pengaturan visibilitas fitur untuk Sales, SPV, dan Admin berhasil disimpan!');
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan pengaturan fitur');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight flex items-center gap-2">
            <Sliders className="h-6 w-6 text-emerald-600" />
            Kontrol Fitur &amp; Hak Menu Akun (Owner)
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Aktifkan atau nonaktifkan fitur yang muncul di akun <strong>Sales</strong>, <strong>Supervisor</strong>, dan <strong>Admin</strong> secara real-time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchFlags}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Muat Ulang</span>
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan Fitur'}</span>
          </button>
        </div>
      </div>

      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 mb-6 flex items-start gap-3 text-xs text-emerald-900">
        <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <p className="font-bold">Kontrol Penuh Akun Owner</p>
          <p className="text-emerald-800 mt-0.5">
            Perubahan akan langsung berlaku ketika user membuka aplikasi atau menyegarkan halaman. Untuk role Supervisor, menu finansial (Pembukuan &amp; Kas, Setoran Harian, Katalog Produk, Tunjangan) tetap disembunyikan sesuai kebijakan sistem.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-72 bg-white rounded-2xl border border-slate-100 animate-pulse p-5" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {ROLE_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const roleMap = flags[sec.role] || {};
            const activeCount = sec.items.filter((i) => roleMap[i.key] !== false).length;

            return (
              <div
                key={sec.role}
                className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col"
              >
                <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <div className="flex items-center gap-2">
                      <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm font-black text-slate-800">{sec.title}</h3>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {activeCount}/{sec.items.length} Aktif
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">{sec.desc}</p>

                  <div className="flex gap-2 mt-3">
                    <button
                      type="button"
                      onClick={() => handleSetAllRole(sec.role, true)}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                    >
                      Aktifkan Semua
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetAllRole(sec.role, false)}
                      className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200"
                    >
                      Nonaktifkan Semua
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 p-2 flex-1">
                  {sec.items.map((item) => {
                    const enabled = roleMap[item.key] !== false;
                    return (
                      <label
                        key={item.key}
                        className="flex items-center justify-between px-3 py-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <div className="flex items-center gap-2 pr-2">
                          <CheckCircle2
                            className={`h-4 w-4 shrink-0 ${
                              enabled ? 'text-emerald-600' : 'text-slate-300'
                            }`}
                          />
                          <span className={`text-xs font-semibold ${enabled ? 'text-slate-800' : 'text-slate-400 line-through'}`}>
                            {item.label}
                          </span>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={enabled}
                          onClick={() => handleToggle(sec.role, item.key)}
                          className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
                            enabled ? 'bg-emerald-600' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform ${
                              enabled ? 'translate-x-4.5' : 'translate-x-1'
                            }`}
                          />
                        </button>
                      </label>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </AdminLayout>
  );
}
