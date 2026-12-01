import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Plus,
  PhoneCall,
  MapPin,
  Navigation,
  History,
  Clock,
  CheckCircle,
  Printer,
  Edit2,
  Trash2,
  Tag,
  FileText,
  Power,
  Banknote,
  Calendar,
  RefreshCw,
  CheckCircle2,
  Camera,
  ImagePlus
} from 'lucide-react';
import toast from 'react-hot-toast';
import MobileLayout from '../../components/layout/MobileLayout';
import SearchInput from '../../components/common/SearchInput';
import Pagination from '../../components/common/Pagination';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import ReceiptModal from '../../components/common/ReceiptModal';
import AppSelect from '../../components/common/AppSelect';
import MapPicker from '../../components/common/MapPicker';
import { request } from '../../utils/request';
import { API_ENDPOINTS, getStorageUrl } from '../../utils/endpoints';
import { useGeolocation } from '../../hooks/useGeolocation';
import { EAST_JAVA_CITIES } from '../../utils/eastJavaCities';
import { formatDateID, formatMonthYearID, getTodayISO, getCurrentMonthISO } from '../../utils/dateFormat';

const STORE_LABEL_PRESETS = ['Toko Baru', 'Outlet Baru', 'Potensial', 'Langganan', 'Prioritas'];

export default function CustomerList() {
  const user = JSON.parse(localStorage.getItem('alsyifa_user') || '{}');
  const [customers, setCustomers] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [shopType, setShopType] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | '1' | '0'
  const [labelFilter, setLabelFilter] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Purchase History Modal State
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [updatingRetailId, setUpdatingRetailId] = useState(null);
  const [receiptOrder, setReceiptOrder] = useState(null);

  // Add / Edit Customer Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    name: '',
    owner_name: '',
    shop_type: 'ritel',
    store_label: 'Toko Baru',
    is_active: 1,
    phone: '',
    address: '',
    province_code: '35',
    province_name: 'Jawa Timur',
    regency_code: '35.78',
    regency_name: 'Kota Surabaya',
    district_code: '',
    district_name: '',
    village_code: '',
    village_name: '',
    latitude: '',
    longitude: '',
    credit_limit: 5000000,
    image: '',
    notes: ''
  });

  // Delete Confirm State
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Settle Piutang (Pelunasan Saldo Toko) State
  const [settleTarget, setSettleTarget] = useState(null);
  const [settleOpen, setSettleOpen] = useState(false);
  const [settleMethod, setSettleMethod] = useState('tunai');
  const [settling, setSettling] = useState(false);

  // Transacted Stores (Follow Up Tanggal / Bulan / Tahun) State
  const [viewTab, setViewTab] = useState('all'); // 'all' | 'transacted'
  const [transFilterMode, setTransFilterMode] = useState('followup'); // 'followup' | 'day' | 'month' | 'year'
  const [transDate, setTransDate] = useState(getTodayISO());
  const [transMonth, setTransMonth] = useState(getCurrentMonthISO());
  const [transYear, setTransYear] = useState(String(new Date().getFullYear()));
  const [transactedList, setTransactedList] = useState([]);
  const [transGroups, setTransGroups] = useState([]);
  const [transLoading, setTransLoading] = useState(false);

  // Wilayah API & Branches options
  const [provinces, setProvinces] = useState([]);
  const [regencies, setRegencies] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [villages, setVillages] = useState([]);
  const [branches, setBranches] = useState([]);

  const geo = useGeolocation();

  useEffect(() => {
    fetchCustomers();
  }, [page, limit, search, shopType, statusFilter, labelFilter]);

  useEffect(() => {
    if (viewTab === 'transacted') {
      fetchTransactedCustomers();
    }
  }, [viewTab, transFilterMode, transDate, transMonth, transYear, search]);

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchTransactedCustomers = async () => {
    setTransLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.CUSTOMERS.TRANSACTED, {
        filter_mode: transFilterMode,
        date: transDate,
        month: transMonth,
        year: transYear,
        search,
        limit: 100,
      });
      setTransactedList(res.data || []);
      setTransGroups(res.groups_summary || []);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat daftar toko transaksi');
    } finally {
      setTransLoading(false);
    }
  };

  const fetchBranches = async () => {
    try {
      const res = await request.get(API_ENDPOINTS.BRANCHES.LIST);
      setBranches(res.data || []);
    } catch {
      // ignore
    }
  };

  const fetchCustomers = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.CUSTOMERS.LIST, {
        page,
        limit,
        search,
        sales_id: user.id || undefined,
        shop_type: shopType || undefined,
        is_active: statusFilter !== 'all' ? statusFilter : undefined,
        store_label: labelFilter || undefined,
      });
      setCustomers(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat pelanggan');
    } finally {
      setLoading(false);
    }
  };

  const loadProvinces = async () => {
    try {
      const res = await request.get(API_ENDPOINTS.WILAYAH.PROVINCES);
      setProvinces(res.data || []);
    } catch (e) {
      console.warn(e);
    }
  };

  const loadRegencies = async (provCode) => {
    if (!provCode) return;
    try {
      const res = await request.get(API_ENDPOINTS.WILAYAH.REGENCIES(provCode));
      let list = res.data || [];
      if (provCode === '35' && list.length === 0) {
        list = EAST_JAVA_CITIES.map((c) => ({ code: c.code, name: c.name }));
      }
      setRegencies(list);
    } catch (e) {
      if (provCode === '35') {
        setRegencies(EAST_JAVA_CITIES.map((c) => ({ code: c.code, name: c.name })));
      }
    }
  };

  const loadDistricts = async (regCode) => {
    if (!regCode) {
      setDistricts([]);
      return;
    }
    try {
      const res = await request.get(API_ENDPOINTS.WILAYAH.DISTRICTS(regCode));
      setDistricts(res.data || []);
    } catch (e) {
      setDistricts([]);
    }
  };

  const loadVillages = async (distCode) => {
    if (!distCode) {
      setVillages([]);
      return;
    }
    try {
      const res = await request.get(API_ENDPOINTS.WILAYAH.VILLAGES(distCode));
      setVillages(res.data || []);
    } catch (e) {
      setVillages([]);
    }
  };

  // Combine regencies with registered Owner branches so all added cities are selectable
  const regencyOptions = useMemo(() => {
    const map = new Map();
    regencies.forEach((r) => map.set(r.name.toLowerCase(), { value: r.code, label: r.name, code: r.code, name: r.name }));
    branches.forEach((b) => {
      if (!form.province_name || !b.province_name || b.province_name.toLowerCase() === form.province_name.toLowerCase()) {
        if (!map.has(b.city_name.toLowerCase())) {
          map.set(b.city_name.toLowerCase(), {
            value: b.regency_code || b.city_name,
            label: `${b.city_name} (Cabang)`,
            code: b.regency_code || '',
            name: b.city_name,
          });
        }
      }
    });
    return Array.from(map.values());
  }, [regencies, branches, form.province_name]);

  const handleOpenCreate = () => {
    setEditId(null);
    const defaultBranch = branches.find((b) => b.province_name === 'Jawa Timur') || branches[0];
    const initProvCode = defaultBranch?.province_name === 'Jawa Barat' ? '32' : '35';
    const initProvName = defaultBranch?.province_name || 'Jawa Timur';
    const initRegCode = defaultBranch?.regency_code || '35.78';
    const initRegName = defaultBranch?.city_name || 'Kota Surabaya';

    setForm({
      name: '',
      owner_name: '',
      shop_type: 'ritel',
      store_label: 'Toko Baru',
      is_active: 1,
      phone: '',
      address: '',
      province_code: initProvCode,
      province_name: initProvName,
      regency_code: initRegCode,
      regency_name: initRegName,
      district_code: '',
      district_name: '',
      village_code: '',
      village_name: '',
      latitude: geo.latitude ? geo.latitude.toFixed(6) : '',
      longitude: geo.longitude ? geo.longitude.toFixed(6) : '',
      credit_limit: 5000000,
      image: '',
      notes: ''
    });

    loadProvinces();
    loadRegencies(initProvCode);
    loadDistricts(initRegCode);
    setVillages([]);
    setModalOpen(true);
  };

  const handleOpenEdit = (c) => {
    setEditId(c.id);
    const provCode = c.province_code || (c.province_name === 'Jawa Barat' ? '32' : '35');
    const regCode = c.regency_code || '';

    setForm({
      name: c.name || '',
      owner_name: c.owner_name || '',
      shop_type: c.shop_type || 'ritel',
      store_label: c.store_label || '',
      is_active: c.is_active !== undefined ? Number(c.is_active) : 1,
      phone: c.phone || '',
      address: c.address || '',
      province_code: provCode,
      province_name: c.province_name || 'Jawa Timur',
      regency_code: regCode,
      regency_name: c.regency_name || '',
      district_code: c.district_code || '',
      district_name: c.district_name || '',
      village_code: c.village_code || '',
      village_name: c.village_name || '',
      latitude: c.latitude || '',
      longitude: c.longitude || '',
      credit_limit: c.credit_limit || 5000000,
      image: c.image || '',
      notes: c.notes || ''
    });

    loadProvinces();
    loadRegencies(provCode);
    if (regCode) loadDistricts(regCode);
    if (c.district_code) loadVillages(c.district_code);
    setModalOpen(true);
  };

  const handleProvinceChange = (provCode) => {
    const selected = provinces.find((p) => p.code === provCode);
    setForm((prev) => ({
      ...prev,
      province_code: provCode,
      province_name: selected?.name || '',
      regency_code: '',
      regency_name: '',
      district_code: '',
      district_name: '',
      village_code: '',
      village_name: '',
    }));
    setDistricts([]);
    setVillages([]);
    loadRegencies(provCode);
  };

  const handleRegencyChange = (val) => {
    const selected = regencyOptions.find((r) => r.value === val);
    const regCode = selected?.code || val;
    const regName = selected?.name || selected?.label || val;
    setForm((prev) => ({
      ...prev,
      regency_code: regCode,
      regency_name: regName,
      district_code: '',
      district_name: '',
      village_code: '',
      village_name: '',
    }));
    setVillages([]);
    if (regCode && /^\d{2}\.\d{2}$/.test(regCode)) {
      loadDistricts(regCode);
    } else {
      setDistricts([]);
    }
  };

  const handleDistrictChange = (distCode) => {
    const selected = districts.find((d) => d.code === distCode);
    setForm((prev) => ({
      ...prev,
      district_code: distCode,
      district_name: selected?.name || '',
      village_code: '',
      village_name: '',
    }));
    loadVillages(distCode);
  };

  const handleVillageChange = (vilCode) => {
    const selected = villages.find((v) => v.code === vilCode);
    setForm((prev) => ({
      ...prev,
      village_code: vilCode,
      village_name: selected?.name || '',
    }));
  };

  const handleOpenHistory = async (customer) => {
    setSelectedCustomer(customer);
    setHistoryModalOpen(true);
    setHistoryLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.CUSTOMERS.PURCHASE_HISTORY(customer.id));
      const ordersArr = Array.isArray(res.data) ? res.data : (res.data?.orders || []);
      setPurchaseHistory(ordersArr);
    } catch (err) {
      toast.error(err.message || 'Gagal memuat riwayat belanja');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleUpdatePaymentStatus = async (orderId, newStatus = 'lunas') => {
    setUpdatingRetailId(orderId);
    try {
      await request.put(API_ENDPOINTS.ORDERS.PAYMENT_STATUS(orderId), {
        payment_status: newStatus,
        notes: `Update status pembayaran menjadi ${newStatus} langsung oleh sales`
      });
      toast.success(`Status pembayaran toko berhasil diperbarui menjadi ${newStatus.toUpperCase()}!`);
      if (selectedCustomer) {
        const [histRes, detailRes] = await Promise.all([
          request.get(API_ENDPOINTS.CUSTOMERS.PURCHASE_HISTORY(selectedCustomer.id)),
          request.get(API_ENDPOINTS.CUSTOMERS.DETAIL(selectedCustomer.id)).catch(() => null),
        ]);
        const ordersArr = Array.isArray(histRes.data) ? histRes.data : (histRes.data?.orders || []);
        setPurchaseHistory(ordersArr);
        if (detailRes?.data) {
          setSelectedCustomer(detailRes.data);
        }
        fetchCustomers();
        if (viewTab === 'transacted') fetchTransactedCustomers();
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui status pembayaran');
    } finally {
      setUpdatingRetailId(null);
    }
  };

  const handleOpenSettle = (customerObj) => {
    setSettleTarget({
      id: customerObj.id || customerObj.customer_id,
      name: customerObj.name || customerObj.customer_name,
      current_balance: Number(customerObj.current_balance || customerObj.unpaid_amount || 0),
    });
    setSettleMethod('tunai');
    setSettleOpen(true);
  };

  const handleConfirmSettle = async () => {
    if (!settleTarget) return;
    setSettling(true);
    try {
      await request.put(API_ENDPOINTS.CUSTOMERS.SETTLE_BALANCE(settleTarget.id), {
        payment_method: settleMethod,
        notes: `Pelunasan piutang toko (${settleMethod}) oleh sales`,
      });
      toast.success(`Piutang toko "${settleTarget.name}" berhasil diubah menjadi LUNAS!`);
      setSettleOpen(false);
      setSettleTarget(null);
      fetchCustomers();
      if (viewTab === 'transacted') fetchTransactedCustomers();
    } catch (err) {
      toast.error(err.message || 'Gagal melunasi piutang toko');
    } finally {
      setSettling(false);
    }
  };

  const handleSubmitCustomer = async (e) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.address) {
      toast.error('Nama toko, no telepon, dan alamat wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      if (editId) {
        await request.put(API_ENDPOINTS.CUSTOMERS.UPDATE(editId), form);
        toast.success('Data toko berhasil diperbarui!');
      } else {
        await request.post(API_ENDPOINTS.CUSTOMERS.CREATE, form);
        toast.success('Toko baru berhasil ditambahkan!');
      }
      setModalOpen(false);
      fetchCustomers();
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan data toko');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (customer) => {
    const nextStatus = Number(customer.is_active) === 1 ? 0 : 1;
    try {
      await request.put(API_ENDPOINTS.CUSTOMERS.UPDATE_STATUS(customer.id), {
        is_active: nextStatus,
      });
      toast.success(`Toko ${customer.name} kini ${nextStatus === 1 ? 'AKTIF' : 'TIDAK AKTIF'}`);
      fetchCustomers();
    } catch (err) {
      toast.error(err.message || 'Gagal mengubah status toko');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await request.del(API_ENDPOINTS.CUSTOMERS.DELETE(deleteTarget.id));
      toast.success(`Toko "${deleteTarget.name}" berhasil dihapus`);
      setDeleteOpen(false);
      setDeleteTarget(null);
      fetchCustomers();
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus toko');
    }
  };

  // Kelompokkan transaksi toko berdasarkan tanggal untuk Follow Up 1 minggu
  const groupedTransacted = useMemo(() => {
    const map = {};
    transactedList.forEach((row) => {
      const d = row.trans_date || getTodayISO();
      if (!map[d]) map[d] = [];
      map[d].push(row);
    });
    return Object.entries(map).sort((a, b) => b[0].localeCompare(a[0]));
  }, [transactedList]);

  return (
    <MobileLayout title="Database Toko / Outlet" showBack={true}>
      {/* Segmented View Tabs: Semua Database vs Toko Transaksi (Tanggal/Bulan/Tahun) */}
      <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl mb-3">
        <button
          type="button"
          onClick={() => setViewTab('all')}
          className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
            viewTab === 'all'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          <Store className="h-3.5 w-3.5" /> Semua Database
        </button>
        <button
          type="button"
          onClick={() => setViewTab('transacted')}
          className={`py-2 px-3 rounded-xl text-xs font-extrabold transition-all flex items-center justify-center gap-1.5 ${
            viewTab === 'transacted'
              ? 'bg-white text-emerald-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-800'
          }`}
        >
          <Calendar className="h-3.5 w-3.5" /> Transaksi & Follow Up
        </button>
      </div>

      {/* Search & Actions Bar */}
      <div className="space-y-2 mb-4">
        <div className="flex gap-2">
          <div className="flex-1">
            <SearchInput
              value={search}
              onChange={(val) => {
                setSearch(val);
                setPage(1);
              }}
              placeholder="Cari nama toko, label, keterangan..."
            />
          </div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-xl text-xs font-bold shadow-sm shadow-emerald-200 transition-all shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Toko</span>
          </button>
        </div>

        {viewTab === 'all' ? (
          <>
            {/* Filter Pills: Tipe Toko */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
              {[
                { key: '', label: 'Semua Tipe' },
                { key: 'ritel', label: 'Ritel' },
                { key: 'grosir', label: 'Grosir' },
                { key: 'apotek_klinik', label: 'Apotek / Klinik' },
                { key: 'agen', label: 'Agen' },
              ].map((type) => (
                <button
                  key={type.key}
                  onClick={() => {
                    setShopType(type.key);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors ${
                    shopType === type.key
                      ? 'bg-slate-800 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {type.label}
                </button>
              ))}
            </div>

            {/* Filter Pills: Status Aktif & Label Toko Baru */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
              {[
                { key: 'all', label: 'Semua Status' },
                { key: '1', label: '● Aktif' },
                { key: '0', label: '○ Tidak Aktif' },
              ].map((st) => (
                <button
                  key={st.key}
                  onClick={() => {
                    setStatusFilter(st.key);
                    setPage(1);
                  }}
                  className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap transition-colors ${
                    statusFilter === st.key
                      ? 'bg-emerald-700 text-white'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {st.label}
                </button>
              ))}

              <button
                onClick={() => {
                  setLabelFilter(labelFilter === 'Toko Baru' ? '' : 'Toko Baru');
                  setPage(1);
                }}
                className={`px-2.5 py-1 rounded-lg font-bold whitespace-nowrap transition-colors flex items-center gap-1 ${
                  labelFilter === 'Toko Baru'
                    ? 'bg-indigo-600 text-white'
                    : 'bg-indigo-50 text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                }`}
              >
                <Tag className="h-3 w-3" /> Label: Toko Baru
              </button>
            </div>
          </>
        ) : (
          /* Kategori Tanggal, Bulan, Tahun & Follow Up 1 Minggu */
          <div className="bg-white rounded-2xl p-3 border border-slate-100 shadow-sm space-y-2.5">
            <div className="flex gap-1.5 overflow-x-auto pb-0.5 text-[11px]">
              {[
                { key: 'followup', label: 'Follow Up 7 Hari' },
                { key: 'day', label: 'Per Tanggal' },
                { key: 'month', label: 'Per Bulan' },
                { key: 'year', label: 'Per Tahun' },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setTransFilterMode(m.key)}
                  className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition-colors ${
                    transFilterMode === m.key
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {transFilterMode === 'day' && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Pilih Tanggal:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={transDate}
                    onChange={(e) => setTransDate(e.target.value)}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50"
                  />
                  <span className="text-[11px] font-mono text-emerald-700 font-bold">
                    {formatDateID(transDate)}
                  </span>
                </div>
              </div>
            )}

            {transFilterMode === 'month' && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Pilih Bulan:</span>
                <div className="flex items-center gap-2">
                  <input
                    type="month"
                    value={transMonth}
                    onChange={(e) => setTransMonth(e.target.value)}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-slate-50"
                  />
                  <span className="text-[11px] font-mono text-emerald-700 font-bold">
                    {formatMonthYearID(transMonth)}
                  </span>
                </div>
              </div>
            )}

            {transFilterMode === 'year' && (
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-500 font-semibold">Pilih Tahun:</span>
                <select
                  value={transYear}
                  onChange={(e) => setTransYear(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-800 bg-slate-50"
                >
                  {[2024, 2025, 2026, 2027].map((yr) => (
                    <option key={yr} value={String(yr)}>{yr}</option>
                  ))}
                </select>
              </div>
            )}

            {transGroups.length > 0 && (
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Kelompok Tanggal Order (Tap untuk filter)
                </p>
                <div className="flex gap-1.5 overflow-x-auto pb-1">
                  {transGroups.slice(0, 10).map((g) => {
                    const isSelected = transFilterMode === 'day' && transDate === g.trans_date;
                    return (
                      <button
                        key={g.trans_date}
                        type="button"
                        onClick={() => {
                          setTransFilterMode('day');
                          setTransDate(g.trans_date);
                        }}
                        className={`px-2.5 py-1 rounded-xl border text-[10px] font-bold whitespace-nowrap transition-colors ${
                          isSelected
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {formatDateID(g.trans_date)} • {g.store_count} Toko
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {viewTab === 'transacted' ? (
        /* View: Toko yang Sudah Transaksi Dikelompokkan Tanggal (Follow Up) */
        transLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/2 mb-2" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
              </div>
            ))}
          </div>
        ) : groupedTransacted.length > 0 ? (
          <div className="space-y-4 mb-4">
            {groupedTransacted.map(([dateKey, items]) => (
              <div key={dateKey} className="space-y-2">
                <div className="flex items-center justify-between px-3 py-2 bg-emerald-900 text-white rounded-xl text-xs shadow-sm">
                  <div className="flex items-center gap-1.5 font-bold font-mono">
                    <Calendar className="h-3.5 w-3.5 text-emerald-300" />
                    <span>{formatDateID(dateKey)}</span>
                  </div>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/30 text-emerald-100">
                    {items.length} Toko Order • Rp {items.reduce((s, it) => s + Number(it.total_amount || 0), 0).toLocaleString('id-ID')}
                  </span>
                </div>

                {items.map((item) => {
                  const hasDebt = Number(item.current_balance || 0) > 0 || Number(item.unpaid_amount || 0) > 0;
                  const debtAmt = Math.max(Number(item.current_balance || 0), Number(item.unpaid_amount || 0));
                  return (
                    <div
                      key={`${dateKey}-${item.customer_id}`}
                      className="bg-white rounded-2xl p-3.5 shadow-sm border border-slate-100 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-mono text-slate-400">{item.customer_code}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 uppercase">
                              {item.order_count} Faktur
                            </span>
                            {item.store_label && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700">
                                {item.store_label}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-extrabold text-slate-800 mt-0.5">{item.customer_name}</h4>
                          <p className="text-[11px] text-slate-500">{item.regency_name} • Kec. {item.district_name || '-'}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-xs font-black text-emerald-700 font-mono">
                            Rp {Number(item.total_amount || 0).toLocaleString('id-ID')}
                          </span>
                          <p className="text-[10px] text-slate-400 truncate max-w-[130px]">{item.invoice_numbers}</p>
                        </div>
                      </div>

                      {hasDebt && (
                        <div className="bg-amber-50 border border-amber-200/70 rounded-xl px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-amber-800">
                            Piutang: Rp {debtAmt.toLocaleString('id-ID')}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleOpenSettle(item)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] flex items-center gap-1 shadow-sm"
                          >
                            <CheckCircle2 className="h-3 w-3" /> Tandai Lunas
                          </button>
                        </div>
                      )}

                      <div className="flex items-center gap-2 pt-1">
                        {item.phone && (
                          <a
                            href={`https://wa.me/62${item.phone.replace(/^0/, '')}?text=${encodeURIComponent(`Halo ${item.customer_name}, follow up order tanggal ${formatDateID(dateKey)} dari ALSYFA Snack Coklat.`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 text-[11px] font-bold"
                          >
                            <PhoneCall className="h-3 w-3" /> Follow Up WA
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenHistory({ ...item, id: item.customer_id, name: item.customer_name })}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 text-[11px] font-bold"
                        >
                          <History className="h-3 w-3" /> Riwayat
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 text-xs text-slate-400">
            <Calendar className="h-8 w-8 text-slate-300 mx-auto mb-2" />
            <p>Belum ada toko yang melakukan transaksi pada periode ini.</p>
          </div>
        )
      ) : (
      /* Customer List Cards */
      <>
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 animate-pulse">
              <div className="h-4 bg-slate-200 rounded w-1/2 mb-2" />
              <div className="h-3 bg-slate-100 rounded w-3/4 mb-3" />
              <div className="h-8 bg-slate-100 rounded w-full" />
            </div>
          ))}
        </div>
      ) : customers.length > 0 ? (
        <div className="space-y-3 mb-4">
          {customers.map((c) => {
            const isActive = Number(c.is_active) === 1;
            return (
              <div
                key={c.id}
                className={`bg-white rounded-2xl p-4 shadow-sm border transition-all ${
                  isActive
                    ? 'border-slate-100 hover:border-emerald-200'
                    : 'border-rose-200/80 bg-slate-50/70 opacity-90'
                }`}
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-start gap-3">
                    <div className="h-11 w-11 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                      {c.image ? (
                        <img
                          src={getStorageUrl(c.image)}
                          alt={c.name}
                          className="h-full w-full object-cover"
                          onError={(e) => {
                            e.currentTarget.style.display = 'none';
                          }}
                        />
                      ) : (
                        <Store className="h-5 w-5 text-slate-400" />
                      )}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                          {c.shop_type?.replace('_', ' ')}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                            isActive
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {isActive ? 'Aktif' : 'Tidak Aktif'}
                        </span>
                        {c.store_label && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                            <Tag className="h-2.5 w-2.5" /> {c.store_label}
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 font-mono">{c.code}</span>
                      </div>
                      <h4 className="text-sm font-extrabold text-slate-800 mt-1">{c.name}</h4>
                      <p className="text-[11px] text-slate-500 font-medium">Pemilik: {c.owner_name || '-'}</p>
                    </div>
                  </div>
                </div>

                {/* Hierarchy: KOTA – KECAMATAN – DESA */}
                <div className="text-[11px] font-semibold text-slate-700 bg-slate-50 px-2.5 py-1.5 rounded-lg mb-2 border border-slate-100 flex flex-wrap items-center gap-1.5">
                  <span className="text-emerald-700 font-bold">{c.regency_name || 'Kota/Kabupaten'}</span>
                  <span className="text-slate-300">•</span>
                  <span>Kec. {c.district_name || '-'}</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-500">Desa/Kel. {c.village_name || '-'}</span>
                </div>

                <p className="text-xs text-slate-600 flex items-start gap-1.5 mb-2">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{c.address}</span>
                </p>

                {c.notes && (
                  <div className="text-[11px] text-slate-700 bg-slate-50/90 border border-slate-200/80 px-2.5 py-1.5 rounded-lg mb-2.5 flex items-start gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                    <span>
                      <strong className="text-slate-600">Ket:</strong> {c.notes}
                    </span>
                  </div>
                )}

                {/* Piutang / Balance Alert + Direct Lunasi Action */}
                {Number(c.current_balance) > 0 && (
                  <div className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/80 px-2.5 py-2 rounded-xl mb-3 flex items-center justify-between gap-2">
                    <div>
                      <span className="block text-[10px] text-amber-600 uppercase font-bold">Piutang Belum Lunas</span>
                      <span className="font-extrabold text-xs font-mono">
                        Rp {Number(c.current_balance).toLocaleString('id-ID')}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleOpenSettle(c)}
                      className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-sm transition-colors shrink-0"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Tandai Lunas
                    </button>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <div className="flex items-center gap-2">
                    <a
                      href={
                        c.latitude && c.longitude
                          ? `https://www.google.com/maps/search/?api=1&query=${c.latitude},${c.longitude}`
                          : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${c.name} ${c.address || ''} ${c.district_name || ''}`)}`
                      }
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 text-xs font-bold transition-colors border border-blue-100"
                    >
                      <Navigation className="h-3.5 w-3.5" /> Buka Maps
                    </a>

                    <button
                      type="button"
                      onClick={() => handleOpenHistory(c)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-amber-50 text-amber-800 hover:bg-amber-100 text-xs font-bold transition-colors border border-amber-100"
                    >
                      <History className="h-3.5 w-3.5" /> Riwayat Belanja
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    {c.phone && (
                      <a
                        href={`https://wa.me/62${c.phone.replace(/^0/, '')}?text=${encodeURIComponent(`Halo ${c.name}, saya dari sales ALSYFA Snack Coklat ingin mengkonfirmasi kebutuhan stok produk Anda.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-green-50 text-green-700 hover:bg-green-100 text-xs font-bold transition-colors"
                      >
                        <PhoneCall className="h-3.5 w-3.5" /> WhatsApp
                      </a>
                    )}
                    <Link
                      to={`/sales/visit/${c.id}`}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-sm shadow-emerald-200"
                    >
                      <MapPin className="h-3.5 w-3.5" /> Kunjungi Toko
                    </Link>
                  </div>

                  {/* Row 3: Edit, Toggle Aktif/Tidak Aktif, Hapus Toko */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(c)}
                      className="flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors"
                    >
                      <Edit2 className="h-3 w-3" /> Edit Toko
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleStatus(c)}
                      className={`flex-1 flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl text-[11px] font-bold transition-colors border ${
                        isActive
                          ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                      }`}
                    >
                      <Power className="h-3 w-3" />
                      <span>{isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setDeleteTarget(c);
                        setDeleteOpen(true);
                      }}
                      className="flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition-colors"
                      title="Hapus Toko"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-8 text-center border border-slate-100 shadow-sm">
          <Store className="h-10 w-10 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-700">Toko tidak ditemukan</h4>
          <p className="text-xs text-slate-400 mt-1 mb-4">Coba ubah kata kunci pencarian atau tambah toko baru.</p>
          <button
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-1.5 bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow"
          >
            <Plus className="h-4 w-4" /> Tambah Toko Sekarang
          </button>
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <Pagination
          pagination={pagination}
          onPageChange={(p) => setPage(p)}
          onLimitChange={(l) => {
            setLimit(l);
            setPage(1);
          }}
        />
      )}
      </>
      )}

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Edit Data Toko / Outlet' : 'Tambah Toko Pelanggan Baru'}
      >
        <form onSubmit={handleSubmitCustomer} className="space-y-3.5 text-xs max-h-[75vh] overflow-y-auto pr-1">
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Nama Toko / Outlet *</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Contoh: Toko Barokah Snack Jaya"
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Nama Pemilik</label>
              <input
                type="text"
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                placeholder="Contoh: H. Sulaiman"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 focus:border-emerald-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Tipe Toko</label>
              <AppSelect
                value={form.shop_type}
                onChange={(val) => setForm({ ...form, shop_type: val })}
                options={[
                  { value: 'ritel', label: 'Ritel' },
                  { value: 'grosir', label: 'Grosir' },
                  { value: 'apotek_klinik', label: 'Apotek / Klinik' },
                  { value: 'agen', label: 'Agen' },
                ]}
              />
            </div>
          </div>

          {/* Label Toko / Outlet Baru */}
          <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-200/80 space-y-2">
            <label className="block font-bold text-indigo-900 uppercase tracking-wider text-[11px]">
              Label Toko / Outlet (Opsional)
            </label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setForm({ ...form, store_label: '' })}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                  !form.store_label
                    ? 'bg-slate-800 text-white'
                    : 'bg-white text-slate-600 border border-slate-200'
                }`}
              >
                Tanpa Label
              </button>
              {STORE_LABEL_PRESETS.map((lbl) => (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setForm({ ...form, store_label: lbl })}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                    form.store_label === lbl
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white text-indigo-700 border border-indigo-200 hover:bg-indigo-100'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={form.store_label}
              onChange={(e) => setForm({ ...form, store_label: e.target.value })}
              placeholder="Atau ketik label kustom (mis: Toko Baru)..."
              className="w-full rounded-xl border border-indigo-200 bg-white p-2 text-xs text-slate-800 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {/* Status Aktif / Tidak Aktif */}
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-200">
            <div>
              <span className="font-bold text-slate-700 uppercase tracking-wider text-[11px] block">
                Status Toko
              </span>
              <span className="text-[10px] text-slate-500">Tentukan apakah toko aktif dikunjungi/order</span>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setForm({ ...form, is_active: 1 })}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  Number(form.is_active) === 1
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                Aktif
              </button>
              <button
                type="button"
                onClick={() => setForm({ ...form, is_active: 0 })}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all ${
                  Number(form.is_active) === 0
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-white text-slate-500 border border-slate-200'
                }`}
              >
                Tidak Aktif
              </button>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">No. WhatsApp / HP *</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="081234567890"
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Wilayah.id Cascading Dropdowns */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <span className="font-bold text-slate-700 block uppercase tracking-wider text-[11px]">
              Data Wilayah (Kota/Kabupaten – Kec – Desa)
            </span>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Provinsi</label>
                <AppSelect
                  value={form.province_code}
                  onChange={(val) => handleProvinceChange(val)}
                  placeholder="Pilih Provinsi..."
                  options={provinces.map((p) => ({ value: p.code, label: p.name }))}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Kota / Kabupaten</label>
                <AppSelect
                  value={form.regency_code || form.regency_name}
                  onChange={(val) => handleRegencyChange(val)}
                  placeholder="Pilih Kota/Kab..."
                  options={regencyOptions}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Kecamatan</label>
                <AppSelect
                  value={form.district_code}
                  onChange={(val) => handleDistrictChange(val)}
                  placeholder="Pilih Kecamatan..."
                  isDisabled={!form.regency_code}
                  options={districts.map((d) => ({ value: d.code, label: d.name }))}
                />
              </div>
              <div>
                <label className="block text-[10px] text-slate-500 font-semibold mb-0.5">Desa / Kelurahan</label>
                <AppSelect
                  value={form.village_code}
                  onChange={(val) => handleVillageChange(val)}
                  placeholder="Pilih Desa..."
                  isDisabled={!form.district_code}
                  options={villages.map((v) => ({ value: v.code, label: v.name }))}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Alamat Lengkap *</label>
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Jl. Raya Utama No. XX..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          {/* Foto Fisik Toko */}
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Foto Fisik Toko / Outlet
            </label>
            <div className="flex items-center gap-3 p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70">
              <div className="h-14 w-14 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {form.image ? (
                  <img
                    src={form.image.startsWith('data:') ? form.image : getStorageUrl(form.image)}
                    alt="Foto Toko"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Camera className="h-5 w-5 text-slate-400" />
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setForm((prev) => ({ ...prev, image: reader.result }));
                    };
                    reader.readAsDataURL(file);
                  }}
                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                />
                <p className="text-[10px] text-slate-400 mt-1">Ambil foto langsung dari kamera HP atau galeri</p>
              </div>
            </div>
          </div>

          {/* Keterangan Toko */}
          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Keterangan Toko
            </label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Catatan jam buka toko, patokan lokasi, minat produk, dll..."
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
            <label className="block font-bold text-slate-700 uppercase tracking-wider">
              Titik Lokasi Peta Toko (GPS &amp; Geser Marker)
            </label>
            <MapPicker
              latitude={form.latitude}
              longitude={form.longitude}
              onChange={(lat, lng) => setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))}
              onUseGps={() => {
                if (geo.refresh) geo.refresh();
                if (geo.latitude && geo.longitude) {
                  setForm((prev) => ({
                    ...prev,
                    latitude: geo.latitude.toFixed(6),
                    longitude: geo.longitude.toFixed(6),
                  }));
                  toast.success('Titik GPS saat ini diterapkan');
                }
              }}
            />
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Latitude GPS</label>
                <input
                  type="text"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-800 font-mono text-[11px]"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">Longitude GPS</label>
                <input
                  type="text"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white p-2 text-slate-800 font-mono text-[11px]"
                />
              </div>
            </div>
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
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-200 disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : editId ? 'Simpan Perubahan' : 'Simpan Toko'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Riwayat Belanja Modal */}
      <Modal
        isOpen={historyModalOpen}
        onClose={() => setHistoryModalOpen(false)}
        title={`Riwayat Belanja - ${selectedCustomer?.name || 'Toko'}`}
      >
        <div className="space-y-3 max-h-[70vh] overflow-y-auto pr-1">
          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/70 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-slate-800">{selectedCustomer?.name}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {selectedCustomer?.shop_type}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              {selectedCustomer?.regency_name} • Kec. {selectedCustomer?.district_name} • Kel. {selectedCustomer?.village_name}
            </p>
          </div>

          {historyLoading ? (
            <div className="space-y-2 py-4">
              {[1, 2].map((n) => (
                <div key={n} className="bg-slate-50 p-3 rounded-xl animate-pulse">
                  <div className="h-4 bg-slate-200 rounded w-1/3 mb-2" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : purchaseHistory.length > 0 ? (
            <div className="space-y-3">
              {purchaseHistory.map((order) => {
                const oid = order.order_id || order.id;
                return (
                  <div
                    key={oid}
                    className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5"
                  >
                    {/* Order Header */}
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <div>
                        <p className="text-xs font-black text-slate-900 font-mono">
                          {order.invoice_number}
                        </p>
                        <p className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <Clock className="h-3 w-3" /> Tanggal: {formatDateID(order.order_date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            order.payment_status === 'lunas'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {order.payment_status === 'lunas' ? 'LUNAS' : 'BELUM LUNAS'}
                        </span>
                        <p className="text-[10px] text-slate-400 mt-0.5 capitalize">
                          Metode: {order.payment_method}
                        </p>
                      </div>
                    </div>

                    {/* Items List: Tanggal, Nama Produk, Qty, Nominal */}
                    <div className="space-y-1.5 text-xs">
                      {(order.items || []).map((it, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between py-1 px-2 rounded-lg bg-slate-50 border border-slate-100 text-[11px]"
                        >
                          <div className="overflow-hidden pr-2">
                            <p className="font-semibold text-slate-800 truncate">
                              {it.product_name}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {it.qty} {it.unit || 'pcs'} x Rp {Number(it.price).toLocaleString('id-ID')}
                            </p>
                          </div>
                          <span className="font-extrabold text-slate-900 font-mono shrink-0">
                            Rp {Number(it.total_price).toLocaleString('id-ID')}
                          </span>
                        </div>
                      ))}
                    </div>

                    {/* Order Total, Print & Retail Lunas Action */}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[11px] text-slate-500">Total Belanja:</span>
                        <p className="text-sm font-black text-emerald-700">
                          Rp {Number(order.grand_total).toLocaleString('id-ID')}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(order)}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition-all border border-blue-200"
                          title="Cetak Struk Transaksi Bluetooth"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>Cetak</span>
                        </button>

                        {order.payment_status !== 'lunas' ? (
                          <button
                            type="button"
                            onClick={() => handleUpdatePaymentStatus(oid, 'lunas')}
                            disabled={updatingRetailId === oid}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-xs font-bold transition-all shadow-sm shadow-emerald-200 disabled:opacity-50"
                          >
                            <CheckCircle className="h-3.5 w-3.5" />
                            <span>{updatingRetailId === oid ? 'Memproses...' : 'Tandai Lunas'}</span>
                          </button>
                        ) : (
                          <span className="flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                            <CheckCircle className="h-3.5 w-3.5" /> Terbayar Lunas
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="text-center py-6 text-xs text-slate-400">
              <History className="h-8 w-8 text-slate-300 mx-auto mb-2" />
              <p>Belum ada riwayat transaksi belanja untuk toko ini.</p>
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => setHistoryModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs"
            >
              Tutup
            </button>
          </div>
        </div>
      </Modal>

      {/* Settle Piutang Modal / Confirm */}
      <Modal
        isOpen={settleOpen}
        onClose={() => {
          setSettleOpen(false);
          setSettleTarget(null);
        }}
        title="Konfirmasi Pelunasan Piutang Toko"
      >
        {settleTarget && (
          <div className="space-y-4 text-xs">
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 space-y-1">
              <p className="text-[10px] font-bold uppercase text-amber-700">Toko Pelanggan</p>
              <p className="text-sm font-extrabold text-slate-900">{settleTarget.name}</p>
              <p className="text-xs font-black text-amber-700 font-mono">
                Total Piutang: Rp {Number(settleTarget.current_balance || 0).toLocaleString('id-ID')}
              </p>
            </div>

            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Metode Pelunasan
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { key: 'tunai', label: 'Tunai (Cash)' },
                  { key: 'transfer', label: 'Transfer Bank' },
                ].map((m) => (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => setSettleMethod(m.key)}
                    className={`py-2 px-3 rounded-xl font-bold border text-xs transition-all ${
                      settleMethod === m.key
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSettleOpen(false);
                  setSettleTarget(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={settling}
                onClick={handleConfirmSettle}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow disabled:opacity-50"
              >
                {settling ? 'Memproses...' : 'Tandai Lunas Sekarang'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirm Dialog */}
      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => {
          setDeleteOpen(false);
          setDeleteTarget(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Hapus Data Toko"
        message={`Apakah Anda yakin ingin menghapus toko "${deleteTarget?.name || ''}" dari database?`}
      />

      {/* Re-print Receipt Modal */}
      <ReceiptModal
        isOpen={!!receiptOrder}
        onClose={() => setReceiptOrder(null)}
        order={receiptOrder}
      />
    </MobileLayout>
  );
}
