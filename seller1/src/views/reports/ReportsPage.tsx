'use client';

import React, { useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileText, Download, Calendar, Play, FileSpreadsheet, CheckCircle2, RefreshCw
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import { dashboardService } from '@/services/dashboardService';
import { getProducts } from '@/services/productService';
import { getServices } from '@/services/serviceService';
import { bookingService } from '@/services/bookingService';
import { formatCurrency, formatDateTime } from '@/utils/formatters';
import { formatTaxonomyList } from '@/lib/taxonomy';

type ReportType = 'sales' | 'inventory' | 'services' | 'retention';
type DateRange = '7d' | '30d' | '90d' | 'custom';
type ExportFormat = 'csv' | 'xlsx' | 'pdf';

const ReportsPage: React.FC = () => {
  const { token, currentUser } = useAuth() as any;
  const [page, setPage] = useState(1);
  const isServices = currentUser?.shop_type === 'services';

  const [reportType, setReportType] = useState<ReportType>('sales');
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [reportData, setReportData] = useState<any[]>([]);
  const [generated, setGenerated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const handleGenerate = async () => {
    if (!token) return;
    setLoading(true);
    setGenerated(false);

    try {
      let rows: any[] = [];

      if (reportType === 'sales') {
        const res = await dashboardService.getDashboardStats({ token }).catch(() => null);
        const txns = res?.data?.financials?.recentTransactions || [];
        rows = txns.map((t: any, idx: number) => ({
          'Transaction ID': t.transaction_id || `TXN-${idx + 1}`,
          'Date': t.created_at ? formatDateTime(t.created_at) : '—',
          'Amount': formatCurrency(t.amount || 0),
          'Type': t.type || 'order_earnings',
          'Reference ID': t.reference_id || '—',
          'Payment Gateway': t.payment_method || 'Internal',
          'Status': t.status || 'completed'
        }));
      } else if (reportType === 'inventory') {
        const res = await getProducts({ token }).catch(() => null);
        const products = Array.isArray(res?.products) ? res.products : Array.isArray(res?.data) ? res.data : [];
        rows = products.map((p: any) => ({
          'Product Name': p.product_name || 'Product',
          'SKU': p.sku || p.product_id,
          'Categories': formatTaxonomyList(p.categories, 'General'),
          'Price': formatCurrency(p.price || p.selling_price || 0),
          'Available Stock': p.stock_quantity ?? p.stockQuantity ?? 0,
          'Status': p.product_status || p.status || 'active'
        }));
      } else if (reportType === 'services') {
        const res = await getServices({ token }).catch(() => null);
        const services = Array.isArray(res?.services) ? res.services : Array.isArray(res?.data) ? res.data : [];
        rows = services.map((s: any) => ({
          'Service Name': s.service_name || 'Service',
          'Service Code': s.service_code || s.service_id,
          'Categories': formatTaxonomyList(s.categories, 'General'),
          'Unit Price': formatCurrency(s.service_price || s.price || 0),
          'Status': s.service_status || s.status || 'active'
        }));
      } else if (reportType === 'retention') {
        const res = await bookingService.getBookings({ token, limit: 100 }).catch(() => null);
        const bookings = Array.isArray(res?.data?.bookings)
          ? res.data.bookings
          : Array.isArray(res?.bookings)
          ? res.bookings
          : [];
        rows = bookings.map((b: any, idx: number) => ({
          'Booking ID': b.booking_id || `BK-${idx + 1}`,
          'Client Name': b.buyer_name || 'Client',
          'Contact Info': b.buyer_phone || b.buyer_email || '—',
          'Service': b.service_name || 'Service',
          'Amount': formatCurrency(b.price || b.total_amount || 0),
          'Date': formatDateTime(b.booking_date || b.created_at),
          'Status': b.status || 'pending'
        }));
      }

      setReportData(rows);
      setPage(1);
      setGenerated(true);
      if (rows.length === 0) {
        toast('No active records found for the selected report criteria.');
      } else {
        toast.success(`Generated ${rows.length} report records successfully.`);
      }
    } catch (err) {
      console.error('Failed to generate report:', err);
      toast.error('Failed to generate report data.');
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (reportData.length === 0) {
      toast.error('No report records to export.');
      return;
    }

    const reportTitle = `${reportType.toUpperCase()}_REPORT_${new Date().toISOString().split('T')[0]}`;

    if (format === 'csv') {
      const { default: Papa } = await import('papaparse');
      const csv = Papa.unparse(reportData);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      try {
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `${reportTitle}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
      } finally {
        URL.revokeObjectURL(url);
      }
      toast.success('CSV Report Downloaded.');
    } else if (format === 'xlsx') {
      const XLSX = await import('xlsx');
      const worksheet = XLSX.utils.json_to_sheet(reportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report Summary');
      XLSX.writeFile(workbook, `${reportTitle}.xlsx`);
      toast.success('Excel Report Downloaded.');
    } else if (format === 'pdf') {
      const { jsPDF } = await import('jspdf');
      const doc = new jsPDF();
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(30, 41, 59);
      doc.text(`${reportType.toUpperCase()} REPORT SUMMARY`, 14, 20);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated by: ${currentUser?.seller_full_name || 'Seller Dashboard'}`, 14, 28);
      doc.text(`Exported On: ${new Date().toLocaleDateString()}`, 14, 34);

      doc.setDrawColor(226, 232, 240);
      doc.line(14, 40, 196, 40);

      const keys = Object.keys(reportData[0]);
      let y = 50;
      const colWidth = 180 / keys.length;

      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(8);
      doc.setTextColor(71, 85, 105);
      keys.forEach((key, index) => {
        const txt = key.length > 16 ? key.slice(0, 14) + '..' : key;
        doc.text(txt, 14 + index * colWidth, y);
      });

      doc.setDrawColor(241, 245, 249);
      doc.line(14, y + 2, 196, y + 2);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);

      reportData.slice(0, 25).forEach((row: any) => {
        y += 7;
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        keys.forEach((key, cIdx) => {
          const val = String(row[key] || '');
          const txt = val.length > 18 ? val.slice(0, 16) + '..' : val;
          doc.text(txt, 14 + cIdx * colWidth, y);
        });
      });

      doc.save(`${reportTitle}.pdf`);
      toast.success('PDF Report Downloaded.');
    }
  };

  const columns = useMemo(() => {
    if (reportData.length === 0) return [];
    return Object.keys(reportData[0]).map((key) => ({
      key,
      label: key,
      sortable: true
    }));
  }, [reportData]);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-8 animate-in fade-in duration-500">
      <PageHeader
        title="Report Generator"
        subtitle="Configure custom parameters, filter by date intervals, view immediate item lists, and export spreadsheets or documents."
        onRefresh={handleGenerate}
        isRefreshing={loading}
        refreshLabel="Run Report"
        actions={
          generated && reportData.length > 0 ? (
            <Button size="sm" onClick={handleDownload} className="gap-1.5 rounded-xl">
              <Download className="w-4 h-4" aria-hidden="true" />
              Export .{format.toUpperCase()}
            </Button>
          ) : undefined
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <Card className="lg:col-span-1 shadow-md">
          <CardHeader className="bg-slate-50/50 border-b">
            <CardTitle>Report Configurations</CardTitle>
            <p className="text-xs text-slate-500 mt-1">Select scope and file format.</p>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Report Type
              </label>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value as ReportType)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs font-medium text-slate-800 outline-none cursor-pointer"
              >
                <option value="sales">Financial & Sales Audit</option>
                <option value="inventory">Products & Inventory Report</option>
                <option value="services">Service Catalog Report</option>
                <option value="retention">Client Engagements & Bookings</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                Export File Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['csv', 'xlsx', 'pdf'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => setFormat(fmt)}
                    className={`py-2 text-xs font-bold uppercase rounded-xl border transition-all cursor-pointer ${
                      format === fmt
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    .{fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-2 flex flex-col gap-2">
              <Button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full bg-slate-950 hover:bg-slate-800 text-white rounded-xl py-2.5 flex items-center justify-center gap-2 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Compiling Real Data...' : 'Generate Live Report'}
              </Button>

              {generated && (
                <Button
                  onClick={handleDownload}
                  disabled={reportData.length === 0}
                  variant="outline"
                  className="w-full border-indigo-200 text-indigo-700 hover:bg-indigo-50 rounded-xl py-2.5 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Download File (.{format.toUpperCase()})
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Report Preview Panel */}
        <Card className="lg:col-span-2 shadow-md">
          <CardHeader className="bg-slate-50/50 border-b flex flex-row items-center justify-between">
            <div>
              <CardTitle>Report Output Preview</CardTitle>
              <p className="text-xs text-slate-500 mt-1">Live data preview matching selected criteria.</p>
            </div>
            {generated && reportData.length > 0 && (
              <span className="text-xs font-semibold px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full">
                {reportData.length} records compiled
              </span>
            )}
          </CardHeader>
          <CardContent className="pt-4">
            {!generated ? (
              <div className="py-24 text-center text-slate-400 text-sm">
                <FileSpreadsheet className="w-12 h-12 mx-auto mb-3 stroke-1 text-slate-300" />
                Select report parameters and click &ldquo;Generate Live Report&rdquo; to preview actual records.
              </div>
            ) : reportData.length === 0 ? (
              <div className="py-24 text-center text-slate-400 text-sm">
                <FileText className="w-10 h-10 mx-auto mb-3 stroke-1 text-slate-300" />
                No records found in database matching this criteria.
              </div>
            ) : (
              <DataTable
                columns={columns}
                data={reportData}
                pagination={{
                  page,
                  limit: 8,
                  total: reportData.length
                }}
                onPageChange={setPage}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportsPage;
