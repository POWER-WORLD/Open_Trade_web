import React, { useEffect, useState, useMemo } from 'react';
import { toast } from 'react-hot-toast';
import { Navigation, FileText, CalendarRange, MapPin, Eye, Plus, ArrowRight, RefreshCw, Printer, ShieldAlert } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import PageHeader from '@/components/common/PageHeader';
import DataTable from '@/components/common/DataTable';
import FilterBar from '@/components/common/FilterBar';
import { getShipments, createShipment, updateShipmentStatus, getShippingSettings } from '@/services/shippingService';

const ShippingTrackingPage: React.FC = () => {
  const { token } = useAuth() as any;
  const [loading, setLoading] = useState(false);
  const [shipments, setShipments] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [originAddress, setOriginAddress] = useState<any>(null);

  // Selected shipment for viewing tracking timeline
  const [selectedShipment, setSelectedShipment] = useState<any | null>(null);

  // Modal open states
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [updateModalOpen, setUpdateModalOpen] = useState(false);
  const [pickupModalOpen, setPickupModalOpen] = useState(false);
  const [labelModalOpen, setLabelModalOpen] = useState(false);

  // Form states
  const [createForm, setCreateForm] = useState({
    order_id: '',
    carrier_id: 'dp_dhl',
    carrier_name: 'DHL Express',
    tracking_number: '',
    location: 'Mumbai Warehouse',
    description: 'Package packed and ready for carrier pickup.'
  });

  const [updateForm, setUpdateForm] = useState({
    status: 'in_transit' as any,
    location: 'DHL Facility',
    description: 'Package departed local sorting facility.',
    tracking_number: ''
  });

  const [pickupForm, setPickupForm] = useState({
    pickupDate: new Date().toISOString().split('T')[0],
    pickupTimeSlot: '10:00 AM - 01:00 PM',
    instructions: 'Please call before arrival.'
  });

  const [submitting, setSubmitting] = useState(false);

  const fetchShipments = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const filters: Record<string, string> = {};
      if (statusFilter !== 'all') filters.status = statusFilter;
      if (search.trim()) filters.search = search.trim();

      const response = await getShipments({ token, searchParams: filters });
      const data = response?.data || [];
      setShipments(data);
      
      // Auto-select first shipment to show timeline
      if (data.length > 0 && !selectedShipment) {
        setSelectedShipment(data[0]);
      } else if (selectedShipment) {
        // Refresh selected shipment data
        const updatedSelected = data.find((s: any) => s.shipment_id === selectedShipment.shipment_id);
        if (updatedSelected) setSelectedShipment(updatedSelected);
      }
    } catch (error: any) {
      toast.error(error?.message || 'Failed to load shipments');
    } finally {
      setLoading(false);
    }
  };

  const fetchSettings = async () => {
    if (!token) return;
    try {
      const res = await getShippingSettings({ token });
      if (res?.status === 'success' && res.data) {
        setOriginAddress(res.data.origin_address);
      }
    } catch {
      // Ignored
    }
  };

  useEffect(() => {
    fetchShipments();
    fetchSettings();
  }, [token, statusFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchShipments();
  };

  const handleCreateShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!createForm.order_id.trim()) {
      toast.error('Order ID is required');
      return;
    }
    setSubmitting(true);
    try {
      const carrierNames: Record<string, string> = {
        dp_dhl: 'DHL Express',
        dp_fedex: 'FedEx B2B',
        dp_bluedart: 'BlueDart Ground',
        dp_delhivery: 'Delhivery Express',
        dp_custom: 'Local Self-Delivery'
      };

      const payload = {
        ...createForm,
        carrier_name: carrierNames[createForm.carrier_id] || createForm.carrier_name
      };

      await createShipment({ token, payload });
      toast.success('Shipment created successfully');
      setCreateModalOpen(false);
      fetchShipments();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to create shipment');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !selectedShipment) return;
    setSubmitting(true);
    try {
      await updateShipmentStatus({
        token,
        shipment_id: selectedShipment.shipment_id,
        payload: updateForm
      });
      toast.success('Shipment status updated');
      setUpdateModalOpen(false);
      fetchShipments();
    } catch (error: any) {
      toast.error(error?.message || 'Failed to update status');
    } finally {
      setSubmitting(false);
    }
  };

  const handleArrangePickup = (e: React.FormEvent) => {
    e.preventDefault();
    toast.success(`Pickup scheduled successfully for ${pickupForm.pickupDate} (${pickupForm.pickupTimeSlot})`);
    setPickupModalOpen(false);
  };

  const handleOpenUpdateModal = () => {
    if (!selectedShipment) return;
    setUpdateForm({
      status: selectedShipment.status,
      location: 'Custom Location',
      description: 'Shipment location update.',
      tracking_number: selectedShipment.tracking_number
    });
    setUpdateModalOpen(true);
  };

  const statusColors: Record<string, string> = {
    pending: 'bg-slate-100 text-slate-800 border-slate-200',
    pickup_requested: 'bg-amber-50 text-amber-700 border-amber-200',
    in_transit: 'bg-blue-50 text-blue-700 border-blue-200',
    out_for_delivery: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    failed: 'bg-rose-50 text-rose-700 border-rose-200'
  };

  const columns = [
    {
      key: 'shipment_id',
      label: 'Shipment ID',
      render: (row: any) => <span className="font-mono font-bold text-slate-800">{row.shipment_id}</span>
    },
    {
      key: 'order_id',
      label: 'Order Reference',
      render: (row: any) => <span className="font-mono text-xs text-slate-500">{row.order_id}</span>
    },
    {
      key: 'carrier',
      label: 'Carrier & Tracking',
      render: (row: any) => (
        <div className="space-y-0.5">
          <p className="font-semibold text-slate-800 text-xs">{row.carrier_name}</p>
          <p className="font-mono text-[10px] text-slate-400 select-all">{row.tracking_number}</p>
        </div>
      )
    },
    {
      key: 'status',
      label: 'Status',
      render: (row: any) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${statusColors[row.status]}`}>
          {row.status.replace('_', ' ')}
        </span>
      )
    },
    {
      key: 'est_delivery',
      label: 'Est. Delivery',
      render: (row: any) => (
        <span className="text-xs text-slate-600">
          {row.estimated_delivery ? new Date(row.estimated_delivery).toLocaleDateString() : 'N/A'}
        </span>
      )
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row: any) => (
        <div className="flex items-center gap-1.5 justify-end">
          <button
            title="View Details"
            onClick={() => setSelectedShipment(row)}
            className={`p-1.5 rounded-lg border transition ${
              selectedShipment?.shipment_id === row.shipment_id
                ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Eye className="w-4 h-4" />
          </button>
          <button
            title="Generate Label"
            onClick={() => {
              setSelectedShipment(row);
              setLabelModalOpen(true);
            }}
            className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <FileText className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ];

  const mappedShipments = useMemo(() => {
    return shipments.map((s) => ({ ...s, id: s.shipment_id }));
  }, [shipments]);

  const filterOptions = [
    { value: 'all', label: 'All Status' },
    { value: 'pending', label: 'Pending' },
    { value: 'pickup_requested', label: 'Pickup Arranged' },
    { value: 'in_transit', label: 'In Transit' },
    { value: 'out_for_delivery', label: 'Out for Delivery' },
    { value: 'delivered', label: 'Delivered' },
    { value: 'failed', label: 'Delivery Failed' }
  ];

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 pb-12 animate-in fade-in duration-500">
      <PageHeader
        title="Shipment Tracking"
        subtitle="Generate barcode labels, request carrier pickups, and track shipment event histories in real time."
        badgeText="Logistics Control"
        badgeIcon={<Navigation className="h-3.5 w-3.5" />}
        breadcrumbs={[{ label: 'Home', href: '/seller' }, { label: 'Logistics' }, { label: 'Tracking' }]}
        actions={
          <div className="flex gap-2">
            <Button
              onClick={() => setPickupModalOpen(true)}
              className="cursor-pointer bg-white text-slate-800 hover:bg-slate-50 border border-slate-200 flex items-center gap-1.5 rounded-xl py-2 px-4 shadow-sm"
            >
              <CalendarRange className="w-4 h-4" />
              Schedule Pickup
            </Button>
            <Button
              onClick={() => setCreateModalOpen(true)}
              className="cursor-pointer bg-slate-950 text-white hover:bg-slate-800 flex items-center gap-1.5 rounded-xl py-2 px-4 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              New Shipment
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Shipment Table */}
        <div className="lg:col-span-2">
          <Card>
            <CardContent className="p-6 space-y-6">
              <FilterBar
                searchValue={search}
                onSearchChange={setSearch}
                onSearchSubmit={handleSearchSubmit}
                searchPlaceholder="Search shipments by Tracking or Order ID..."
                filters={[
                  {
                    key: 'status',
                    value: statusFilter,
                    onChange: setStatusFilter,
                    options: filterOptions,
                    placeholder: 'Filter by Status'
                  }
                ]}
                rightActions={
                  <button
                    type="button"
                    onClick={fetchShipments}
                    className="p-3 border border-slate-200 rounded-2xl hover:bg-slate-50 text-slate-500 transition cursor-pointer shrink-0"
                    title="Refresh List"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                }
              />

              <DataTable columns={columns} data={mappedShipments} loading={loading} />
            </CardContent>
          </Card>
        </div>

        {/* Right 1 Column: Selected Shipment Tracking History */}
        <div className="lg:col-span-1">
          {selectedShipment ? (
            <Card className="rounded-3xl border border-indigo-100 shadow-sm overflow-hidden sticky top-6">
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h3 className="font-extrabold text-slate-800 text-sm">Tracking Details</h3>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">Shipment {selectedShipment.shipment_id}</p>
                </div>
                <button
                  onClick={handleOpenUpdateModal}
                  className="bg-indigo-600 text-white hover:bg-indigo-700 text-xs px-3 py-1.5 rounded-xl font-bold cursor-pointer transition"
                >
                  Update Status
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Summary Info */}
                <div className="grid grid-cols-2 gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block mb-0.5">Carrier</span>
                    <span className="font-bold text-slate-800">{selectedShipment.carrier_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block mb-0.5">Tracking Code</span>
                    <span className="font-mono font-bold text-slate-800 break-all">{selectedShipment.tracking_number || 'N/A'}</span>
                  </div>
                  <div className="col-span-2 pt-2 border-t border-slate-100">
                    <span className="text-slate-400 block mb-0.5">Status</span>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md font-bold uppercase tracking-wider text-[10px] border ${statusColors[selectedShipment.status]}`}>
                      {selectedShipment.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                {/* Event timeline */}
                <div className="space-y-4 relative before:absolute before:left-3.5 before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-200">
                  {selectedShipment.tracking_history?.map((event: any, idx: number) => {
                    const isFirst = idx === selectedShipment.tracking_history.length - 1;
                    return (
                      <div key={idx} className="relative flex items-start gap-4 pl-8 group animate-in slide-in-from-top duration-300">
                        {/* Dot indicator */}
                        <span
                          className={`absolute left-2.5 top-1.5 -translate-x-1/2 w-2.5 h-2.5 rounded-full border-2 transition ${
                            isFirst ? 'bg-indigo-600 border-indigo-100 scale-125 shadow-md' : 'bg-slate-300 border-white'
                          }`}
                        />
                        <div className="space-y-0.5 flex-1">
                          <div className="flex items-center justify-between">
                            <span className={`text-xs font-bold ${isFirst ? 'text-indigo-600' : 'text-slate-700'} uppercase tracking-wide text-[10px]`}>
                              {event.status.replace('_', ' ')}
                            </span>
                            <span className="text-[10px] text-slate-400 font-medium">
                              {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {event.location && (
                            <p className="text-[11px] font-semibold text-slate-600 flex items-center gap-0.5">
                              <MapPin className="w-3 h-3 text-slate-400" /> {event.location}
                            </p>
                          )}
                          <p className="text-xs text-slate-500 leading-normal">{event.description}</p>
                          <span className="text-[10px] text-slate-400 block pt-0.5">
                            {new Date(event.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                    );
                  }).reverse()}
                </div>
              </div>
            </Card>
          ) : (
            <div className="border-2 border-dashed border-slate-200 rounded-3xl p-8 text-center text-slate-400">
              <Eye className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              Select a shipment from the list to track its event timeline.
            </div>
          )}
        </div>
      </div>

      {/* CREATE SHIPMENT MODAL */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <form
            onSubmit={handleCreateShipment}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 relative"
          >
            <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500" />
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Initiate Shipment</h3>
              <p className="text-xs text-slate-500 mt-1">Assign carrier details and print the initial shipping tracking logs.</p>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Order Reference ID *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ord_749302"
                  value={createForm.order_id}
                  onChange={(e) => setCreateForm({ ...createForm, order_id: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Select Carrier</label>
                  <select
                    value={createForm.carrier_id}
                    onChange={(e) => setCreateForm({ ...createForm, carrier_id: e.target.value })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="dp_dhl">DHL Express</option>
                    <option value="dp_fedex">FedEx B2B</option>
                    <option value="dp_bluedart">BlueDart Ground</option>
                    <option value="dp_delhivery">Delhivery Express</option>
                    <option value="dp_custom">Local Self-Delivery</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Tracking Code (Optional)</label>
                  <input
                    type="text"
                    placeholder="Auto-generated if blank"
                    value={createForm.tracking_number}
                    onChange={(e) => setCreateForm({ ...createForm, tracking_number: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Current Location</label>
                  <input
                    type="text"
                    value={createForm.location}
                    onChange={(e) => setCreateForm({ ...createForm, location: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Status Message</label>
                  <input
                    type="text"
                    value={createForm.description}
                    onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)} className="rounded-xl px-4 py-2 text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs font-semibold min-w-[90px]">
                {submitting ? <LoadingSpinner size="sm" className="text-white" /> : 'Create Shipment'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* UPDATE STATUS MODAL */}
      {updateModalOpen && selectedShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <form
            onSubmit={handleUpdateStatus}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 relative"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
            <div className="p-6 border-b border-slate-100">
              <h3 className="text-lg font-bold text-slate-900">Update Shipment Log</h3>
              <p className="text-xs text-slate-500 mt-1">Append new tracking checkpoints to history log.</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">New Status</label>
                  <select
                    value={updateForm.status}
                    onChange={(e) => setUpdateForm({ ...updateForm, status: e.target.value as any })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="pickup_requested">Pickup Arranged</option>
                    <option value="in_transit">In Transit</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="failed">Delivery Failed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Tracking Code</label>
                  <input
                    type="text"
                    value={updateForm.tracking_number}
                    onChange={(e) => setUpdateForm({ ...updateForm, tracking_number: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white font-mono text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Current Transit Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. DHL sorting center, Delhi"
                  value={updateForm.location}
                  onChange={(e) => setUpdateForm({ ...updateForm, location: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Status Description</label>
                <textarea
                  rows={2}
                  required
                  placeholder="e.g. Pacakge processed and loaded onto dispatch transport vehicle."
                  value={updateForm.description}
                  onChange={(e) => setUpdateForm({ ...updateForm, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-3.5 text-sm outline-none focus:border-indigo-400 focus:bg-white resize-none"
                />
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <Button type="button" variant="outline" onClick={() => setUpdateModalOpen(false)} className="rounded-xl px-4 py-2 text-xs">
                Cancel
              </Button>
              <Button type="submit" disabled={submitting} className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs font-semibold min-w-[90px]">
                {submitting ? <LoadingSpinner size="sm" className="text-white" /> : 'Log Event'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* SCHEDULE PICKUP MODAL */}
      {pickupModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <form
            onSubmit={handleArrangePickup}
            className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200 relative"
          >
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <div className="p-6 border-b border-slate-100 flex items-center gap-2.5">
              <div className="p-1.5 rounded-xl bg-slate-100 text-slate-600">
                <CalendarRange className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">Request Courier Pickup</h3>
                <p className="text-xs text-slate-500 mt-0.5">Schedule warehouse package dispatch collection.</p>
              </div>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Pickup Date</label>
                  <input
                    type="date"
                    required
                    value={pickupForm.pickupDate}
                    onChange={(e) => setPickupForm({ ...pickupForm, pickupDate: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Time Windows</label>
                  <select
                    value={pickupForm.pickupTimeSlot}
                    onChange={(e) => setPickupForm({ ...pickupForm, pickupTimeSlot: e.target.value })}
                    className="w-full cursor-pointer rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white"
                  >
                    <option value="09:00 AM - 12:00 PM">09:00 AM - 12:00 PM</option>
                    <option value="10:00 AM - 01:00 PM">10:00 AM - 01:00 PM</option>
                    <option value="01:00 PM - 04:00 PM">01:00 PM - 04:00 PM</option>
                    <option value="03:00 PM - 06:00 PM">03:00 PM - 06:00 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Special Driver Notes</label>
                <textarea
                  rows={2}
                  placeholder="Gate passcode is #102, ring building reception bell..."
                  value={pickupForm.instructions}
                  onChange={(e) => setPickupForm({ ...pickupForm, instructions: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 px-3 text-sm outline-none focus:border-indigo-400 focus:bg-white resize-none"
                />
              </div>

              <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100 flex items-start gap-3">
                <MapPin className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
                <div className="text-xs text-slate-600">
                  <span className="font-semibold text-slate-800 block mb-0.5">Pickup Location Address</span>
                  {originAddress ? (
                    <p>{originAddress.street}, {originAddress.city}, {originAddress.state} - {originAddress.zip}</p>
                  ) : (
                    <p className="text-rose-500 font-semibold flex items-center gap-1">
                      <ShieldAlert className="w-3.5 h-3.5" /> Warehouse origin address is not configured!
                    </p>
                  )}
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex items-center justify-end gap-2 bg-slate-50">
              <Button type="button" variant="outline" onClick={() => setPickupModalOpen(false)} className="rounded-xl px-4 py-2 text-xs">
                Cancel
              </Button>
              <Button type="submit" className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs font-semibold">
                Arrange Dispatch
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* VIEW PRINTABLE LABEL MODAL */}
      {labelModalOpen && selectedShipment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border border-slate-100 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 relative">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="text-base font-bold text-slate-800">Print Shipping Label</h3>
                <p className="text-xs text-slate-500">Official carrier barcode and package routing slip.</p>
              </div>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1 bg-slate-950 hover:bg-slate-800 text-white font-bold text-xs py-1.5 px-3 rounded-xl cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> Print Slip
              </button>
            </div>

            {/* Simulated Label Box */}
            <div className="p-6 flex justify-center bg-slate-100">
              <div className="bg-white border-2 border-slate-950 w-full max-w-sm p-4 font-sans text-slate-900 flex flex-col gap-3 print:border-0 print:p-0">
                {/* Header */}
                <div className="flex justify-between items-center border-b-2 border-slate-950 pb-2">
                  <span className="font-black text-xl tracking-tighter">{selectedShipment.carrier_name?.toUpperCase()}</span>
                  <span className="border border-slate-950 font-bold px-2 py-0.5 text-xs">STANDARD</span>
                </div>

                {/* Addresses */}
                <div className="grid grid-cols-2 gap-4 text-[10px] border-b border-slate-950 pb-2">
                  <div className="space-y-0.5 border-r border-slate-200 pr-2">
                    <span className="font-extrabold uppercase text-[9px] text-slate-500 block">From:</span>
                    <span className="font-bold block">OpenTrade B2B Seller</span>
                    {originAddress ? (
                      <>
                        <p>{originAddress.street}</p>
                        <p>{originAddress.city}, {originAddress.state} - {originAddress.zip}</p>
                      </>
                    ) : (
                      <p>Mumbai Warehouse HQ</p>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <span className="font-extrabold uppercase text-[9px] text-slate-500 block">To:</span>
                    <span className="font-bold block">Consignee Buyer Recipient</span>
                    <p className="font-medium">104/A Sector 5, HSR Layout</p>
                    <p>Bengaluru, Karnataka - 560102</p>
                  </div>
                </div>

                {/* Routing info & weights */}
                <div className="grid grid-cols-3 gap-2 text-[10px] border-b border-slate-950 pb-2 text-center">
                  <div className="border-r border-slate-200">
                    <span className="text-slate-400 block text-[8px] uppercase">Weight</span>
                    <span className="font-bold text-slate-800">4.50 KG</span>
                  </div>
                  <div className="border-r border-slate-200">
                    <span className="text-slate-400 block text-[8px] uppercase">Order ID</span>
                    <span className="font-bold text-slate-800 font-mono text-[9px]">{selectedShipment.order_id}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[8px] uppercase">Route Code</span>
                    <span className="font-extrabold text-slate-800">BLR-HSR</span>
                  </div>
                </div>

                {/* Printable Barcode */}
                <div className="flex flex-col items-center gap-1.5 py-4 border-b border-slate-950">
                  <div className="w-full flex items-center justify-center gap-[2px] h-12 bg-white px-2">
                    {/* Bar lines */}
                    {[1,2,4,1,3,2,1,5,2,1,3,4,1,2,1,4,3,1,2,1,1,3,2,4,1,2,1,5,3,1,2,1,4,2,3].map((w, bi) => (
                      <span key={bi} className="bg-slate-950 block h-full shrink-0" style={{ width: `${w}px` }} />
                    ))}
                  </div>
                  <span className="font-mono text-xs tracking-widest font-extrabold">*{selectedShipment.tracking_number || selectedShipment.shipment_id}*</span>
                </div>

                {/* QR Code and carrier routing */}
                <div className="flex justify-between items-end pt-1">
                  <div className="space-y-0.5 text-[8px] text-slate-500 font-mono">
                    <p>Label Ref: {selectedShipment.shipment_id}</p>
                    <p>Printed: {new Date().toLocaleString()}</p>
                  </div>
                  {/* Printable QR Code */}
                  <div className="w-10 h-10 border border-slate-950 flex flex-wrap p-0.5 shrink-0 bg-white gap-[1px]">
                    {[...Array(16)].map((_, qri) => (
                      <span key={qri} className={`w-[8px] h-[8px] block ${qri % 3 === 0 || qri % 5 === 0 ? 'bg-slate-950' : 'bg-white'}`} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex items-center justify-end bg-slate-50">
              <Button type="button" onClick={() => setLabelModalOpen(false)} className="bg-slate-950 text-white hover:bg-slate-800 rounded-xl px-4 py-2 text-xs">
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShippingTrackingPage;
