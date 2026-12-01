import React, { useState, useEffect } from 'react';
import { Package, Plus, Edit2, Trash2, Tag, Layers, ImagePlus, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminLayout from '../../components/layout/AdminLayout';
import Modal from '../../components/common/Modal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import Pagination from '../../components/common/Pagination';
import SearchInput from '../../components/common/SearchInput';
import AppSelect from '../../components/common/AppSelect';
import { request } from '../../utils/request';
import { API_ENDPOINTS, getStorageUrl } from '../../utils/endpoints';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([
    { id: 1, name: 'SNACK COKLAT' },
    { id: 2, name: 'SNACK LAINNYA' },
  ]);
  const [pagination, setPagination] = useState(null);
  const SHOW_WAREHOUSE_STOCK_IN_CATALOG = false;
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Category Master Modal State
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [categorySubmitting, setCategorySubmitting] = useState(false);

  // Form Modal State (Tanpa Harga Modal / HPP untuk Akun Admin)
  const [modalOpen, setModalOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    code: '',
    name: '',
    category: 'SNACK COKLAT',
    unit: 'pack',
    price: 15000,
    warehouse_stock: 100,
    image: '',
    description: ''
  });

  // Delete Confirm State
  const [deleteId, setDeleteId] = useState(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Clear Warehouse Stock Confirm State
  const [clearStockTarget, setClearStockTarget] = useState(null);
  const [clearStockOpen, setClearStockOpen] = useState(false);

  // Quick Price Update State
  const [pricingModalOpen, setPricingModalOpen] = useState(false);
  const [pricingProduct, setPricingProduct] = useState(null);
  const [newSellingPrice, setNewSellingPrice] = useState('');
  const [pricingSubmitting, setPricingSubmitting] = useState(false);

  const handleOpenPricing = (p) => {
    setPricingProduct(p);
    setNewSellingPrice(p.price);
    setPricingModalOpen(true);
  };

  const handleSavePricing = async (e) => {
    e.preventDefault();
    if (!pricingProduct || !newSellingPrice) return;
    setPricingSubmitting(true);
    try {
      await request.put(API_ENDPOINTS.PRODUCTS.UPDATE_PRICING(pricingProduct.id), {
        price: parseFloat(newSellingPrice),
      });
      toast.success(`Harga jual untuk "${pricingProduct.name}" berhasil diperbarui!`);
      setPricingModalOpen(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.message || 'Gagal mengubah harga jual');
    } finally {
      setPricingSubmitting(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [page, limit, search, category]);

  const fetchCategories = async () => {
    try {
      const res = await request.get(API_ENDPOINTS.CATEGORIES.LIST);
      if (res.data && res.data.length > 0) {
        setCategories(res.data);
      }
    } catch (err) {
      console.warn('Gagal memuat kategori:', err);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.PRODUCTS.LIST, {
        page,
        limit,
        search,
        category: category || undefined,
      });
      setProducts(res.data || []);
      setPagination(res.pagination);
    } catch (err) {
      toast.error('Gagal memuat produk');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    setCategorySubmitting(true);
    try {
      await request.post(API_ENDPOINTS.CATEGORIES.CREATE, { name: newCategoryName.trim() });
      toast.success('Kategori baru berhasil ditambahkan');
      setNewCategoryName('');
      fetchCategories();
    } catch (err) {
      toast.error(err.message || 'Gagal menambahkan kategori');
    } finally {
      setCategorySubmitting(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      await request.del(API_ENDPOINTS.CATEGORIES.DELETE(id));
      toast.success('Kategori berhasil dihapus');
      fetchCategories();
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus kategori');
    }
  };

  const handleOpenCreate = () => {
    setEditId(null);
    const code = `SNK-${String(Date.now()).slice(-3)}`;
    setForm({
      code,
      name: '',
      category: categories[0]?.name || 'SNACK COKLAT',
      unit: 'pack',
      price: 15000,
      warehouse_stock: 100,
      image: '',
      description: '',
    });
    setModalOpen(true);
  };

  const handleOpenEdit = (p) => {
    setEditId(p.id);
    setForm({
      code: p.code,
      name: p.name,
      category: p.category,
      unit: p.unit,
      price: p.price,
      warehouse_stock: p.warehouse_stock,
      image: p.image || '',
      description: p.description || '',
    });
    setModalOpen(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, image: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleClearWarehouseStock = async () => {
    if (!clearStockTarget) return;
    try {
      await request.put(API_ENDPOINTS.PRODUCTS.CLEAR_STOCK(clearStockTarget.id));
      toast.success(`Stok gudang untuk "${clearStockTarget.name}" berhasil dihapus/dikosongkan`);
      setClearStockOpen(false);
      setClearStockTarget(null);
      fetchProducts();
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus stok gudang');
    }
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    if (!form.code || !form.name || !form.price) {
      toast.error('Kode, nama, dan harga produk wajib diisi');
      return;
    }

    setSubmitting(true);
    try {
      if (editId) {
        await request.put(API_ENDPOINTS.PRODUCTS.UPDATE(editId), form);
        toast.success('Produk berhasil diperbarui!');
      } else {
        await request.post(API_ENDPOINTS.PRODUCTS.CREATE, form);
        toast.success('Produk baru berhasil ditambahkan!');
      }
      setModalOpen(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.message || 'Gagal menyimpan produk');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await request.del(API_ENDPOINTS.PRODUCTS.DELETE(deleteId));
      toast.success('Produk berhasil dihapus');
      setDeleteOpen(false);
      fetchProducts();
    } catch (err) {
      toast.error(err.message || 'Gagal menghapus produk');
    }
  };

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-800 tracking-tight">
            Katalog Produk ALSYFA Snack Coklat
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Kelola master data produk snack coklat, harga jual standar, dan ketersediaan stok gudang pusat.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCategoryModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition-all"
          >
            <Layers className="h-4 w-4 text-emerald-600" />
            <span>Master Kategori</span>
          </button>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-200 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Produk</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm mb-6 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="w-full sm:w-80">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Cari nama produk snack, kode..."
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto w-full sm:w-auto text-xs pb-1 sm:pb-0">
          <button
            onClick={() => {
              setCategory('');
              setPage(1);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap ${
              category === ''
                ? 'bg-slate-900 text-white'
                : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
            }`}
          >
            Semua Kategori
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id || cat.name}
              onClick={() => {
                setCategory(cat.name);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors whitespace-nowrap uppercase ${
                category === cat.name
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Products Table (Tanpa Kolom Harga Modal) */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
              <tr>
                <th className="px-5 py-3">Kode</th>
                <th className="px-5 py-3">Nama Produk</th>
                <th className="px-5 py-3">Kategori</th>
                <th className="px-5 py-3 text-right">Harga Jual</th>
                {SHOW_WAREHOUSE_STOCK_IN_CATALOG && (
                  <th className="px-5 py-3 text-center">Stok Gudang</th>
                )}
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {loading ? (
                <tr>
                  <td colSpan={SHOW_WAREHOUSE_STOCK_IN_CATALOG ? 6 : 5} className="px-5 py-8 text-center text-slate-400">
                    Memuat produk...
                  </td>
                </tr>
              ) : products.length > 0 ? (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5 font-bold font-mono text-slate-400">{p.code}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                          {p.image ? (
                            <img
                              src={getStorageUrl(p.image)}
                              alt={p.name}
                              className="h-full w-full object-cover"
                              onError={(e) => {
                                e.currentTarget.style.display = 'none';
                              }}
                            />
                          ) : (
                            <Package className="h-5 w-5 text-slate-400" />
                          )}
                        </div>
                        <div>
                          <strong className="font-bold text-slate-900 block text-xs">{p.name}</strong>
                          <span className="text-[10px] text-slate-400 line-clamp-1">{p.description}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {p.category}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-black text-slate-900">
                      <button
                        onClick={() => handleOpenPricing(p)}
                        className="inline-flex items-center gap-1 font-black text-slate-900 hover:text-emerald-600 transition-colors group cursor-pointer"
                        title="Klik untuk ubah harga jual"
                      >
                        <span>Rp {Number(p.price).toLocaleString('id-ID')} / {p.unit}</span>
                        <Tag className="h-3 w-3 text-slate-400 group-hover:text-emerald-500" />
                      </button>
                    </td>
                    {SHOW_WAREHOUSE_STOCK_IN_CATALOG && (
                      <td className="px-5 py-3.5 text-center font-bold">
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800">
                          {p.warehouse_stock} {p.unit}
                        </span>
                      </td>
                    )}
                    <td className="px-5 py-3.5 text-right space-x-1.5 whitespace-nowrap">
                      {SHOW_WAREHOUSE_STOCK_IN_CATALOG && (
                        <button
                          onClick={() => {
                            setClearStockTarget(p);
                            setClearStockOpen(true);
                          }}
                          disabled={Number(p.warehouse_stock || 0) <= 0}
                          className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-amber-600 hover:bg-amber-50 disabled:opacity-40"
                          title="Hapus / Kosongkan Stok Gudang"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        onClick={() => handleOpenPricing(p)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50"
                        title="Ubah Harga Jual"
                      >
                        <Tag className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => handleOpenEdit(p)}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-emerald-600 hover:bg-emerald-50"
                        title="Edit Produk Lengkap"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={() => {
                          setDeleteId(p.id);
                          setDeleteOpen(true);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-red-600 hover:bg-red-50"
                        title="Hapus Produk"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-slate-400">
                    Tidak ada produk yang sesuai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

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
      </div>

      {/* Modal Add / Edit Product (Tanpa Harga Modal) */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editId ? 'Edit Data Produk Snack Coklat' : 'Tambah Produk Snack Baru'}
      >
        <form onSubmit={handleSubmitForm} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Kode Produk *
              </label>
              <input
                type="text"
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 font-mono"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Kategori
              </label>
              <AppSelect
                value={form.category}
                onChange={(val) => setForm({ ...form, category: val })}
                options={categories.map((c) => ({ value: c.name, label: c.name }))}
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Nama Produk *
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Satuan *
              </label>
              <input
                type="text"
                required
                value={form.unit}
                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                placeholder="pack, pcs, box, karton"
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Harga Jual (Rp) *
              </label>
              <input
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800 font-bold"
              />
            </div>
          </div>

          {SHOW_WAREHOUSE_STOCK_IN_CATALOG && (
            <div>
              <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
                Stok Gudang Pusat *
              </label>
              <input
                type="number"
                required
                value={form.warehouse_stock}
                onChange={(e) => setForm({ ...form, warehouse_stock: e.target.value })}
                className="w-full rounded-xl border border-slate-200 p-2.5 text-slate-800"
              />
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Foto Produk Katalog
            </label>
            <div className="flex items-center gap-3 p-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50/70">
              <div className="h-14 w-14 rounded-xl bg-white border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
                {form.image ? (
                  <img
                    src={form.image.startsWith('data:') ? form.image : getStorageUrl(form.image)}
                    alt="Preview Produk"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <ImagePlus className="h-5 w-5 text-slate-400" />
                )}
              </div>
              <div className="flex-1">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                />
                <p className="text-[10px] text-slate-400 mt-1">Foto tampil di katalog Admin, Owner &amp; Sales</p>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-slate-600 font-semibold mb-1">Deskripsi Produk:</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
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
              disabled={submitting}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Produk'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Category Master Modal */}
      <Modal
        isOpen={categoryModalOpen}
        onClose={() => setCategoryModalOpen(false)}
        title="Master Kategori Produk ALSYFA"
      >
        <div className="space-y-4 text-xs">
          <form onSubmit={handleCreateCategory} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="Nama kategori baru (cth: SNACK WAFER)..."
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 p-2.5 uppercase font-medium focus:border-emerald-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={categorySubmitting}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition-all disabled:opacity-50"
            >
              Tambah
            </button>
          </form>

          <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden bg-slate-50/50">
            {categories.map((c) => (
              <div key={c.id || c.name} className="flex items-center justify-between p-3 bg-white">
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-emerald-600" />
                  <span className="font-bold text-slate-800 uppercase">{c.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCategory(c.id)}
                  className="p-1 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Hapus Kategori"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => setCategoryModalOpen(false)}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 font-bold rounded-xl text-slate-700"
            >
              Selesai
            </button>
          </div>
        </div>
      </Modal>

      {/* Modal Cepat Ubah Harga Jual (Tanpa Harga Modal) */}
      <Modal
        isOpen={pricingModalOpen}
        onClose={() => setPricingModalOpen(false)}
        title={`Ubah Harga Jual - ${pricingProduct?.name || 'Produk'}`}
      >
        <form onSubmit={handleSavePricing} className="space-y-4 text-xs">
          <div className="bg-emerald-50 border border-emerald-200 p-3 rounded-xl text-emerald-900">
            <p className="font-bold">Penyesuaian Harga Jual Admin</p>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              Harga jual baru akan langsung terhubung ke seluruh sistem order sales dan supervisor.
            </p>
          </div>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-1">
            <div className="flex justify-between">
              <span className="text-slate-500">Kode & Nama:</span>
              <span className="font-bold text-slate-800">{pricingProduct?.code} - {pricingProduct?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Harga Jual Saat Ini:</span>
              <span className="font-bold text-slate-800 font-mono">Rp {Number(pricingProduct?.price || 0).toLocaleString('id-ID')} / {pricingProduct?.unit}</span>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 uppercase tracking-wider mb-1">
              Harga Jual Baru (Rp) *
            </label>
            <input
              type="number"
              required
              min="0"
              value={newSellingPrice}
              onChange={(e) => setNewSellingPrice(e.target.value)}
              placeholder="Contoh: 16000"
              className="w-full rounded-xl border border-slate-200 p-3 text-sm font-black font-mono text-emerald-700 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPricingModalOpen(false)}
              className="flex-1 py-2.5 rounded-xl border border-slate-200 font-bold text-slate-600 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={pricingSubmitting}
              className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-md shadow-emerald-200 disabled:opacity-50"
            >
              {pricingSubmitting ? 'Menyimpan...' : 'Perbarui Harga'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Hapus Produk"
        message="Apakah Anda yakin ingin menghapus produk ini dari katalog?"
      />

      {/* Clear Warehouse Stock Confirm */}
      <ConfirmDialog
        isOpen={clearStockOpen}
        onClose={() => {
          setClearStockOpen(false);
          setClearStockTarget(null);
        }}
        onConfirm={handleClearWarehouseStock}
        title="Hapus / Kosongkan Stok Gudang"
        message={`Apakah Anda yakin ingin mengosongkan stok gudang produk "${clearStockTarget?.name || ''}" menjadi 0?`}
      />
    </AdminLayout>
  );
}
