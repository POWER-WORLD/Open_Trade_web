import React, { useState, useMemo } from 'react';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import { formatCurrency } from '@/utils/formatters';
import { getBestsellersData } from '@/utils/analyticsMockData';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { 
  Award, TrendingUp, DollarSign, Star, ShoppingBag, Eye 
} from 'lucide-react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

const COLORS = ['#eab308', '#94a3b8', '#b45309', '#3b82f6', '#10b981'];

const ProductBestsellersPage: React.FC = () => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');

  const products = useMemo(() => getBestsellersData(false), []);

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(search.toLowerCase()) || 
                            p.sku.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = category === 'all' || p.category === category;
      return matchesSearch && matchesCategory;
    });
  }, [products, search, category]);

  // Categories list for dropdown
  const categoriesList = useMemo(() => {
    const list = new Set(products.map(p => p.category));
    return ['all', ...Array.from(list)];
  }, [products]);

  // Top 3 for podium
  const podiumProducts = useMemo(() => {
    return products.slice(0, 3);
  }, [products]);

  // Chart data: Top 5 products by revenue
  const chartData = useMemo(() => {
    return products.slice(0, 5).map(p => ({
      name: p.name.length > 25 ? p.name.slice(0, 22) + '...' : p.name,
      revenue: p.totalRevenue,
      units: p.quantitySold
    }));
  }, [products]);

  const columns = [
    { 
      key: 'rank', 
      label: 'Rank',
      render: (row: any, index?: number) => {
        const rank = products.findIndex(p => p.id === row.id) + 1;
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
        badgeText="Product Leaderboards"
        badgeIcon={<Award className="h-3.5 w-3.5" />}
        breadcrumbs={[
          { label: 'Analytics', href: '/seller/analytics/products' },
          { label: 'Bestsellers' }
        ]}
      />

      {/* Top 3 Bestsellers Podium */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {podiumProducts.map((p, idx) => {
          const rankColor = idx === 0 ? 'border-yellow-300 bg-yellow-50/40 text-yellow-800' : 
                            idx === 1 ? 'border-slate-300 bg-slate-50/40 text-slate-800' : 
                            'border-amber-300 bg-amber-50/40 text-amber-900';
          const medal = idx === 0 ? '🥇 Gold' : idx === 1 ? '🥈 Silver' : '🥉 Bronze';

          return (
            <Card key={p.id} className={`border-2 ${rankColor} relative overflow-hidden transition-all duration-300 hover:scale-[1.02] shadow-sm`}>
              <div className="absolute right-3 top-3 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/80 border">
                {medal} Medal
              </div>
              <CardContent className="pt-6 space-y-3">
                <span className="text-[10px] font-semibold text-slate-500 tracking-wide uppercase">{p.category}</span>
                <h3 className="font-bold text-slate-900 text-base line-clamp-1" title={p.name}>{p.name}</h3>
                
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/50">
                  <div>
                    <span className="text-[10px] text-slate-500 block">Units Sold</span>
                    <span className="text-lg font-bold text-slate-800">{p.quantitySold}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block">Total Revenue</span>
                    <span className="text-lg font-bold text-slate-800">{formatCurrency(p.totalRevenue)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Top 5 Products Revenue Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Top 5 Products by Revenue</CardTitle>
          <p className="text-xs text-slate-500 mt-1">Comparison of top 5 highest earners in terms of sales volume and total capital.</p>
        </CardHeader>
        <CardContent className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
              <XAxis type="number" stroke="#94a3b8" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(v) => `$${v}`} />
              <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} width={130} />
              <Tooltip formatter={(value: any) => [formatCurrency(value), 'Revenue']} />
              <Bar dataKey="revenue" radius={[0, 4, 4, 0]}>
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Detailed Leaderboard Table */}
      <Card>
        <CardContent className="pt-6 space-y-4">
          <FilterBar
            searchValue={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search product name or SKU..."
            controlsTitle="Bestseller Catalog"
            controlsSubtitle="Detailed breakdown of sales ranks, prices, and customer feedback."
            filters={[
              {
                key: 'category',
                value: category,
                onChange: setCategory,
                placeholder: 'All Categories',
                options: categoriesList.map(cat => ({
                  value: cat,
                  label: cat === 'all' ? 'All Categories' : cat
                }))
              }
            ]}
          />

          <DataTable
            columns={columns}
            data={filteredProducts}
            pagination={{
              page: 1,
              limit: 10,
              total: filteredProducts.length
            }}
            onPageChange={() => {}}
          />
        </CardContent>
      </Card>
    </div>
  );
};

export default ProductBestsellersPage;
