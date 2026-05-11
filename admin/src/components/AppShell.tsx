"use client";

import { useState } from 'react';
import Sidebar from './Sidebar';
import { Menu, Bell, Search } from 'lucide-react';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-[#0f172a] selection:bg-indigo-500 selection:text-white">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-sm transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      
      <main className="flex-1 flex flex-col overflow-y-auto w-full lg:w-auto relative scroll-smooth">
        <header className="h-14 border-b border-slate-800/60 bg-[#0f172a]/80 backdrop-blur-md sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 lg:px-8 transition-all">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setSidebarOpen(true)}
              className="p-1.5 -ml-1.5 text-slate-400 hover:text-white lg:hidden rounded-lg hover:bg-slate-800/80 transition-colors"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-base sm:text-lg font-semibold tracking-tight text-slate-100">King Dashboard</h1>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800/80 transition-colors hidden sm:flex items-center justify-center">
              <Search className="w-4 h-4" />
            </button>
            <button className="p-1.5 text-slate-400 hover:text-white rounded-full hover:bg-slate-800/80 transition-colors relative flex items-center justify-center">
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-1.5 h-1.5 bg-rose-500 rounded-full border border-[#0f172a]"></span>
            </button>
            <div className="ml-1 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-xs font-bold shadow-md shadow-indigo-500/20 cursor-pointer ring-2 ring-transparent hover:ring-indigo-500/50 transition-all text-white">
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
