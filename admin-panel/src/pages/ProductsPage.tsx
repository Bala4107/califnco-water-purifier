import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Search, Database, Trash2, Edit3, Upload, X } from 'lucide-react';
import { useAdminData } from '../context/DataContext';
import { StatusBadge } from '../components/StatusBadge';
import { formatINR } from '../utils/formatters';
import { isCloudinaryConfigured, uploadProductImageToCloudinary } from '../services/cloudinaryService';
import type { CategoryName, Product, ProductImageKey } from '../types/models';

const CATEGORY_LIST: CategoryName[] = [
  'Water Purifiers',
  'Water Dispensers',
  'Water Pumps',
  'Filters',
  'Spare Parts',
];

const IMAGE_KEYS: ProductImageKey[] = [
  'purifier_ro_wall_white',
  'purifier_ro_black_copper',
  'purifier_undersink_tankless',
  'purifier_commercial_ss',
  'purifier_gravity_uv',
  'dispenser_floor_hot_cold',
  'dispenser_bottom_load',
  'dispenser_tabletop_mini',
  'pump_booster_diaphragm',
  'pump_centrifugal_pressure',
  'filter_sediment_carbon_set',
  'filter_ro_membrane_alkaline',
  'spare_faucet_housing_tank',
  'spare_valves_smps_tds',
  'spare_tubing_fittings_uv',
];

export function ProductsPage() {
  const { products, seedCatalog, upsertProduct, adjustStock, deleteProduct } = useAdminData();
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CategoryName>('all');
  const [seeding, setSeeding] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [editing, setEditing] = useState<Product | null>(null);
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  async function handleSeed() {
    setSeeding(true);
    setBanner(null);
    try {
      const res = await seedCatalog();
      setBanner(`Seeded ${res.categories} categories and ${res.products} realistic Califnco products.`);
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Failed to seed catalog.');
    } finally {
      setSeeding(false);
    }
  }

  function openNewModal() {
    const num = products.length + 1;
    setEditing({
      id: `cf-custom-${Date.now()}`,
      sku: `CF-NEW-${String(num).padStart(3, '0')}`,
      name: '',
      description: '',
      category: 'Water Purifiers',
      categorySlug: 'water-purifiers',
      retailPrice: 12999,
      wholesalePrice: 9200,
      minBulkQty: 3,
      imageKey: 'purifier_ro_wall_white',
      imageUrl: '/products/purifier_ro_wall_white.jpg',
      stockQuantity: 25,
      status: 'active',
      warrantyMonths: 12,
      rating: 4.8,
      specs: { Capacity: '12 Litres' },
    });
  }

  async function handleImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !editing) return;
    setUploading(true);
    try {
      const url = await uploadProductImageToCloudinary(file);
      setEditing({ ...editing, imageUrl: url });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveProduct(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (!editing.name.trim()) {
      alert('Product name is required.');
      return;
    }
    const slug = editing.category.toLowerCase().replace(/\s+/g, '-');
    await upsertProduct({
      ...editing,
      categorySlug: slug,
      imageUrl: editing.imageUrl || `/products/${editing.imageKey}.jpg`,
    });
    setEditing(null);
    setBanner(`Saved product "${editing.name}".`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Products &amp; Inventory ({products.length})</h2>
          <p className="text-sm text-slate-500">
            Manage retail pricing, wholesale dealer rates, stock levels, and Cloudinary imagery.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-700 text-sm font-semibold transition"
          >
            <Database className="w-4 h-4" />
            {seeding ? 'Seeding Catalog...' : 'Seed 55 Califnco Products'}
          </button>
          <button
            onClick={openNewModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition"
          >
            <Plus className="w-4 h-4" />
            Add Product
          </button>
        </div>
      </div>

      {banner && (
        <div className="rounded-xl bg-blue-50 border border-blue-200 px-4 py-3 text-sm text-brand-800">{banner}</div>
      )}

      {/* Search & Category */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | CategoryName)}
          className="px-3.5 py-2 rounded-xl border border-slate-200 text-sm bg-white"
        >
          <option value="all">All Categories ({products.length})</option>
          {CATEGORY_LIST.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* Product Table */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Product</th>
                <th className="px-5 py-3.5">Category</th>
                <th className="px-5 py-3.5">Retail Price</th>
                <th className="px-5 py-3.5">Wholesale</th>
                <th className="px-5 py-3.5">Stock Qty</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((prod) => (
                <tr key={prod.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={prod.imageUrl || `/products/${prod.imageKey}.jpg`}
                        alt={prod.name}
                        className="w-12 h-12 rounded-xl object-contain bg-white border border-slate-200 p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-slate-900 truncate max-w-xs">{prod.name}</div>
                        <div className="text-xs font-mono text-slate-400">{prod.sku}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-xs font-medium text-slate-700">{prod.category}</td>
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{formatINR(prod.retailPrice)}</td>
                  <td className="px-5 py-3.5 font-semibold text-violet-700">
                    {formatINR(prod.wholesalePrice)}{' '}
                    <span className="text-[11px] font-normal text-slate-400">(min {prod.minBulkQty})</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => adjustStock(prod.id, Math.max(0, prod.stockQuantity - 1))}
                        className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold"
                      >
                        -
                      </button>
                      <span className="w-10 text-center font-semibold text-slate-900">{prod.stockQuantity}</span>
                      <button
                        onClick={() => adjustStock(prod.id, prod.stockQuantity + 5)}
                        className="w-7 h-7 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold"
                      >
                        +
                      </button>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={prod.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button
                        onClick={() => setEditing(prod)}
                        className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                        title="Edit Product"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete ${prod.name}?`)) deleteProduct(prod.id);
                        }}
                        className="p-2 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-slate-900">Product Editor</h3>
              <button onClick={() => setEditing(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProduct} className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">SKU</label>
                  <input
                    value={editing.sku}
                    onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
                  <select
                    value={editing.category}
                    onChange={(e) => setEditing({ ...editing, category: e.target.value as CategoryName })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {CATEGORY_LIST.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Product Name</label>
                <input
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Retail (INR)</label>
                  <input
                    type="number"
                    value={editing.retailPrice}
                    onChange={(e) => setEditing({ ...editing, retailPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Wholesale (INR)</label>
                  <input
                    type="number"
                    value={editing.wholesalePrice}
                    onChange={(e) => setEditing({ ...editing, wholesalePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Min Bulk Qty</label>
                  <input
                    type="number"
                    value={editing.minBulkQty}
                    onChange={(e) => setEditing({ ...editing, minBulkQty: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Stock</label>
                  <input
                    type="number"
                    value={editing.stockQuantity}
                    onChange={(e) => setEditing({ ...editing, stockQuantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Studio Image Preset</label>
                  <select
                    value={editing.imageKey}
                    onChange={(e) => {
                      const k = e.target.value as ProductImageKey;
                      setEditing({ ...editing, imageKey: k, imageUrl: `/products/${k}.jpg` });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white"
                  >
                    {IMAGE_KEYS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">
                    Cloudinary Image Upload {isCloudinaryConfigured ? '(Ready)' : '(Set VITE_CLOUDINARY_*)'}
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-dashed border-slate-300 cursor-pointer hover:bg-slate-50 text-xs font-semibold text-slate-700">
                    <Upload className="w-4 h-4" />
                    {uploading ? 'Uploading...' : 'Upload Image'}
                    <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold"
                >
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
