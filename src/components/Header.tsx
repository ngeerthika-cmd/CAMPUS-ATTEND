import React from 'react';
import { ScanLine, ClipboardList, UserPlus } from 'lucide-react';
import { Student } from '../types';

interface HeaderProps {
  activeTab: 'auth' | 'scanner' | 'records';
  setActiveTab: (tab: 'auth' | 'scanner' | 'records') => void;
  activeStudent: Student | null;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  activeStudent,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-950">
            <ScanLine className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-extrabold text-white tracking-tight whitespace-nowrap">
              CampusAttend
            </h1>
            <p className="text-[10px] text-emerald-400 font-medium -mt-0.5">
              Smart QR &amp; Barcode Attendance System
            </p>
          </div>
        </div>

        {/* 3 Main Pages Navigation Links */}
        <nav className="flex items-center gap-1.5 sm:gap-2">
          {/* Page 1: Register / Login */}
          <button
            onClick={() => setActiveTab('auth')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
              activeTab === 'auth'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>1. Register / Login</span>
          </button>

          {/* Page 2: Scanner */}
          <button
            onClick={() => setActiveTab('scanner')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
              activeTab === 'scanner'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <ScanLine className="w-4 h-4" />
            <span>2. ID Scanner</span>
          </button>

          {/* Page 3: Records */}
          <button
            onClick={() => setActiveTab('records')}
            className={`flex items-center gap-2 px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap ${
              activeTab === 'records'
                ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-sm'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <ClipboardList className="w-4 h-4" />
            <span>3. Records</span>
          </button>
        </nav>

        {/* Active Student status indicator if logged in */}
        {activeStudent && (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-slate-950 border border-slate-800 rounded-xl">
            <img
              src={activeStudent.photoUrl}
              alt={activeStudent.nameEn}
              referrerPolicy="no-referrer"
              className="w-6 h-6 rounded-lg object-cover border border-emerald-500/50"
            />
            <span className="text-xs font-bold text-white font-mono">
              {activeStudent.rollNo}
            </span>
          </div>
        )}
      </div>
    </header>
  );
};
