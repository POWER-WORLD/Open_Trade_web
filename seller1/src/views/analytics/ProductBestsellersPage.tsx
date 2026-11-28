import React, { useState, useMemo, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';
import { useAuth } from '@/contexts/AuthContext';
import { getProducts } from '@/services/productService';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Award, TrendingUp, DollarSign, Star, ShoppingBag, Eye, RefreshCw, Plus, ArrowRight
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const COLORS = ['#eab308', '#94a3b8', '#b45309', '#3b82f6', '#10b981'];

interface ProductRecord {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  quantitySold: number;
  totalRevenue: number;
  rating: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
}

const ProductBestsellersPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [productList, setProductList] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [page, setPage] = useState(1);

  const fetchCatalogProducts = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await getProducts({ token });
      const rawProducts = Array.isArray(res?.products)
        ? res.products
        : Array.isArray(res?.data)
        ? res.data
        : Array.isArray(res)
        ? res
        : [];
      setProductList(rawProducts);
    } catch (err) {
      console.error('Failed to load products for bestsellers:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCatalogProducts();
  }, [fetchCatalogProducts]);

  const products: ProductRecord[] = useMemo(() => {
    return productList.map((p: any, idx: number) => {
      const id = String(p.product_id || p._id || p.id || `prd_${idx + 1}`);
      const name = String(p.product_name || p.name || p.title || 'Product Item');
      const cat = String(p.product_category_id || p.category || p.attributes?.category || 'General');
      const price = Number(p.price || p.sellingPrice || p.attributes?.price || p.pricing?.salePrice || 0);
      const stock = Number(p.stockQuantity || p.attributes?.stockQuantity || p.inventory?.inventory_available_quantity || 0);
      const qtySold = Number(p.quantitySold || p.salesCount || 0);
      const totalRev = Number(p.totalRevenue || qtySold * price);
      const rating = Number(p.ratings || p.rating || 5);
      const stockStatus = (stock <= 0 ? 'Out of Stock' : stock < 10 ? 'Low Stock' : 'In Stock') as 'In Stock' | 'Low Stock' | 'Out of Stock';

      return {
        id,
        name,
        sku: String(p.sku || p.attributes?.sku || id.toUpperCase()),
        category: cat,
        price,
        quantitySold: qtySold,
        totalRevenue: totalRev,
        rating,
        stockStatus
      };
    }).sort((a, b) => b.totalRevenue - a.totalRevenue || b.quantitySold - a.quantitySold);
  }, [productList]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === 'all' || p.category.toLowerCase() === category.toLowerCase();
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  // Categories list for dropdown
  const categoriesList = useMemo(() => {
    const list = new Set(products.map((p) => p.category));
    return ['all', ...Array.from(list)];
  }, [products]);

  // Top 3 for podium
  const podiumProducts = useMemo(() => {
    return products.slice(0, 3);
  }, [products]);

  // Chart data: Top 5 products by revenue
  const chartData = useMemo(() => {
    return products.slice(0, 5).map((p) => ({
      name: p.name.length > 25 ? p.name.slice(0, 22) + '...' : p.name,
      revenue: p.totalRevenue,
      units: p.quantitySold
    }));
  }, [products]);

  const columns = [
    { 
      key: 'rank', 
      label: 'Rank',
      render: (row: any) => {
        const rank = products.findIndex((p) => p.id === row.id) + 1;
        let badgeColor = 'bg-slate-100 text-slate-800';
        if (rank === 1) badgeColor = 'bg-yellow-100 text-yellow-800 ring-2 ring-yellow-400 font-bold';
        if (rank === 2) badgeColor = 'bg-slate-200 text-slate-800 ring-2 ring-slate-400 font-bold';
        if (rank === 3) badgeColor = 'bg-amber-100 text-amber-900 ring-2 ring-amber-500 font-bold';
        return (
          <span className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs font-semibold ${badgeColor}`}>
            {rank}
          </span>
        );
      }
    },
    { key: 'name', label: 'Product Name', sortable: true },
    { key: 'sku', label: 'SKU' },
    { key: 'category', label: 'Category', sortable: true },
    { 
      key: 'price', 
      label: 'Price', 
      render: (row: any) => <span>{formatCurrency(row.price)}</span>
    },
    { key: 'quantitySold', label: 'Units Sold', sortable: true },
    { 
      key: 'totalRevenue', 
      label: 'Total Earnings', 
      sortable: true,
      render: (row: any) => <span className="font-semibold text-slate-900">{formatCurrency(row.totalRevenue)}</span>
    },
    { 
      key: 'rating', 
      label: 'Rating', 
      render: (row: any) => (
        <span className="inline-flex items-center gap-1 text-slate-900 font-medium">
          {row.rating}
          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
        </span>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Best Selling Products"
        subtitle="Rank your top catalog performers, compare order volumes, and identify the items generating the most capital."
        badgeText="Sales Analytics"
        badgeIcon={<Award className="h-3.5 w-3.5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={fetchCatalogProducts}
              variant="outline"
              disabled={loading}
              className="cursor-pointer flex items-center gap-1.5 rounded-xl border-slate-200"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link to="/seller/productmanagement/addproduct">
              <Button className="cursor-pointer bg-slate-950 hover:bg-slate-800 text-white rounded-xl flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                Add Product
              </Button>
            </Link>
          </div>
        }
      />

      {/* Filter / Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="w-full sm:w-80">
          <input
            type="text"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs outline-none focus:border-indigo-400 focus:bg-white"
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-xs font-semibold text-slate-700 outline-none cursor-pointer"
          >
            {categoriesList.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? 'All Categories' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {products.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900">No products recorded in catalog</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
              Add products to your catalog and start fulfilling customer orders to view bestseller rankings.
            </p>
            <Link to="/seller/productmanagement/addproduct">
              <Button className="bg-slate-950 hover:bg-slate-800 text-white rounded-xl text-xs px-4 py-2">
                Add Product
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Top 3 Bestsellers Podium */}
          {podiumProducts.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {podiumProducts.map((product, idx) => (
                <Card key={product.id} className="relative overflow-hidden border-slate-200/80 hover:shadow-md transition-shadow">
                  <div className={`absolute top-0 left-0 w-full h-1 ${
                    idx === 0 ? 'bg-amber-400' : idx === 1 ? 'bg-slate-400' : 'bg-amber-700'
                  }`} />
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      idx === 0 ? 'bg-amber-100 text-amber-800' : idx === 1 ? 'bg-slate-100 text-slate-800' : 'bg-amber-50 text-amber-900'
                    }`}>
                      #{idx + 1}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                      {product.category}
                    </span>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm truncate" title={product.name}>
                        {product.name}
                      </h4>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">{product.sku}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <div>
                        <p className="text-slate-400">Total Revenue</p>
                        <p className="font-bold text-slate-900 mt-0.5">{formatCurrency(product.totalRevenue)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-slate-400">Units Sold</p>
                        <p className="font-bold text-slate-900 mt-0.5">{product.quantitySold}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Chart & Table */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>Top Revenue Items</CardTitle>
                <p className="text-xs text-slate-500 mt-1">Earnings by leading product SKUs.</p>
              </CardHeader>
              <CardContent className="h-[280px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ top: 5, right: 10, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                    <XAxis type="number" fontSize={11} stroke="#94a3b8" tickFormatter={(v) => `₹${v}`} />
                    <YAxis dataKey="name" type="category" fontSize={10} stroke="#94a3b8" width={80} />
                    <Tooltip formatter={(value: any) => [formatCurrency(Number(value)), 'Revenue']} />
                    <Bar dataKey="revenue" radius={[0, 4, 4, 0]}>
                      {chartData.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Bestseller Performance List</CardTitle>
                <p className="text-xs text-slate-500 mt-1">Complete ranking of products based on sales records.</p>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={columns}
                  data={filteredProducts}
                  pagination={{
                    page,
                    limit: 10,
                    total: filteredProducts.length
                  }}
                  onPageChange={setPage}
                />
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
};

export default ProductBestsellersPage;
