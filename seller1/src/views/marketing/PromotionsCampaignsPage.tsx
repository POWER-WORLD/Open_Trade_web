import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Tag, TrendingUp, Layers, CheckCircle2, Calendar, RefreshCw, Plus, ArrowRight, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import PageHeader from '@/components/common/PageHeader';
import MetricCard from '@/components/common/MetricCard';
import DataTable from '@/components/common/DataTable';
import { formatCurrency } from '@/utils/formatters';
import { getCoupons, getOffers } from '@/services/promotionsService';

const COLORS = ['#10b981', '#6366f1', '#f59e0b', '#ef4444'];

interface PromotionItem {
  id: string;
  name: string;
  code: string;
  type: string;
  discount: string;
  validPeriod: string;
  status: string;
  kind: 'coupon' | 'offer';
}

const PromotionsCampaignsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [coupons, setCoupons] = useState<any[]>([]);
  const [offers, setOffers] = useState<any[]>([]);
  const [page, setPage] = useState(1);

  const fetchCampaigns = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    try {
      const [couponsRes, offersRes] = await Promise.all([
        getCoupons({ token }).catch(() => ({ data: [] })),
        getOffers({ token }).catch(() => ({ data: [] }))
      ]);

      setCoupons(Array.isArray(couponsRes?.data) ? couponsRes.data : []);
      setOffers(Array.isArray(offersRes?.data) ? offersRes.data : []);
    } catch (err) {
      console.error('Failed to load campaigns:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCampaigns();
  }, [fetchCampaigns]);

  // Combine real campaigns
  const campaignsTable: PromotionItem[] = useMemo(() => {
    const couponRows: PromotionItem[] = coupons.map((c: any) => ({
      id: c._id || c.coupon_id || c.id,
      name: c.coupon_code || c.code || 'Coupon Deal',
      code: c.coupon_code || c.code || '—',
      type: (c.coupon_discount_type || c.discountType) === 'percentage' ? 'Percentage Off' : 'Flat Discount',
      discount: (c.coupon_discount_type || c.discountType) === 'percentage'
        ? `${c.coupon_discount_value ?? c.discountValue}%`
        : formatCurrency(c.coupon_discount_value ?? c.discountValue ?? 0),
      validPeriod: c.coupon_valid_until || c.validUntil ? new Date(c.coupon_valid_until || c.validUntil).toLocaleDateString() : 'No Expiry',
      status: String(c.coupon_status || c.status || 'active').toLowerCase(),
      kind: 'coupon'
    }));

    const offerRows: PromotionItem[] = offers.map((o: any) => ({
      id: o._id || o.offer_id || o.id,
      name: o.offer_title || o.title || 'Flash Sale Offer',
      code: 'FLASH SALE',
      type: (o.offer_discount_type || o.discountType) === 'percentage' ? 'Percentage Off' : 'Flat Discount',
      discount: (o.offer_discount_type || o.discountType) === 'percentage'
        ? `${o.offer_discount_value ?? o.discountValue}%`
        : formatCurrency(o.offer_discount_value ?? o.discountValue ?? 0),
      validPeriod: o.offer_valid_until || o.validUntil ? new Date(o.offer_valid_until || o.validUntil).toLocaleDateString() : 'No Expiry',
      status: String(o.offer_status || o.status || 'active').toLowerCase(),
      kind: 'offer'
    }));

    return [...couponRows, ...offerRows];
  }, [coupons, offers]);

  // Real KPI statistics
  const stats = useMemo(() => {
    const totalCount = campaignsTable.length;
    const activeCount = campaignsTable.filter((c) => c.status === 'active').length;
    const couponCount = coupons.length;
    const offerCount = offers.length;

    return {
      totalCount,
      activeCount,
      couponCount,
      offerCount
    };
  }, [campaignsTable, coupons, offers]);

  // Real Status Breakdown Chart Data
  const statusChartData = useMemo(() => {
    const active = campaignsTable.filter((c) => c.status === 'active').length;
    const inactive = campaignsTable.filter((c) => c.status === 'inactive').length;
    const expired = campaignsTable.filter((c) => c.status === 'expired').length;

    return [
      { name: 'Active', count: active },
      { name: 'Inactive', count: inactive },
      { name: 'Expired', count: expired }
    ];
  }, [campaignsTable]);

  // Real Format Breakdown Data
  const formatChartData = useMemo(() => {
    const percentage = campaignsTable.filter((c) => c.type === 'Percentage Off').length;
    const flat = campaignsTable.filter((c) => c.type === 'Flat Discount').length;

    return [
      { name: 'Percentage %', value: percentage },
      { name: 'Flat Discount', value: flat }
    ];
  }, [campaignsTable]);

  const columns = [
    { key: 'name', label: 'Promotion Name' },
    {
      key: 'code',
      label: 'Promo Code / Type',
      render: (row: PromotionItem) => (
        <span className="font-mono font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 rounded px-2 py-0.5 text-xs">
          {row.code}
        </span>
      )
    },
    { key: 'type', label: 'Discount Format' },
    {
      key: 'discount',
      label: 'Discount Value',
      render: (row: PromotionItem) => <span className="font-semibold text-slate-900">{row.discount}</span>
    },
    {
      key: 'validPeriod',
      label: 'Valid Until',
      render: (row: PromotionItem) => <span className="text-slate-600 text-xs">{row.validPeriod}</span>
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: PromotionItem) => (
        <span
          className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold capitalize border ${
            row.status === 'active'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-slate-50 text-slate-500 border-slate-200'
          }`}
        >
          {row.status}
        </span>
      )
    }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Promotions Campaigns"
        subtitle="Track active marketing campaigns, coupon distribution, and discount strategies for your shop."
        badgeText="Marketing Campaigns Hub"
        badgeIcon={<TrendingUp className="h-3.5 w-3.5" />}
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={fetchCampaigns}
              variant="outline"
              className="cursor-pointer flex items-center gap-1.5 rounded-xl border-slate-200"
              disabled={loading}
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Link to="/seller/marketing/coupons">
              <Button className="cursor-pointer bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center gap-1.5">
                <Plus className="w-4 h-4" />
                New Coupon
              </Button>
            </Link>
          </div>
        }
      />

      {/* Analytics KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <MetricCard
          label="Total Promotions"
          value={stats.totalCount}
          icon={Layers}
          colorClass="bg-gradient-to-br from-indigo-50/50 to-indigo-100/50 border-indigo-200/60"
          helper="Coupons & Flash Sales"
        />
        <MetricCard
          label="Active Campaigns"
          value={stats.activeCount}
          icon={CheckCircle2}
          colorClass="bg-gradient-to-br from-emerald-50/50 to-emerald-100/50 border-emerald-200/60"
          helper="Currently live and claimable"
        />
        <MetricCard
          label="Coupons Created"
          value={stats.couponCount}
          icon={Tag}
          colorClass="bg-gradient-to-br from-purple-50/50 to-purple-100/50 border-purple-200/60"
          helper="Direct discount voucher codes"
        />
        <MetricCard
          label="Flash Sales / Offers"
          value={stats.offerCount}
          icon={TrendingUp}
          colorClass="bg-gradient-to-br from-amber-50/50 to-amber-100/50 border-amber-200/60"
          helper="Catalog-wide or item promotions"
        />
      </div>

      {/* Performance Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status Distribution Bar Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Campaign Status Distribution</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Breakdown of promotional campaigns by operational state.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            {campaignsTable.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Tag className="w-8 h-8 mb-2 stroke-1" />
                No promotional campaigns recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                  <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Format Distribution Pie Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Discount Format Allocation</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Ratio between percentage-based and flat amount discounts.</p>
          </CardHeader>
          <CardContent className="h-[280px]">
            {campaignsTable.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 text-sm">
                <Layers className="w-8 h-8 mb-2 stroke-1" />
                No discount strategies active yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={formatChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, value }) => `${name} (${value})`}
                  >
                    {formatChartData.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Campaigns Breakdown Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Campaigns Directory</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Complete list of registered coupon codes and flash sale offers.</p>
          </div>
          <Link to="/seller/marketing/coupons" className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
            Manage Coupons <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {campaignsTable.length === 0 ? (
            <div className="py-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <Tag className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">No campaigns launched yet</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                Boost sales and customer acquisition by creating discount coupons or flash sales for your products and services.
              </p>
              <Link to="/seller/marketing/coupons">
                <Button className="bg-slate-950 hover:bg-slate-800 text-white rounded-xl text-xs px-4 py-2">
                  Create Your First Coupon
                </Button>
              </Link>
            </div>
          ) : (
            <DataTable
              columns={columns}
              data={campaignsTable}
              pagination={{
                page,
                limit: 10,
                total: campaignsTable.length
              }}
              onPageChange={setPage}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default PromotionsCampaignsPage;
