import React, { useState } from 'react';
import {
  Search,
  Download,
  CheckCircle2,
  XCircle,
  Calendar,
} from 'lucide-react';
import { AttendanceRecord, Student } from '../types';
import { generateAttendanceCsv, formatDisplayDate } from '../utils/attendance';

interface AttendanceTableProps {
  students: Student[];
  records: AttendanceRecord[];
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  onToggleStatus?: (studentId: string, currentStatus: 'PRESENT' | 'ABSENT') => void;
  onClearDateRecords?: (date: string) => void;
  isTamil?: boolean;
}

export const AttendanceTable: React.FC<AttendanceTableProps> = ({
  students,
  records,
  selectedDate,
  setSelectedDate,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT'>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');

  const departments = Array.from(new Set(students.map((s) => s.department)));

  const studentRows = students.map((student) => {
    const record = records.find(
      (r) => r.studentId === student.id && r.date === selectedDate
    );
    const isPresent = record?.status === 'PRESENT';
    return {
      student,
      record,
      status: isPresent ? ('PRESENT' as const) : ('ABSENT' as const),
      date: selectedDate,
      checkInTime: record?.time || '-',
      scanCount: record?.scanCount || 0,
    };
  });

  const filteredRows = studentRows.filter(({ student, status }) => {
    if (statusFilter !== 'ALL' && status !== statusFilter) return false;
    if (deptFilter !== 'ALL' && student.department !== deptFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = (student.nameEn || student.name).toLowerCase().includes(q);
      const matchRoll = student.rollNo.toLowerCase().includes(q);
      return matchName || matchRoll;
    }
    return true;
  });

  const handleDownloadCsv = () => {
    const csvContent = generateAttendanceCsv(students, records, selectedDate);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `Attendance_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-6 shadow-xl space-y-4">
      {/* Top Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <span>Attendance Log & Records</span>
            <span className="text-xs font-normal text-emerald-400 font-mono">
              ({formatDisplayDate(selectedDate)})
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Detailed check-in logs, roll numbers, dates and verification timestamps
          </p>
        </div>

        {/* Action buttons: Date picker & CSV Export */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Date input */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-200">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-white focus:outline-none text-xs font-mono"
            />
          </div>

          <button
            onClick={handleDownloadCsv}
            disabled={students.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/40 rounded-xl text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or roll number..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Status Segmented Buttons */}
          <div className="flex bg-slate-950 p-0.5 rounded-xl border border-slate-800 text-xs">
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                statusFilter === 'ALL'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setStatusFilter('PRESENT')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                statusFilter === 'PRESENT'
                  ? 'bg-emerald-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Present
            </button>
            <button
              onClick={() => setStatusFilter('ABSENT')}
              className={`px-3 py-1 rounded-lg font-medium transition-colors ${
                statusFilter === 'ABSENT'
                  ? 'bg-rose-600 text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Absent
            </button>
          </div>

          {/* Department Filter */}
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">All Departments</option>
            {departments.map((dept) => (
              <option key={dept} value={dept}>
                {dept}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto rounded-xl border border-slate-800">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-medium">
              <th className="py-3 px-4">Student</th>
              <th className="py-3 px-4 font-mono">Roll Number</th>
              <th className="py-3 px-4">Department</th>
              <th className="py-3 px-4 font-mono">Date</th>
              <th className="py-3 px-4 text-center">Status</th>
              <th className="py-3 px-4 font-mono">Check-in Time</th>
              <th className="py-3 px-4 text-center">Scan Count</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-slate-500">
                  No matching student records found.
                </td>
              </tr>
            ) : (
              filteredRows.map(({ student, status, date, checkInTime, scanCount }) => (
                <tr
                  key={student.id}
                  className="hover:bg-slate-800/40 transition-colors"
                >
                  {/* Student avatar and name */}
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={student.photoUrl}
                        alt={student.nameEn || student.name}
                        referrerPolicy="no-referrer"
                        className="w-9 h-9 rounded-lg object-cover border border-slate-700 shrink-0"
                      />
                      <div>
                        <div className="font-semibold text-white">
                          {student.nameEn || student.name}
                        </div>
                      </div>
                    </div>
                  </td>

                  {/* Roll number */}
                  <td className="py-3 px-4 font-mono font-bold text-emerald-400 tracking-wider">
                    {student.rollNo}
                  </td>

                  {/* Department & Batch (2025 - 2029) */}
                  <td className="py-3 px-4 text-slate-300">
                    <div>{student.department}</div>
                    <div className="text-[10px] text-slate-500">
                      {student.batch || '2025 - 2029'}
                    </div>
                  </td>

                  {/* Date Column */}
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {date}
                  </td>

                  {/* Status */}
                  <td className="py-3 px-4 text-center">
                    {status === 'PRESENT' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>PRESENT</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold text-[11px]">
                        <XCircle className="w-3 h-3" />
                        <span>ABSENT</span>
                      </span>
                    )}
                  </td>

                  {/* Time */}
                  <td className="py-3 px-4 font-mono text-slate-200 tabular-nums">
                    {checkInTime}
                  </td>

                  {/* Scan Count */}
                  <td className="py-3 px-4 text-center font-mono font-semibold text-slate-300">
                    {scanCount > 0 ? (
                      <span className="text-emerald-400">#{scanCount}</span>
                    ) : (
                      <span className="text-slate-600">-</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
