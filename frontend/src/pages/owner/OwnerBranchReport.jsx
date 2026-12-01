import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2,
  Download,
  Printer,
  RefreshCw,
  Search,
  TrendingUp,
  Store,
  DollarSign,
  PieChart,
  FileSpreadsheet,
  CheckCircle2,
  AlertCircle,
  BarChart3,
  Plus,
  Edit2,
  Trash2
} from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/layout/AdminLayout';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import AppSelect from '../../components/common/AppSelect';
import AddBranchCityModal from '../../components/owner/AddBranchCityModal';
import { request } from '../../utils/request';
import { API_ENDPOINTS } from '../../utils/endpoints';
import { formatDateID, getTodayISO, getCurrentMonthISO } from '../../utils/dateFormat';

// Chart.js & React-Chartjs-2
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
);

export default function OwnerBranchReport() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState('all');
  const [periodMode, setPeriodMode] = useState('all'); // 'all' | 'day' | 'month' | 'year'
  const [filterDate, setFilterDate] = useState(getTodayISO());
  const [filterMonth, setFilterMonth] = useState(getCurrentMonthISO());
  const [filterYear, setFilterYear] = useState(String(new Date().getFullYear()));
  const [addCityOpen, setAddCityOpen] = useState(false);

  // Edit & Delete Branch City State
  const [editBranchModalOpen, setEditBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState(null);
  const [editBranchForm, setEditBranchForm] = useState({ city_name: '', province_name: '', notes: '' });
  const [savingBranch, setSavingBranch] = useState(false);
  const [deleteBranchTarget, setDeleteBranchTarget] = useState(null);
  const [deleteBranchOpen, setDeleteBranchOpen] = useState(false);

  const handleOpenEditBranch = (b) => {
    setEditingBranch(b);
    setEditBranchForm({
      city_name: b.branch_city || '',
      province_name: b.province_name || 'Jawa Timur',
      notes: b.notes || '',
    });
    setEditBranchModalOpen(true);
  };

  const handleSaveEditBranch = async (e) => {
    e.preventDefault();
    if (!editingBranch || !editBranchForm.city_name.trim()) {
      toast.error('Nama kota / cabang wajib diisi');
      return;
    }
    setSavingBranch(true);
    try {
      const nextName = editBranchForm.city_name.trim();
      if (editingBranch.branch_id) {
        await request.put(API_ENDPOINTS.BRANCHES.UPDATE(editingBranch.branch_id), {
          city_name: nextName,
          province_name: editBranchForm.province_name.trim() || 'Jawa Timur',
          notes: editBranchForm.notes,
        });
      } else {
        await request.put(API_ENDPOINTS.BRANCHES.RENAME, {
          old_city_name: editingBranch.branch_city,
          city_name: nextName,
          province_name: editBranchForm.province_name.trim() || 'Jawa Timur',
          notes: editBranchForm.notes,
        });
      }
      toast.success(`Kota/Cabang berhasil diperbarui menjadi "${nextName}"!`);
      setEditBranchModalOpen(false);
      if (selectedCity.toLowerCase() === (editingBranch.branch_city || '').toLowerCase()) {
        setSelectedCity(nextName);
      }
      fetchBranchAnalytics();
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui kota cabang');
    } finally {
      setSavingBranch(false);
    }
  };

  const handleConfirmDeleteBranch = async () => {
    if (!deleteBranchTarget) return;
    try {
      let res;
      if (deleteBranchTarget.branch_id && Number(deleteBranchTarget.total_customers || 0) === 0) {
        res = await request.del(API_ENDPOINTS.BRANCHES.DELETE(deleteBranchTarget.branch_id));
      } else {
        res = await request.del(API_ENDPOINTS.BRANCHES.DELETE_BY_NAME(deleteBranchTarget.branch_city));
      }
      toast.success(res.message || `Kota "${deleteBranchTarget.branch_city}" berhasil dihapus!`);
      if (selectedCity.toLowerCase() === (deleteBranchTarget.branch_city || '').toLowerCase()) {
        setSelectedCity('all');
      }
      setDeleteBranchOpen(false);
      setDeleteBranchTarget(null);
      fetchBranchAnalytics();
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus kota cabang');
    }
  };

  useEffect(() => {
    fetchBranchAnalytics();
  }, [selectedCity, periodMode, filterDate, filterMonth, filterYear]);

  const fetchBranchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.OWNER.ANALYTICS, {
        city: selectedCity !== 'all' ? selectedCity : undefined,
        period_mode: periodMode,
        date: periodMode === 'day' ? filterDate : undefined,
        month: periodMode === 'month' ? filterMonth : undefined,
        year: periodMode === 'year' ? filterYear : undefined,
      });
      setData(res.data);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat laporan cabang');
    } finally {
      setLoading(false);
    }
  };

  const branches = data?.branch_performance || [];
  const productBreakdown = data?.product_breakdown || [];
  const newAdminBranches = data?.new_admin_branches || branches.filter((b) => b.source === 'admin' || b.source === 'sales');
  const availableCities = data?.available_cities || Array.from(new Set(branches.map(b => b.branch_city)));
  const selectedCityData = selectedCity !== 'all' 
    ? (data?.selected_city_data || branches.find(b => b.branch_city.toLowerCase() === selectedCity.toLowerCase())) 
    : null;

  // Summary Metrics
  const totalBranches = branches.length;
  const totalOutlets = branches.reduce((sum, b) => sum + Number(b.total_customers || 0), 0);
  const totalOrders = branches.reduce((sum, b) => sum + Number(b.total_orders || 0), 0);
  const totalItemsSold = branches.reduce((sum, b) => sum + Number(b.total_items_sold || 0), 0);
  const totalRevenue = branches.reduce((sum, b) => sum + Number(b.revenue || 0), 0);
  const totalCogs = branches.reduce((sum, b) => sum + Number(b.cogs || 0), 0);
  const totalProfit = totalRevenue - totalCogs;
  const avgMargin = totalRevenue > 0 ? ((totalProfit / totalRevenue) * 100).toFixed(1) : 0;

  // Filtered branches
  const filteredBranches = useMemo(() => {
    if (!search.trim()) return branches;
    const q = search.toLowerCase();
    return branches.filter((b) => b.branch_city.toLowerCase().includes(q));
  }, [branches, search]);

  // Chart Data: Bar Chart (Omzet vs Modal vs Laba per Cabang)
  const branchBarData = useMemo(() => {
    const list = filteredBranches.slice(0, 8);
    return {
      labels: list.map((b) => b.branch_city),
      datasets: [
        {
          label: 'Omzet Penjualan',
          data: list.map((b) => Number(b.revenue || 0)),
          backgroundColor: 'rgba(59, 130, 246, 0.85)',
          borderColor: '#2563eb',
          borderWidth: 1.5,
          borderRadius: 8,
          hoverBackgroundColor: 'rgba(37, 99, 235, 1)',
        },
        {
          label: 'Modal HPP',
          data: list.map((b) => Number(b.cogs || 0)),
          backgroundColor: 'rgba(245, 158, 11, 0.85)',
          borderColor: '#d97706',
          borderWidth: 1.5,
          borderRadius: 8,
          hoverBackgroundColor: 'rgba(217, 119, 6, 1)',
        },
        {
          label: 'Laba Bersih',
          data: list.map((b) => Number(b.profit || 0)),
          backgroundColor: 'rgba(16, 185, 129, 0.85)',
          borderColor: '#059669',
          borderWidth: 1.5,
          borderRadius: 8,
          hoverBackgroundColor: 'rgba(5, 150, 105, 1)',
        },
      ],
    };
  }, [filteredBranches]);

  const branchBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          boxHeight: 8,
          font: { size: 11, weight: '600' },
          color: '#334155',
          padding: 14,
        },
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 12,
        cornerRadius: 10,
        callbacks: {
          label: function (ctx) {
            return ` ${ctx.dataset.label}: Rp ${Number(ctx.raw || 0).toLocaleString('id-ID')}`;
          },
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { size: 11, weight: '600' } },
      },
      y: {
        grid: { color: '#f1f5f9' },
        ticks: {
          color: '#64748b',
          font: { size: 11, family: 'monospace' },
          callback: function (val) {
            if (val >= 1000000) return `Rp ${(val / 1000000).toFixed(1)} Jt`;
            if (val >= 1000) return `Rp ${(val / 1000).toFixed(0)} Rb`;
            return `Rp ${val}`;
          },
        },
      },
    },
  };

  // Chart Data: Doughnut Chart (Kontribusi Omzet per Cabang)
  const contributionDoughnutData = useMemo(() => {
    const list = branches.slice(0, 5);
    const otherRevenue = branches.slice(5).reduce((s, b) => s + Number(b.revenue || 0), 0);
    const labels = list.map((b) => b.branch_city);
    const dataVals = list.map((b) => Number(b.revenue || 0));

    if (otherRevenue > 0) {
      labels.push('Cabang Lainnya');
      dataVals.push(otherRevenue);
    }

    return {
      labels: labels.length > 0 ? labels : ['Semua Cabang'],
      datasets: [
        {
          data: dataVals.length > 0 ? dataVals : [1],
          backgroundColor: [
            'rgba(16, 185, 129, 0.85)',
            'rgba(59, 130, 246, 0.85)',
            'rgba(245, 158, 11, 0.85)',
            'rgba(168, 85, 247, 0.85)',
            'rgba(236, 72, 153, 0.85)',
            'rgba(100, 116, 139, 0.85)',
          ],
          borderColor: ['#059669', '#2563eb', '#d97706', '#9333ea', '#db2777', '#475569'],
          borderWidth: 1.5,
          hoverOffset: 6,
        },
      ],
    };
  }, [branches]);

  const contributionDoughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '68%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          usePointStyle: true,
          font: { size: 10, weight: '600' },
          color: '#475569',
          padding: 8,
        },
      },
      tooltip: {
        backgroundColor: '#0f172a',
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: function (ctx) {
            const val = ctx.raw || 0;
            const pct = totalRevenue > 0 ? ((val / totalRevenue) * 100).toFixed(1) : 0;
            return ` ${ctx.label}: Rp ${Number(val).toLocaleString('id-ID')} (${pct}%)`;
          },
        },
      },
    },
  };

  // Export to CSV Function
  const handleExportCSV = () => {
    if (branches.length === 0) {
      toast.error('Tidak ada data untuk diunduh');
      return;
    }

    const headers = [
      'No',
      'Nama Cabang / Kota',
      'Total Toko / Outlet',
      'Total Faktur Pesanan',
      'Omzet Penjualan (Rp)',
      'Modal HPP (Rp)',
      'Laba Wilayah (Rp)',
      'Margin Laba (%)',
      'Kontribusi Omzet (%)'
    ];

    const rows = branches.map((b, idx) => {
      const rev = Number(b.revenue || 0);
      const contribution = totalRevenue > 0 ? ((rev / totalRevenue) * 100).toFixed(1) : '0';
      return [
        idx + 1,
        `"${b.branch_city.replace(/"/g, '""')}"`,
        b.total_customers,
        b.total_orders,
        rev,
        Number(b.cogs || 0),
        Number(b.profit || 0),
        `"${b.margin_percent}%"`,
        `"${contribution}%"`
      ].join(',');
    });

    // Summary row
    rows.push([
      'TOTAL',
      '"SEMUA CABANG"',
      totalOutlets,
      totalOrders,
      totalRevenue,
      totalCogs,
      totalProfit,
      `"${avgMargin}%"`,
      '"100%"'
    ].join(','));

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Laporan_Keuangan_Cabang_ALSYFA_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success('Laporan Cabang berhasil diunduh (CSV)');
  };

  // Print Handler
  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminLayout>
      {/* Header & Quick Action Buttons */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
              Laporan Keuangan & Kontribusi Tiap Cabang
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              <Building2 className="h-3 w-3" /> Laporan Eksekutif
            </span>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Analisis omzet penjualan, modal produk (HPP), dan laba bersih per wilayah Kabupaten / Kota operasional ALSYFA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setAddCityOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white hover:bg-blue-700 text-xs font-bold shadow-sm shadow-blue-200 transition-all"
            title="Tambah Kota / Cabang (All Jawa Timur)"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Kota / Cabang</span>
          </button>

          <button
            onClick={fetchBranchAnalytics}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-sm transition-all disabled:opacity-50"
            title="Segarkan Data"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-emerald-600' : 'text-slate-500'}`} />
            <span className="hidden sm:inline">Segarkan</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold shadow-sm shadow-emerald-200 transition-all"
            title="Download Spreadsheet CSV"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download CSV</span>
          </button>

          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold shadow-sm transition-all"
            title="Cetak Laporan"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Cetak</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Wilayah Cabang</span>
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <Building2 className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-slate-800 font-mono">
            {totalBranches} Kota / Kab
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            Tersebar di {totalOutlets} Outlet Terdaftar
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Omzet Kotor &amp; Item Terjual</span>
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
              <DollarSign className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-slate-800 font-mono">
            Rp {totalRevenue.toLocaleString('id-ID')}
          </h3>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            {totalItemsSold.toLocaleString('id-ID')} item produk • {totalOrders} faktur
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Modal HPP Produk</span>
            <div className="p-2 bg-amber-50 text-amber-600 rounded-xl">
              <PieChart className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-slate-800 font-mono">
            Rp {totalCogs.toLocaleString('id-ID')}
          </h3>
          <p className="text-[11px] text-slate-400 mt-1">
            Biaya Pokok Barang Terjual
          </p>
        </div>

        <div className="bg-gradient-to-br from-emerald-50/70 to-white p-5 rounded-2xl border border-emerald-300 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Laba Bersih Cabang</span>
            <div className="p-2 bg-emerald-600 text-white rounded-xl shadow-sm">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <h3 className="text-2xl font-black text-emerald-700 font-mono">
            Rp {totalProfit.toLocaleString('id-ID')}
          </h3>
          <p className="text-[11px] text-emerald-700 font-bold mt-1">
            Rata-rata Margin: +{avgMargin}%
          </p>
        </div>
      </div>

      {/* Pemberitahuan Pembukaan Kota Baru dari Admin / Sales */}
      {newAdminBranches.length > 0 && (
        <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-white border border-emerald-200 rounded-2xl p-4 mb-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2 text-emerald-800 font-extrabold text-xs uppercase tracking-wider">
              <Building2 className="h-4 w-4 text-emerald-600" />
              <span>Pembukaan Kota / Cabang Baru Terhubung ({newAdminBranches.length} Kota)</span>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-600 text-white w-fit">
              Sinkron Otomatis dari Admin & Lapangan
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {newAdminBranches.map((nb, idx) => (
              <button
                key={`${nb.branch_city}-${idx}`}
                type="button"
                onClick={() => setSelectedCity(nb.branch_city)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-slate-800 hover:bg-emerald-50 shadow-sm transition-colors"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>{nb.branch_city}</span>
                {nb.province_name && <span className="text-[10px] text-slate-400">({nb.province_name})</span>}
                {nb.opened_date && <span className="text-[10px] font-mono text-emerald-700">• {formatDateID(nb.opened_date)}</span>}
                <span className="text-[9px] uppercase px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-extrabold">
                  {nb.source === 'sales' ? 'Sales' : 'Admin'}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* City Category & Date/Month/Year Filter Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm mb-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-700 rounded-xl">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                Filter Cabang Kota &amp; Kategori Periode (Tanggal / Bulan / Tahun)
              </h4>
              <p className="text-[11px] text-slate-500">Pilih kota cabang dan periode harian/bulanan/tahunan untuk melihat rincian laba &amp; item terjual</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
            <div className="w-full sm:w-64">
              <AppSelect
                value={selectedCity}
                onChange={(val) => setSelectedCity(val || 'all')}
                placeholder="Cari atau pilih kota / cabang..."
                isSearchable={true}
                options={[
                  { value: 'all', label: `Semua Cabang (${branches.length} Wilayah Kota)` },
                  ...availableCities.map((cName) => ({
                    value: cName,
                    label: `📍 ${cName}`,
                  })),
                ]}
              />
            </div>

            <button
              type="button"
              onClick={() => setAddCityOpen(true)}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition-colors shrink-0"
              title="Tambah / Uncheck Hapus Kota Cabang (wilayah.id)"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Tambah / Hapus Kota</span>
            </button>
          </div>
        </div>

        {/* Period Filter Controls: Semua | Per Hari/Tanggal | Per Bulan | Per Tahun */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {[
              { key: 'all', label: 'Semua Waktu' },
              { key: 'day', label: 'Per Tanggal / Harian' },
              { key: 'month', label: 'Per Bulan' },
              { key: 'year', label: 'Per Tahun' },
            ].map((pm) => (
              <button
                key={pm.key}
                type="button"
                onClick={() => setPeriodMode(pm.key)}
                className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                  periodMode === pm.key
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {pm.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {periodMode === 'day' && (
              <input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 font-bold text-slate-800 bg-white"
              />
            )}
            {periodMode === 'month' && (
              <input
                type="month"
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 font-bold text-slate-800 bg-white"
              />
            )}
            {periodMode === 'year' && (
              <select
                value={filterYear}
                onChange={(e) => setFilterYear(e.target.value)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 font-bold text-slate-800 bg-white"
              >
                {[2024, 2025, 2026, 2027].map((yr) => (
                  <option key={yr} value={String(yr)}>
                    Tahun {yr}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      </div>

      {/* Spotlight Selected City Profit Card */}
      {selectedCityData && (
        <div className="bg-gradient-to-r from-emerald-950 via-teal-900 to-slate-900 rounded-3xl p-5 text-white shadow-lg mb-6 border border-emerald-600/30">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 border-b border-emerald-700/40 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="p-1 rounded-lg bg-emerald-500/20 text-emerald-300 font-bold text-[10px] uppercase tracking-wider border border-emerald-400/30">
                Laba Kategori Kota
              </span>
              <h3 className="text-lg font-black text-white tracking-tight">{selectedCityData.branch_city}</h3>
            </div>
            <span className="text-xs font-black px-3 py-1 rounded-full bg-emerald-400 text-slate-900 shadow-sm self-start sm:self-auto">
              Margin Laba: +{selectedCityData.margin_percent}%
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="bg-slate-900/60 p-3 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-slate-400">Item Terjual:</span>
              <p className="text-base font-black text-blue-300 font-mono mt-0.5">
                {Number(selectedCityData.total_items_sold || 0).toLocaleString('id-ID')} Item
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">{selectedCityData.total_orders} Pesanan Faktur</p>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-slate-400">Omzet Kotor:</span>
              <p className="text-base font-black text-white font-mono mt-0.5">
                Rp {Number(selectedCityData.revenue).toLocaleString('id-ID')}
              </p>
              <p className="text-[10px] text-emerald-300 mt-0.5">Total nilai penjualan</p>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-slate-400">Modal HPP Produk:</span>
              <p className="text-base font-black text-amber-300 font-mono mt-0.5">
                Rp {Number(selectedCityData.cogs).toLocaleString('id-ID')}
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Total beban modal</p>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-slate-400">Omzet / Laba Bersih:</span>
              <p className="text-base font-black text-emerald-400 font-mono mt-0.5">
                Rp {Number(selectedCityData.profit).toLocaleString('id-ID')}
              </p>
              <p className="text-[10px] text-emerald-300 font-bold mt-0.5">Margin: +{selectedCityData.margin_percent}%</p>
            </div>

            <div className="bg-slate-900/60 p-3 rounded-xl border border-emerald-500/20">
              <span className="text-[10px] text-slate-400">Total Outlet Aktif:</span>
              <p className="text-base font-black text-white font-mono mt-0.5">
                {selectedCityData.total_customers} Toko
              </p>
              <p className="text-[10px] text-slate-400 mt-0.5">Terdaftar di cabang ini</p>
            </div>
          </div>
        </div>
      )}

      {/* Chart.js Section: Bar comparison & Doughnut share */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Bar Chart: Omzet vs HPP vs Laba per Cabang */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col justify-between">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-emerald-600" />
                Grafik Perbandingan Finansial Antar Cabang
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan Omzet, Modal HPP, dan Laba Bersih tiap wilayah operasional.
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <Bar data={branchBarData} options={branchBarOptions} />
          </div>
        </div>

        {/* Doughnut Chart: Kontribusi Omzet */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col justify-between">
          <div className="pb-4 border-b border-slate-100 mb-4">
            <h3 className="text-sm sm:text-base font-bold text-slate-800 flex items-center gap-2">
              <PieChart className="h-4 w-4 text-blue-600" />
              Pangsa Kontribusi Omzet
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Distribusi kontribusi omzet penjualan per kota.
            </p>
          </div>

          <div className="h-60 w-full relative flex items-center justify-center">
            <Doughnut data={contributionDoughnutData} options={contributionDoughnutOptions} />
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden mb-6">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-800">
                Tabel Rincian Kinerja Finansial Tiap Cabang
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Perbandingan omzet, HPP, laba, dan kontribusi omzet terhadap total penjualan perusahaan.
              </p>
            </div>
          </div>

          {/* Search Box */}
          <div className="w-full sm:w-64 relative">
            <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama kota / cabang..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-500 focus:outline-none transition-all font-medium"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200/80">
              <tr>
                <th className="px-4 py-3.5">Nama Cabang / Wilayah Kota</th>
                <th className="px-4 py-3.5 text-center">Outlet / Toko</th>
                <th className="px-4 py-3.5 text-center">Faktur Pesanan</th>
                <th className="px-4 py-3.5 text-right">Omzet Penjualan</th>
                <th className="px-4 py-3.5 text-right">Modal HPP</th>
                <th className="px-4 py-3.5 text-right">Laba Wilayah</th>
                <th className="px-4 py-3.5 text-center">Margin Laba</th>
                <th className="px-4 py-3.5 text-center">Kontribusi</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                <th className="px-4 py-3.5 text-right">Aksi Kota</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filteredBranches.length > 0 ? (
                filteredBranches.map((b, idx) => {
                  const rev = Number(b.revenue || 0);
                  const contribution = totalRevenue > 0 ? ((rev / totalRevenue) * 100).toFixed(1) : 0;
                  const isTopContributor = Number(contribution) >= 40;

                  return (
                    <tr key={idx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold text-xs shrink-0 border border-emerald-100">
                            {idx + 1}
                          </div>
                          <div>
                            <strong className="text-slate-800 text-xs block font-bold">
                              {b.branch_city}
                            </strong>
                            <span className="text-[10px] text-slate-400">
                              {b.province_name ? `${b.province_name} • ` : ''}Distribusi Aktif ALSYFA
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                        {b.total_customers} Toko
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-slate-700">
                        {b.total_orders} Order
                      </td>
                      <td className="px-4 py-3.5 text-right font-bold text-slate-900 font-mono">
                        Rp {rev.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-500 font-mono">
                        Rp {Number(b.cogs || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3.5 text-right font-black text-emerald-600 font-mono">
                        Rp {Number(b.profit || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <span className="inline-flex items-center gap-1 font-bold text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {b.margin_percent}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-center font-bold font-mono text-slate-700">
                        {contribution}%
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        {isTopContributor ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                            <CheckCircle2 className="h-3 w-3" /> Utama
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            Aktif
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleOpenEditBranch(b)}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit Kota / Cabang"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteBranchTarget(b);
                            setDeleteBranchOpen(true);
                          }}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Hapus Kota / Cabang"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={10} className="px-4 py-10 text-center text-slate-400">
                    {search ? 'Tidak ada cabang kota yang cocok dengan kata kunci pencarian.' : 'Belum ada data transaksi cabang kota.'}
                  </td>
                </tr>
              )}
            </tbody>
            {/* Footer Summary Row */}
            {filteredBranches.length > 0 && (
              <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200 text-slate-800">
                <tr>
                  <td className="px-4 py-3">TOTAL SELURUH CABANG</td>
                  <td className="px-4 py-3 text-center">{totalOutlets} Toko</td>
                  <td className="px-4 py-3 text-center">{totalOrders} Order</td>
                  <td className="px-4 py-3 text-right font-mono text-slate-900">
                    Rp {totalRevenue.toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600">
                    Rp {totalCogs.toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-700 font-black">
                    Rp {totalProfit.toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-center text-emerald-700">+{avgMargin}%</td>
                  <td className="px-4 py-3 text-center">100%</td>
                  <td className="px-4 py-3 text-center">-</td>
                  <td className="px-4 py-3 text-right">-</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Product-Level Breakdown Table (Jumlah Masing-masing Item Produk, Omzet Kotor & Bersih) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden mb-6">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-800">
              Rincian Jumlah Penjualan Per Item Produk ({selectedCity === 'all' ? 'Semua Cabang' : selectedCity})
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Akumulasi qty item produk terjual, omzet kotor, modal HPP, dan omzet/laba bersih sesuai filter periode aktif.
            </p>
          </div>
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            {productBreakdown.length} Varian Produk Terjual
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-200/80">
              <tr>
                <th className="px-4 py-3">No</th>
                <th className="px-4 py-3">Nama Item Produk</th>
                <th className="px-4 py-3 text-center">Qty Terjual</th>
                <th className="px-4 py-3 text-right">Omzet Kotor</th>
                <th className="px-4 py-3 text-right">Modal HPP</th>
                <th className="px-4 py-3 text-right">Omzet / Laba Bersih</th>
                <th className="px-4 py-3 text-center">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {productBreakdown.length > 0 ? (
                productBreakdown.map((item, i) => {
                  const gRev = Number(item.gross_revenue || 0);
                  const netP = Number(item.net_profit || 0);
                  const pct = gRev > 0 ? ((netP / gRev) * 100).toFixed(1) : '0.0';
                  return (
                    <tr key={item.product_id || i} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-slate-400 font-bold">{i + 1}</td>
                      <td className="px-4 py-3">
                        <strong className="text-slate-900 block">{item.product_name}</strong>
                        <span className="text-[10px] text-slate-400 uppercase">{item.category || 'SNACK'}</span>
                      </td>
                      <td className="px-4 py-3 text-center font-black text-blue-700 font-mono">
                        {Number(item.total_qty || 0).toLocaleString('id-ID')} {item.unit || 'pack'}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900 font-mono">
                        Rp {gRev.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-500 font-mono">
                        Rp {Number(item.total_cogs || 0).toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-right font-black text-emerald-700 font-mono">
                        Rp {netP.toLocaleString('id-ID')}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {pct}%
                        </span>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-slate-400">
                    Belum ada transaksi item produk terjual pada cabang &amp; periode yang dipilih.
                  </td>
                </tr>
              )}
            </tbody>
            {productBreakdown.length > 0 && (
              <tfoot className="bg-slate-50 font-bold border-t-2 border-slate-200 text-slate-800">
                <tr>
                  <td colSpan={2} className="px-4 py-3">TOTAL ITEM PRODUK TERJUAL</td>
                  <td className="px-4 py-3 text-center text-blue-700 font-mono">
                    {productBreakdown.reduce((s, it) => s + Number(it.total_qty || 0), 0).toLocaleString('id-ID')} Item
                  </td>
                  <td className="px-4 py-3 text-right font-mono">
                    Rp {productBreakdown.reduce((s, it) => s + Number(it.gross_revenue || 0), 0).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-slate-600">
                    Rp {productBreakdown.reduce((s, it) => s + Number(it.total_cogs || 0), 0).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-emerald-700 font-black">
                    Rp {productBreakdown.reduce((s, it) => s + Number(it.net_profit || 0), 0).toLocaleString('id-ID')}
                  </td>
                  <td className="px-4 py-3 text-center">-</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Modal Tambah & Kelola Kota / Cabang (All Jawa Timur & Manual) */}
      <AddBranchCityModal
        isOpen={addCityOpen}
        onClose={() => setAddCityOpen(false)}
        existingCities={availableCities}
        onSuccess={fetchBranchAnalytics}
      />

      {/* Modal Edit Kota / Cabang */}
      <Modal
        isOpen={editBranchModalOpen}
        onClose={() => setEditBranchModalOpen(false)}
        title={`Edit Kota / Cabang - ${editingBranch?.branch_city || ''}`}
      >
        <form onSubmit={handleSaveEditBranch} className="space-y-4 text-xs">
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Nama Kota / Kabupaten *
            </label>
            <input
              type="text"
              required
              value={editBranchForm.city_name}
              onChange={(e) => setEditBranchForm({ ...editBranchForm, city_name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 font-bold"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Provinsi
            </label>
            <input
              type="text"
              value={editBranchForm.province_name}
              onChange={(e) => setEditBranchForm({ ...editBranchForm, province_name: e.target.value })}
              placeholder="Contoh: Jawa Timur"
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
            />
          </div>
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Catatan Wilayah (Opsional)
            </label>
            <textarea
              rows={2}
              value={editBranchForm.notes}
              onChange={(e) => setEditBranchForm({ ...editBranchForm, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
            />
          </div>
          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditBranchModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingBranch}
              className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold shadow disabled:opacity-50"
            >
              {savingBranch ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Hapus Kota / Cabang */}
      <ConfirmDialog
        isOpen={deleteBranchOpen}
        onClose={() => {
          setDeleteBranchOpen(false);
          setDeleteBranchTarget(null);
        }}
        onConfirm={handleConfirmDeleteBranch}
        title="Hapus Kota / Cabang"
        message={`Apakah Anda yakin ingin menghapus kota "${deleteBranchTarget?.branch_city || ''}" dari daftar cabang & target bulanan?`}
      />
    </AdminLayout>
  );
}
