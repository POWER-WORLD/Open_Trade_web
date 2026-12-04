import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { Helmet } from 'react-helmet-async';
import { useAuth } from '@/contexts/AuthContext';
import { dashboardService } from '@/services/dashboardService';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { 
  Package, TrendingUp, Clock, CheckCircle, Star, 
  Wallet, TrendingDown, FileText, BadgePercent
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { SkeletonCard, SkeletonLoader } from '@/components/ui/skeleton-loader';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { PageHeader } from '@/components/common/PageHeader';
import RatingStars from '@/components/common/RatingStars';

const DashboardStatsPage: React.FC = () => {
  const { token, currentUser } = useAuth() as any;
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);

  const fetchStats = useCallback(async (showToast = false) => {
    if (!token) return;
    try {
      setLoading(true);
      setError(null);
      const res = await dashboardService.getDashboardStats({ token });
      if (res && res.status === 'success') {
        setStats(res.data);
        if (showToast) {
          toast.success('Dashboard metrics refreshed!');
        }
      } else {
        throw new Error(res?.message || 'Failed to fetch dashboard data');
      }
    } catch (err: any) {
      console.error('[DashboardStats] Failed to fetch dashboard stats:', err);
      const message = err?.message || 'Could not update dashboard data';
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // 1. Render Skeleton or Value helper
  const renderMetricValue = (value: number | string | undefined, formatter?: (v: any) => string) => {
    if (loading && !stats) {
      return <SkeletonLoader variant="text" className="h-6 w-20 inline-block animate-pulse bg-slate-200" />;
    }
    const safeVal = value === undefined ? 0 : value;
    return formatter ? formatter(safeVal) : safeVal;
  };

  const shopName = currentUser?.shop_name || stats?.shop_name || 'My Shop';

  // Calculate star ratings percentages
  const { reviewSummary, totalReviews, ratingDetails } = useMemo(() => {
    const summary = stats?.reviews || {};
    const total = summary.totalReviews || 0;
    const distribution = summary.ratingDistribution || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    const details = [5, 4, 3, 2, 1].map((starsNum) => {
      const count = distribution[String(starsNum)] || 0;
      const percentage = total ? Math.round((count / total) * 100) : 0;
      return { starsNum, count, percentage };
    });
    return { reviewSummary: summary, totalReviews: total, ratingDetails: details };
  }, [stats?.reviews]);

  // Calculate gross debit values
  const { grossEarnings, netBalance, pendingHold, totalDebits } = useMemo(() => {
    const gross = stats?.financials?.totalEarnings || 0;
    const net = stats?.financials?.availableBalance || 0;
    const pending = stats?.financials?.pendingClearance || 0;
    const debits = Math.max(0, gross - net - pending);
    return { grossEarnings: gross, netBalance: net, pendingHold: pending, totalDebits: debits };
  }, [stats?.financials]);

  return (
    <>
      <Helmet>
        <title>Quick Stats & Metrics - Seller Dashboard</title>
        <meta name="description" content="View detailed KPI summaries, transaction reports, wallet statements, and customer ratings for your openedtrade seller shop." />
      </Helmet>

      <div className="space-y-6 pb-12 animate-in fade-in duration-500">
        
        {/* Unified Header */}
        <PageHeader
          title="Quick Stats & Metrics"
          subtitle={`Detailed KPI summaries, wallet statements, and customer ratings for ${shopName}.`}
          variant="gradient"
          onRefresh={() => fetchStats(true)}
          isRefreshing={loading}
          actions={
            <Button asChild variant="outline" size="sm" className="rounded-xl">
              <Link to="/seller/reports">View Reports</Link>
            </Button>
          }
        />

        {error && (
          <div role="alert" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
            <span>{error}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => fetchStats(false)} className="self-start sm:self-auto rounded-xl">
              Retry
            </Button>
          </div>
        )}

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 relative">
          
          {/* Card 1: Gross Sales */}
          <div className="rounded-3xl border border-blue-100 bg-card p-5 shadow-sm flex flex-col justify-between min-h-[130px]">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Gross Sales</span>
              <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                <TrendingUp className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black text-foreground">
                {renderMetricValue(grossEarnings, formatCurrency)}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Accumulated ledger earnings credits</p>
            </div>
          </div>

          {/* Card 2: Available Wallet Balance */}
          <div className="rounded-3xl border border-emerald-100 bg-card p-5 shadow-sm flex flex-col justify-between min-h-[130px]">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Wallet Balance</span>
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <Wallet className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black text-foreground">
                {renderMetricValue(netBalance, formatCurrency)}
              </h3>
              <p className="text-xs text-muted-foreground mt-1 flex justify-between items-center">
                <span>Ready for withdrawal</span>
                {!loading && (
                  <Link to="/seller/payments" className="text-emerald-700 font-bold hover:underline">
                    Payout
                  </Link>
                )}
              </p>
            </div>
          </div>

          {/* Card 3: Pending Escrow */}
          <div className="rounded-3xl border border-purple-100 bg-card p-5 shadow-sm flex flex-col justify-between min-h-[130px]">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Escrow Balance</span>
              <div className="p-2 bg-purple-50 text-purple-600 rounded-xl">
                <Clock className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black text-foreground">
                {renderMetricValue(pendingHold, formatCurrency)}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">Funds clearing processing cycle</p>
            </div>
          </div>

          {/* Card 4: Catalog Size */}
          <div className="rounded-3xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between min-h-[130px]">
            <div className="flex justify-between items-center">
              <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Catalog Size</span>
              <div className="p-2 bg-muted text-foreground rounded-xl">
                <Package className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black text-foreground">
                {loading && !stats ? (
                  <SkeletonLoader variant="text" className="h-6 w-24 inline-block" />
                ) : (
                  `${((stats?.products?.total || 0) + (stats?.services?.total || 0))} Listings`
                )}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                Active: {((stats?.products?.active || 0) + (stats?.services?.active || 0))} items listed
              </p>
            </div>
          </div>
        </div>

        {/* Trust insights and Ledger balance sheet */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          
          {/* Rating Trust Insights Card */}
          <Card className="lg:col-span-2 shadow-sm border-border bg-card rounded-3xl overflow-hidden relative">
            <CardHeader className="pb-4 border-b border-border bg-muted/20 px-6 py-5">
              <CardTitle className="text-lg font-bold text-foreground">Trust & Reputation Ratings</CardTitle>
              <span className="text-xs text-muted-foreground">Distribution breakdown of customer satisfaction</span>
            </CardHeader>
            <CardContent className="p-6 relative">
              {loading && !stats ? (
                <div className="space-y-4 py-8">
                  <SkeletonLoader variant="title" className="w-1/3" />
                  <SkeletonLoader variant="text" />
                  <SkeletonLoader variant="text" />
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
                  {/* Average score column */}
                  <div className="text-center space-y-2 border-border border-b md:border-b-0 md:border-r pb-6 md:pb-0 md:pr-6 py-4">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">Average Trust Score</span>
                    <h2 className="text-6xl font-black text-foreground leading-none">
                      {reviewSummary.averageRating ? reviewSummary.averageRating.toFixed(1) : '0.0'}
                    </h2>
                    <div className="flex justify-center mt-2">
                      <RatingStars rating={Number(reviewSummary.averageRating || 0)} />
                    </div>
                    <span className="text-xs font-semibold text-muted-foreground block pt-1">
                      Based on {totalReviews} total customer ratings
                    </span>
                  </div>

                  {/* Stars progress distribution */}
                  <div className="md:col-span-2 space-y-3.5 py-2 pl-2">
                    {ratingDetails.map(({ starsNum, count, percentage }) => (
                      <div key={starsNum} className="flex items-center gap-3 text-xs font-semibold">
                        <span className="w-12 text-muted-foreground flex items-center gap-0.5 justify-end">
                          {starsNum} <Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-400" aria-hidden="true" />
                        </span>
                        
                        {/* Progress bar */}
                        <div className="flex-1 h-3 bg-muted rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              starsNum >= 4 ? 'bg-emerald-500' : starsNum === 3 ? 'bg-yellow-400' : 'bg-rose-500'
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                        
                        <span className="w-8 text-right text-foreground font-bold">{percentage}%</span>
                        <span className="w-12 text-muted-foreground font-semibold text-xs text-right">({count})</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Ledger balance sheet */}
          <Card className="shadow-sm border-border bg-card rounded-3xl overflow-hidden relative">
            <CardHeader className="pb-4 border-b border-border bg-muted/20 px-6 py-5">
              <CardTitle className="text-lg font-bold text-foreground">Financial Statement</CardTitle>
              <span className="text-xs text-muted-foreground">Ledger accounting statement</span>
            </CardHeader>
            <CardContent className="p-6 relative">
              {loading && !stats ? (
                <div className="space-y-4 py-8">
                  <SkeletonLoader variant="text" />
                  <SkeletonLoader variant="text" />
                  <SkeletonLoader variant="text" />
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Statement line items */}
                  <div className="space-y-3.5 divide-y divide-border text-sm font-semibold text-muted-foreground">
                    <div className="flex justify-between items-center pt-0">
                      <span className="flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-500" aria-hidden="true" /> Gross Earnings</span>
                      <span className="text-foreground font-bold">{formatCurrency(grossEarnings)}</span>
                    </div>

                    <div className="flex justify-between items-center pt-3.5">
                      <span className="flex items-center gap-2"><TrendingDown className="w-4 h-4 text-rose-500" aria-hidden="true" /> Total Withdrawals</span>
                      <span className="text-foreground font-bold">{formatCurrency(totalDebits)}</span>
                    </div>

                    <div className="flex justify-between items-center pt-3.5">
                      <span className="flex items-center gap-2"><Clock className="w-4 h-4 text-purple-500" aria-hidden="true" /> Escrow Balance</span>
                      <span className="text-foreground font-bold">{formatCurrency(pendingHold)}</span>
                    </div>

                    <div className="flex justify-between items-center pt-3.5 bg-muted/50 p-2.5 rounded-xl border border-border">
                      <span className="flex items-center gap-2 text-primary"><Wallet className="w-4 h-4" aria-hidden="true" /> Available Balance</span>
                      <span className="text-foreground font-extrabold text-base">{formatCurrency(netBalance)}</span>
                    </div>
                  </div>

                  {/* Payout settings link */}
                  <div className="pt-4 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-muted-foreground">Payout Configuration</span>
                    <Button asChild variant="outline" size="sm" className="rounded-xl text-xs">
                      <Link to="/seller/payments/settings">Manage Payout Methods</Link>
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

        </div>

        {/* Catalog Taxonomy Tags */}
        <Card className="shadow-sm border-border bg-card rounded-3xl overflow-hidden relative">
          <CardHeader className="pb-4 border-b border-border bg-muted/20 px-6 py-4">
            <CardTitle className="text-lg font-bold text-foreground">Commercial Taxonomy Mapping</CardTitle>
            <span className="text-xs text-muted-foreground">Categories and classification tags registered to your shop</span>
          </CardHeader>
          <CardContent className="p-6 relative">
            {loading && !stats ? (
              <div className="space-y-4 py-8">
                <SkeletonLoader variant="text" className="w-1/2" />
                <div className="flex gap-2">
                  <SkeletonLoader variant="text" className="h-6 w-16 rounded-md" />
                  <SkeletonLoader variant="text" className="h-6 w-16 rounded-md" />
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-3">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Registered Categories</span>
                  <div className="flex flex-wrap gap-2">
                    {currentUser?.categories?.length > 0 ? (
                      currentUser.categories.map((cat: string) => (
                        <Badge key={cat} variant="default" className="bg-blue-50 text-blue-700 border-blue-100 px-3 py-1 font-bold rounded-lg capitalize">
                          {cat.replace(/_/g, ' ')}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-slate-400 text-xs font-medium">No main categories mapped.</span>
                    )}
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Registered Subcategories</span>
                  <div className="flex flex-wrap gap-2">
                    {currentUser?.subcategories?.length > 0 ? (
                      currentUser.subcategories.map((sub: string) => (
                        <Badge key={sub} variant="default" className="bg-slate-100 text-slate-700 border-slate-200 px-3 py-1 font-bold rounded-lg capitalize">
                          {sub.replace(/_/g, ' ')}
                        </Badge>
                      ))
                    ) : (
                      <span className="text-slate-400 text-xs font-medium">No subcategories mapped.</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

      </div>
    </>
  );
};

export default DashboardStatsPage;
