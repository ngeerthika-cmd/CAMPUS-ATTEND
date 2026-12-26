import React from 'react';
import { Users, UserCheck, UserX, Percent } from 'lucide-react';
import { AttendanceStats } from '../types';

interface StatsCardsProps {
  stats: AttendanceStats;
}

export const StatsCards: React.FC<StatsCardsProps> = ({ stats }) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* Total Students */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Total Students</span>
          <Users className="w-4 h-4 text-slate-400" />
        </div>
        <div className="text-2xl font-bold text-white font-mono tabular-nums">
          {stats.totalStudents}
        </div>
      </div>

      {/* Present Today */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Present Today</span>
          <UserCheck className="w-4 h-4 text-emerald-400" />
        </div>
        <div className="text-2xl font-bold text-emerald-400 font-mono tabular-nums">
          {stats.presentCount}
        </div>
      </div>

      {/* Absent */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Absent Today</span>
          <UserX className="w-4 h-4 text-rose-400" />
        </div>
        <div className="text-2xl font-bold text-rose-400 font-mono tabular-nums">
          {stats.absentCount}
        </div>
      </div>

      {/* Percentage */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="text-xs font-semibold uppercase tracking-wider">Attendance Rate</span>
          <Percent className="w-4 h-4 text-sky-400" />
        </div>
        <div className="text-2xl font-bold text-sky-400 font-mono tabular-nums">
          {stats.percentage}%
        </div>
      </div>
    </div>
  );
};
