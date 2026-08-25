"use client";

import { useState } from 'react';
import Sidebar from './Sidebar';
import { Menu, Bell, Search } from 'lucide-react';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-50 selection:bg-zinc-900 selection:text-white">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/40 z-40 lg:hidden backdrop-blur-xs transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <main className="flex-1 flex flex-col overflow-y-auto w-full lg:w-auto relative scroll-smooth">
        <header className="h-14 border-b border-zinc-200 bg-white/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8 transition-all shadow-2xs">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 -ml-1.5 text-zinc-600 hover:text-zinc-900 lg:hidden rounded-lg hover:bg-zinc-100 transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base sm:text-lg font-bold tracking-tight text-zinc-900">Admin Control Center</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors hidden sm:flex items-center justify-center">
              <Search className="w-4 h-4" />
            </button>
            <button className="p-1.5 text-zinc-500 hover:text-zinc-900 rounded-full hover:bg-zinc-100 transition-colors relative flex items-center justify-center">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-zinc-900 rounded-full border border-white"></span>
            </button>
            <div className="ml-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-zinc-900 flex items-center justify-center text-xs font-bold shadow-sm cursor-pointer ring-2 ring-zinc-200 hover:ring-zinc-400 transition-all text-white">
              KA
            </div>
          </div>
        </header>
        <div className="p-4 sm:p-5 lg:p-6 w-full max-w-full mx-auto">
          <div className="max-w-[1600px] mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
