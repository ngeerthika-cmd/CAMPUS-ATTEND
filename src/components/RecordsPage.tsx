import React, { useState } from 'react';
import {
  Calendar,
  Download,
  Search,
  CheckCircle2,
  XCircle,
  Users,
  UserCheck,
  UserX,
  Percent,
  Clock,
  Eye,
  X,
  FileSpreadsheet,
  Info,
  Trash2,
} from 'lucide-react';
import { AttendanceRecord, AttendanceStats, Student } from '../types';
import { generateAttendanceCsv, formatDisplayDate, getTodayDateString, getRelativeDateString } from '../utils/attendance';

interface RecordsPageProps {
  students: Student[];
  records: AttendanceRecord[];
  stats: AttendanceStats;
  selectedDate: string;
  setSelectedDate: (date: string) => void;
  onDeleteRecord?: (recordId: string) => void;
  onDeleteStudent?: (studentId: string) => void;
}

export const RecordsPage: React.FC<RecordsPageProps> = ({
  students,
  records,
  stats,
  selectedDate,
  setSelectedDate,
  onDeleteRecord,
  onDeleteStudent,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT'>('ALL');
  const [deptFilter, setDeptFilter] = useState<string>('ALL');
  const [selectedStudentHistory, setSelectedStudentHistory] = useState<Student | null>(null);

  const departments = Array.from(new Set(students.map((s) => s.department)));

  const studentRows = students.map((student) => {
    const record = records.find(
      (r) =>
        (r.studentId === student.id ||
          (r.rollNo && r.rollNo.toUpperCase() === student.rollNo.toUpperCase())) &&
        r.date === selectedDate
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

  // Get historical records for the selected student
  const getStudentHistoryRecords = (studentId: string, rollNo?: string) => {
    return records
      .filter(
        (r) =>
          r.studentId === studentId ||
          (rollNo && r.rollNo && r.rollNo.toUpperCase() === rollNo.toUpperCase())
      )
      .sort((a, b) => b.timestamp - a.timestamp);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* 1. Metric Overview Cards inside Records Page */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Students */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
              Total Students
            </p>
            <h3 className="text-3xl font-extrabold text-white mt-1 font-mono">
              {stats.totalStudents}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-800 text-slate-300 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
        </div>

        {/* Present Today */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              Present Today
            </p>
            <h3 className="text-3xl font-extrabold text-emerald-400 mt-1 font-mono">
              {stats.presentCount}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 flex items-center justify-center">
            <UserCheck className="w-6 h-6" />
          </div>
        </div>

        {/* Absent Today */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-rose-400 uppercase tracking-wider">
              Absent Today
            </p>
            <h3 className="text-3xl font-extrabold text-rose-400 mt-1 font-mono">
              {stats.absentCount}
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-rose-950/60 text-rose-400 border border-rose-800/40 flex items-center justify-center">
            <UserX className="w-6 h-6" />
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">
              Attendance Rate
            </p>
            <h3 className="text-3xl font-extrabold text-cyan-400 mt-1 font-mono">
              {stats.percentage}%
            </h3>
          </div>
          <div className="w-12 h-12 rounded-xl bg-cyan-950/60 text-cyan-400 border border-cyan-800/40 flex items-center justify-center">
            <Percent className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* 2. Individual Profile Selector Dropdown */}
      {students.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Eye className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-bold text-white">
              Individual Student Attendance History:
            </span>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedStudentHistory?.id || ''}
              onChange={(e) => {
                const s = students.find((stud) => stud.id === e.target.value);
                setSelectedStudentHistory(s || null);
              }}
              className="bg-slate-950 border border-slate-700 text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-emerald-500"
            >
              <option value="">-- Select Student to View History --</option>
              {students.map((stud) => (
                <option key={stud.id} value={stud.id}>
                  {stud.nameEn || stud.name} ({stud.rollNo})
                </option>
              ))}
            </select>

            {selectedStudentHistory && (
              <button
                type="button"
                onClick={() => setSelectedStudentHistory(null)}
                className="p-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs"
                title="Clear selection"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 3. Main Attendance Table Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        {/* Table Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" />
              <span>Attendance Records Log</span>
              <span className="text-xs font-normal text-emerald-400 font-mono">
                ({formatDisplayDate(selectedDate)})
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Complete student attendance records with photo, roll number, time, and status
            </p>
          </div>

          {/* Date Picker, Quick Buttons & CSV Export */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick date shortcuts */}
            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setSelectedDate(getRelativeDateString(-1))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  selectedDate === getRelativeDateString(-1)
                    ? 'bg-slate-800 text-emerald-400 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(getTodayDateString())}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  selectedDate === getTodayDateString()
                    ? 'bg-slate-800 text-emerald-400 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSelectedDate(getRelativeDateString(1))}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                  selectedDate === getRelativeDateString(1)
                    ? 'bg-slate-800 text-emerald-400 font-bold'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tomorrow
              </button>
            </div>

            <div
              onClick={() => {
                const inputEl = document.getElementById('records-date-picker') as HTMLInputElement | null;
                try {
                  inputEl?.showPicker();
                } catch {
                  inputEl?.focus();
                }
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-950 border border-slate-700 hover:border-emerald-500/60 rounded-xl text-xs text-slate-200 cursor-pointer transition-colors shadow-sm"
              title="Click to open calendar"
            >
              <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0 pointer-events-none" />
              <input
                id="records-date-picker"
                type="date"
                value={selectedDate}
                onClick={(e) => {
                  try {
                    (e.currentTarget as any).showPicker?.();
                  } catch {
                    // focus fallback
                  }
                }}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-white focus:outline-none text-xs font-mono cursor-pointer"
              />
            </div>

            <button
              onClick={handleDownloadCsv}
              disabled={students.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600/20 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/40 rounded-xl text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Option 1 Daily Policy Information Banner */}
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs text-slate-300">
          <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <p>
            <strong className="text-white">Day-by-Day Attendance Rule:</strong> Every registered student is marked{' '}
            <span className="text-rose-400 font-bold">ABSENT</span> by default for each day. Their status updates to{' '}
            <span className="text-emerald-400 font-bold">PRESENT</span> only when their student ID barcode or QR is scanned on that specific date.
          </p>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or roll number..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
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

        {/* Table Display */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-400 border-b border-slate-800 font-medium">
                <th className="py-3 px-4">Photo</th>
                <th className="py-3 px-4">Name</th>
                <th className="py-3 px-4 font-mono">Roll Number</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4 font-mono">Date</th>
                <th className="py-3 px-4 font-mono">Time</th>
                <th className="py-3 px-4 text-center">Status</th>
                <th className="py-3 px-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-10 text-slate-500">
                    No matching student records found.
                  </td>
                </tr>
              ) : (
                filteredRows.map(({ student, record, status, date, checkInTime }) => (
                  <tr
                    key={student.id}
                    className="hover:bg-slate-800/40 transition-colors group"
                  >
                    {/* 1. Photo */}
                    <td className="py-3 px-4">
                      <img
                        src={student.photoUrl}
                        alt={student.nameEn || student.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-xl object-cover border border-slate-700 shadow shrink-0"
                      />
                    </td>

                    {/* 2. Name */}
                    <td className="py-3 px-4 font-bold text-white">
                      {student.nameEn || student.name}
                    </td>

                    {/* 3. Roll Number */}
                    <td className="py-3 px-4 font-mono font-bold text-emerald-400 tracking-wider">
                      {student.rollNo}
                    </td>

                    {/* 4. Department & Batch (2025 - 2029) */}
                    <td className="py-3 px-4 text-slate-300">
                      <div>{student.department}</div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {student.batch || '2025 - 2029'}
                      </div>
                    </td>

                    {/* 5. Date */}
                    <td className="py-3 px-4 font-mono text-slate-300">
                      {date}
                    </td>

                    {/* 6. Time */}
                    <td className="py-3 px-4 font-mono text-slate-200 tabular-nums">
                      {checkInTime}
                    </td>

                    {/* 7. Status */}
                    <td className="py-3 px-4 text-center">
                      {status === 'PRESENT' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 font-semibold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>PRESENT</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30 font-semibold text-[11px]">
                          <XCircle className="w-3 h-3" />
                          <span>ABSENT</span>
                        </span>
                      )}
                    </td>

                    {/* 8. Individual History & Delete Options */}
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedStudentHistory(student)}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-[11px] font-medium transition-colors border border-slate-700 flex items-center justify-center gap-1"
                          title="View individual attendance history"
                        >
                          <Clock className="w-3 h-3 text-emerald-400" />
                          <span>History</span>
                        </button>

                        {record && (
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`Delete attendance record for ${student.nameEn || student.name} on ${selectedDate}?`)) {
                                onDeleteRecord?.(record.id);
                              }
                            }}
                            className="p-1 text-slate-400 hover:text-amber-400 rounded-lg hover:bg-slate-800 transition-colors border border-slate-700/60"
                            title="Delete this date's attendance record"
                          >
                            <UserX className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Permanently delete student ${student.nameEn || student.name} (${student.rollNo}) and all their attendance records?`)) {
                              onDeleteStudent?.(student.id);
                            }
                          }}
                          className="p-1 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors border border-slate-700/60"
                          title="Permanently delete student and all attendance records"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 4. Individual Student Profile History Modal */}
      {selectedStudentHistory && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 shadow-2xl space-y-5 animate-scale-up">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <img
                  src={selectedStudentHistory.photoUrl}
                  alt={selectedStudentHistory.nameEn}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-2xl object-cover border-2 border-emerald-500/60 shadow"
                />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {selectedStudentHistory.nameEn || selectedStudentHistory.name}
                  </h3>
                  <div className="text-xs font-mono font-bold text-emerald-400">
                    {selectedStudentHistory.rollNo}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {selectedStudentHistory.department} · {selectedStudentHistory.batch || '2025 - 2029'}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudentHistory(null)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Individual Student Stats */}
            {(() => {
              const hist = getStudentHistoryRecords(selectedStudentHistory.id, selectedStudentHistory.rollNo);
              const presentDays = hist.filter((r) => r.status === 'PRESENT').length;

              return (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center">
                      <div className="text-[11px] text-slate-400 font-medium">Days Present</div>
                      <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-0.5">
                        {presentDays}
                      </div>
                    </div>
                    <div className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-center">
                      <div className="text-[11px] text-slate-400 font-medium">Total Scans</div>
                      <div className="text-2xl font-extrabold text-cyan-400 font-mono mt-0.5">
                        {hist.reduce((acc, cur) => acc + (cur.scanCount || 1), 0)}
                      </div>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-white mb-2">
                      Individual Attendance History Log:
                    </h4>
                    {hist.length === 0 ? (
                      <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl text-center text-xs text-slate-500">
                        No check-in records for this student yet.
                      </div>
                    ) : (
                      <div className="max-h-48 overflow-y-auto space-y-2 pr-1">
                        {hist.map((item) => (
                          <div
                            key={item.id}
                            className="bg-slate-950 border border-slate-800 rounded-xl p-2.5 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                              <span className="font-mono text-slate-200">{item.date}</span>
                              <span className="text-[11px] font-mono text-slate-400">({item.time})</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 bg-emerald-950 text-emerald-400 font-semibold rounded text-[10px] border border-emerald-800/40">
                                PRESENT · #{item.scanCount || 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete attendance record for ${item.date}?`)) {
                                    onDeleteRecord?.(item.id);
                                  }
                                }}
                                className="p-1 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800 transition-colors"
                                title="Delete this check-in record"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setSelectedStudentHistory(null)}
                className="flex-1 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs rounded-xl transition-colors"
              >
                Close History
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Permanently delete student ${selectedStudentHistory.nameEn || selectedStudentHistory.name} (${selectedStudentHistory.rollNo}) and all their attendance records?`
                    )
                  ) {
                    onDeleteStudent?.(selectedStudentHistory.id);
                    setSelectedStudentHistory(null);
                  }
                }}
                className="px-3.5 py-2.5 bg-rose-950/60 hover:bg-rose-900 border border-rose-800/60 text-rose-300 font-semibold text-xs rounded-xl transition-colors flex items-center gap-1.5"
                title="Permanently remove student and all records"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Student</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
