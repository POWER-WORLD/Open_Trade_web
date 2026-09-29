import React, { useEffect, useState } from 'react';
import { BarChart3, Wrench, CheckCircle, XCircle, Activity, RefreshCw } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import { fetchServiceAnalytics, WorkforceAnalytics } from '@/services/workforceService';

interface StatCardProps {
  icon: React.ElementType;
  label: string;
  value: number | string;
  iconBg: string;
  iconColor: string;
}

function StatCard({ icon: Icon, label, value, iconBg, iconColor }: StatCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0`}>
            <Icon className={`w-6 h-6 ${iconColor}`} />
          </div>
          <div>
            <p className="text-sm text-gray-500">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const ServiceWorkforceAnalyticsPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [analytics, setAnalytics] = useState<WorkforceAnalytics | null>(null);
  const [loading, setLoading] = useState(false);

  const loadAnalytics = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const response = await fetchServiceAnalytics(token);
      const data = response?.data as any;
      setAnalytics(data?.stats || data || null);
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load analytics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAnalytics(); }, [token]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <PageHeader title="Workforce Analytics" description="Key performance metrics for your service workforce" />
        <button onClick={loadAnalytics} className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-lg text-sm hover:bg-gray-50 transition-colors">
          <RefreshCw className="w-4 h-4" />Refresh
        </button>
      </div>
      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      ) : analytics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <StatCard icon={Wrench} label="Total Executors" value={analytics.totalWorkers ?? 0} iconBg="bg-teal-100" iconColor="text-teal-600" />
          <StatCard icon={Activity} label="Active Executors" value={analytics.activeWorkers ?? 0} iconBg="bg-emerald-100" iconColor="text-emerald-600" />
          <StatCard icon={XCircle} label="Suspended Executors" value={analytics.suspendedWorkers ?? 0} iconBg="bg-amber-100" iconColor="text-amber-600" />
          <StatCard icon={BarChart3} label="Active Services" value={analytics.activeAssignments ?? 0} iconBg="bg-indigo-100" iconColor="text-indigo-600" />
          <StatCard icon={CheckCircle} label="Completed Services" value={analytics.completedAssignments ?? 0} iconBg="bg-cyan-100" iconColor="text-cyan-600" />
        </div>
      ) : (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <BarChart3 className="w-12 h-12 text-gray-300 mb-4" />
            <h3 className="font-semibold text-gray-700 mb-2">No analytics data</h3>
            <p className="text-sm text-gray-500">Analytics data is not yet available for your service workforce.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ServiceWorkforceAnalyticsPage;

