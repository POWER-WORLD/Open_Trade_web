import React, { useState, useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  FileText, Download, Calendar, Play, FileSpreadsheet, CheckCircle2 
} from 'lucide-react';
import { toast } from 'react-hot-toast';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';

// Fetch lists of mock data for reports
import { 
  getRevenueData, 
  getBestsellersData, 
  getLoyalClients, 
  getRestockPlanner 
} from '@/utils/analyticsMockData';

type ReportType = 'sales' | 'inventory' | 'services' | 'retention';
type DateRange = '7d' | '30d' | '90d' | 'custom';
type ExportFormat = 'csv' | 'xlsx' | 'pdf';

const ReportsPage: React.FC = () => {
  const { currentUser } = useAuth();
  const isServices = currentUser?.spaceType === 'services';

  const [reportType, setReportType] = useState<ReportType>('sales');
  const [dateRange, setDateRange] = useState<DateRange>('30d');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [generated, setGenerated] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  // Generate data based on report configuration
  const reportData = useMemo(() => {
    if (!generated) return [];

    if (reportType === 'sales') {
      const rev = getRevenueData(dateRange, dateFrom, dateTo);
      return rev.map((item, idx) => ({
        'Date': item.date,
        'Revenue ($)': item.revenue,
        'Transactions': isServices ? item.bookings : item.orders,
        'Avg Value ($)': item.averageValue,
        'Payment Method': idx % 3 === 0 ? 'Credit Card' : idx % 3 === 1 ? 'PayPal' : 'Bank Transfer',
        'Fulfillment Status': 'Completed'
      }));
    }

    if (reportType === 'inventory') {
      const planner = getRestockPlanner();
      const best = getBestsellersData(false);
      return best.map((item, idx) => {
        const matchingPlanner = planner.find(p => p.name === item.name);
        return {
          'Product Name': item.name,
          'SKU': item.sku,
          'Category': item.category,
          'Price ($)': item.price,
          'Current Stock': matchingPlanner ? matchingPlanner.currentStock : item.stockStatus === 'Out of Stock' ? 0 : 45,
          'Units Sold': item.quantitySold,
          'Total Earnings ($)': item.totalRevenue,
          'Rating': item.rating,
          'Stock Status': item.stockStatus
        };
      });
    }

    if (reportType === 'services') {
      const best = getBestsellersData(true);
      return best.map((item, idx) => ({
        'Service Name': item.name,
        'SKU/Service Code': item.sku,
        'Category': item.category,
        'Unit Booking Cost ($)': item.price,
        'Bookings Count': item.quantitySold,
        'Total Billings ($)': item.totalRevenue,
        'Customer Satisfaction': item.rating,
        'Availability Status': item.stockStatus === 'Out of Stock' ? 'Unavailable' : 'Available'
      }));
    }

    if (reportType === 'retention') {
      const loyal = getLoyalClients();
      return loyal.map(item => ({
        'Client Name': item.name,
        'Email Address': item.email,
        'Phone Number': item.phone,
        'Total Bookings': item.totalBookings,
        'Total Spent ($)': item.totalSpent,
        'Last Active Date': item.lastBookingDate,
        'Retention Score (%)': item.retentionScore
      }));
    }

    return [];
  }, [generated, reportType, dateRange, dateFrom, dateTo, isServices]);

  const handleGenerate = () => {
    setLoading(true);
    setGenerated(false);
    setTimeout(() => {
      setGenerated(true);
      setLoading(false);
      toast.success('Report data generated successfully. Preview is available below.');
    }, 800);
  };

  const handleDownload = () => {
    if (reportData.length === 0) {
      toast.error('Please generate report data first.');
      return;
    }

    const reportTitle = `${reportType.toUpperCase()}_REPORT_${new Date().toISOString().split('T')[0]}`;

    if (format === 'csv') {
      const csv = Papa.unparse(reportData);
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `${reportTitle}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success('CSV Report Downloaded.');
    } 
    else if (format === 'xlsx') {
      const worksheet = XLSX.utils.json_to_sheet(reportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Report Summary');
      XLSX.writeFile(workbook, `${reportTitle}.xlsx`);
      toast.success('Excel Report Downloaded.');
    } 
    else if (format === 'pdf') {
      const doc = new jsPDF();
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(20);
      doc.setTextColor(30, 41, 59);
      doc.text(`${reportType.toUpperCase()} REPORT SUMMARY`, 14, 20);
      
      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated by: ${currentUser?.fullName || 'Seller Dashboard'}`, 14, 28);
      doc.text(`Date Range: ${dateRange === 'custom' ? `${dateFrom} to ${dateTo}` : dateRange}`, 14, 34);
      doc.text(`Exported On: ${new Date().toLocaleDateString()}`, 14, 40);
      
      doc.setDrawColor(226, 232, 240);
      doc.line(14, 45, 196, 45);

      // Simple Table layout
      doc.setFont('Helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      
      const keys = Object.keys(reportData[0]);
      // Print headers
      let y = 55;
      const colWidth = 180 / keys.length;
      keys.forEach((key, index) => {
        // truncate if long
        const txt = key.length > 18 ? key.slice(0, 15) + '..' : key;
        doc.text(txt, 14 + index * colWidth, y);
      });

      doc.setDrawColor(241, 245, 249);
      doc.line(14, y + 2, 196, y + 2);

      doc.setFont('Helvetica', 'normal');
      doc.setFontSize(8);
      doc.setTextColor(51, 65, 85);
      
      reportData.slice(0, 25).forEach((row: any, rIdx) => {
        y += 7;
        // Check page overflow
        if (y > 280) {
          doc.addPage();
          y = 20;
        }
        keys.forEach((key, cIdx) => {
          const val = String(row[key]);
          const txt = val.length > 20 ? val.slice(0, 18) + '..' : val;
          doc.text(txt, 14 + cIdx * colWidth, y);
        });
      });

      doc.save(`${reportTitle}.pdf`);
      toast.success('PDF Report Downloaded (Preview limits to first 25 rows).');
    }
  };

  const columns = useMemo(() => {
    if (reportData.length === 0) return [];
    return Object.keys(reportData[0]).map(key => ({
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
        badgeText="Exports & Auditing"
        badgeIcon={<FileSpreadsheet className="h-3.5 w-3.5" />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Configuration Panel */}
        <Card className="lg:col-span-1 shadow-md">
          <CardHeader className="bg-slate-50/50 border-b">
            <CardTitle>Report Configurations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            {/* Report Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Report Type</label>
              <select
                value={reportType}
                onChange={(e) => {
                  setReportType(e.target.value as ReportType);
                  setGenerated(false);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs outline-none focus:border-slate-400 focus:bg-white"
              >
                <option value="sales">Sales & Revenue Report</option>
                {isServices ? (
                  <option value="services">Service Booking Analysis</option>
                ) : (
                  <option value="inventory">Inventory Health & Movement</option>
                )}
                <option value="retention">Customer Retention Cohort</option>
              </select>
            </div>

            {/* Date Range Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Date Range</label>
              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value as DateRange);
                  setGenerated(false);
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-xs outline-none focus:border-slate-400 focus:bg-white"
              >
                <option value="7d">Last 7 Days</option>
                <option value="30d">Last 30 Days</option>
                <option value="90d">Last 90 Days</option>
                <option value="custom">Custom Date Range</option>
              </select>
            </div>

            {/* Custom Dates */}
            {dateRange === 'custom' && (
              <div className="grid grid-cols-2 gap-3 animate-in slide-in-from-top-2 duration-300">
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500">From</label>
                  <input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => {
                      setDateFrom(e.target.value);
                      setGenerated(false);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-2.5 text-xs outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-semibold text-slate-500">To</label>
                  <input
                    type="date"
                    value={dateTo}
                    onChange={(e) => {
                      setDateTo(e.target.value);
                      setGenerated(false);
                    }}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-2.5 text-xs outline-none"
                  />
                </div>
              </div>
            )}

            {/* Export Format */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">Export File Format</label>
              <div className="grid grid-cols-3 gap-2">
                {(['csv', 'xlsx', 'pdf'] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => setFormat(f)}
                    className={`py-2 border rounded-xl text-xs font-medium uppercase transition ${
                      format === f
                        ? 'bg-slate-950 border-slate-950 text-white shadow-sm'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2">
              <Button
                onClick={handleGenerate}
                disabled={loading}
                className="w-full rounded-xl py-3 text-xs font-semibold justify-center gap-2"
              >
                <Play className="w-3.5 h-3.5" />
                {loading ? 'Compiling Report...' : 'Compile & Preview Data'}
              </Button>

              {generated && (
                <button
                  onClick={handleDownload}
                  className="w-full flex items-center justify-center gap-2 rounded-xl border border-emerald-300 bg-emerald-500 hover:bg-emerald-600 text-white py-2.5 text-xs font-semibold shadow-md transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download Export File
                </button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Data Preview Panel */}
        <Card className="lg:col-span-2 shadow-md">
          <CardHeader className="flex flex-row items-center justify-between pb-4 border-b">
            <div>
              <CardTitle>Data Preview Panel</CardTitle>
              <p className="text-xs text-slate-500 mt-1">Live data sample matching selected criteria prior to document download.</p>
            </div>
          </CardHeader>
          <CardContent className="pt-5 min-h-[300px] flex flex-col justify-center">
            {generated ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 p-3 rounded-xl">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>Found {reportData.length} records. Displaying generated preview below:</span>
                </div>
                <div className="max-h-[320px] overflow-y-auto">
                  <DataTable
                    columns={columns}
                    data={reportData.map((item, idx) => ({ ...item, id: idx }))}
                    pagination={{
                      page: 1,
                      limit: 6,
                      total: reportData.length
                    }}
                    onPageChange={() => {}}
                  />
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 space-y-3">
                <FileText className="w-12 h-12 mx-auto stroke-1" />
                <p className="text-sm font-medium">No Report Compiled Yet</p>
                <p className="text-xs max-w-md mx-auto">Configure report types and date criteria on the configuration panel, then click "Compile & Preview Data" to preview and export files.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ReportsPage;
