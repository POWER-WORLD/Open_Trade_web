"use client";

import { useState } from 'react';
import { 
  Settings, Shield, Server, Key, Bell, Save, 
  CheckCircle, Database, Lock 
} from 'lucide-react';

export default function SettingsPage() {
  const [saved, setSaved] = useState(false);
  const [formData, setFormData] = useState({
    adminTitle: 'OpenTrade Super Admin',
    apiTimeout: '5000',
    secretKey: 'workforce-control-secret-key-2024',
    logLevel: 'info',
    maintenanceMode: false,
    emailNotifications: true,
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-zinc-900 flex items-center gap-2">
          <Settings className="w-7 h-7 text-zinc-900" />
          Admin System Settings
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Configure admin gateway behavior, security credentials, and system parameters.
        </p>
      </div>

      {saved && (
        <div className="flex items-center gap-3 rounded-2xl border border-zinc-300 bg-zinc-100 px-4 py-3 text-sm text-zinc-900 font-semibold shadow-2xs">
          <CheckCircle className="h-4 w-4 text-zinc-900" />
          <span>Settings saved successfully!</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs space-y-4">
          <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Server className="w-5 h-5 text-zinc-700" />
            Gateway & Backend Proxy Settings
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1">Admin Panel Title</label>
              <input
                type="text"
                value={formData.adminTitle}
                onChange={(e) => setFormData({ ...formData, adminTitle: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 px-3.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1">API Timeout (ms)</label>
              <input
                type="number"
                value={formData.apiTimeout}
                onChange={(e) => setFormData({ ...formData, apiTimeout: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 px-3.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-xs space-y-4">
          <h3 className="text-lg font-bold text-zinc-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-zinc-700" />
            Security & Authentication
          </h3>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 mb-1">Admin Secret Header Key</label>
            <div className="relative">
              <input
                type="password"
                value={formData.secretKey}
                onChange={(e) => setFormData({ ...formData, secretKey: e.target.value })}
                className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 px-3.5 text-sm text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-900 font-mono"
              />
              <Key className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            </div>
          </div>
          <div className="flex items-center justify-between pt-2">
            <div>
              <p className="text-sm font-semibold text-zinc-900">System Maintenance Mode</p>
              <p className="text-xs text-zinc-500">Temporarily restrict admin panel write operations</p>
            </div>
            <input
              type="checkbox"
              checked={formData.maintenanceMode}
              onChange={(e) => setFormData({ ...formData, maintenanceMode: e.target.checked })}
              className="w-5 h-5 rounded border-zinc-300 bg-white text-zinc-900 focus:ring-zinc-900 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="flex items-center gap-2 rounded-xl bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-black transition-colors shadow-sm"
          >
            <Save className="w-4 h-4" />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}
