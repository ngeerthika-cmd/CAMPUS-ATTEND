import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { StudentAuthPage } from './components/StudentAuthPage';
import { ScannerPanel } from './components/ScannerPanel';
import { RecordsPage } from './components/RecordsPage';
import { ScanResultModal } from './components/ScanResultModal';
import { AttendanceRecord, ScanResult, Student } from './types';
import { INITIAL_STUDENTS } from './data/initialStudents';
import {
  calculateAttendanceStats,
  getTodayDateString,
  processAttendanceScan,
} from './utils/attendance';
import { sound } from './utils/sound';

export default function App() {
  const [activeTab, setActiveTab] = useState<'auth' | 'scanner' | 'records'>('auth');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayDateString());
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [activeStudent, setActiveStudent] = useState<Student | null>(null);

  const PURGED_ROLLS = ['732925CSR49', '732925CSR01', '732925CSR02'];

  // Identify any student or record that should be permanently deleted/purged
  const isPurged = (item: {
    rollNo?: string;
    name?: string;
    nameEn?: string;
    parentName?: string;
    id?: string;
  }) => {
    const r = (item.rollNo || '').toUpperCase();
    const n = `${item.name || ''} ${item.nameEn || ''} ${item.parentName || ''} ${item.id || ''}`.toLowerCase();
    return (
      PURGED_ROLLS.includes(r) ||
      n.includes('aafiya') ||
      n.includes('divya') ||
      n.includes('geerthika') ||
      n.includes('aneequa') ||
      n.includes('aneeqa') ||
      n.includes('aniqua') ||
      n.includes('syed bava')
    );
  };

  // Persistent student database - purged of Aneequa and deleted records
  const [students, setStudents] = useState<Student[]>(() => {
    try {
      const keys = [
        'campusattend_v4_students',
        'campusattend_v3_students',
        'campusattend_v2_students',
        'campusattend_students',
        'campus_attend_students',
      ];
      for (const k of keys) {
        const saved = localStorage.getItem(k);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            const cleaned = parsed.filter((s) => !isPurged(s));
            return cleaned;
          }
        }
      }
    } catch {
      // fallback
    }
    return INITIAL_STUDENTS.filter((s) => !isPurged(s));
  });

  // Persistent attendance records (Varugai Padhivu) - purged of Aneequa & deleted student records
  const [records, setRecords] = useState<AttendanceRecord[]>(() => {
    try {
      const keys = [
        'campusattend_v4_records',
        'campusattend_v3_records',
        'campusattend_v2_records',
        'campusattend_records',
        'campus_attend_records',
      ];
      for (const k of keys) {
        const saved = localStorage.getItem(k);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed.filter((r) => !isPurged(r));
          }
        }
      }
    } catch {
      // fallback
    }
    return [];
  });

  const [scanResult, setScanResult] = useState<ScanResult | null>(null);

  // Automatic one-time cleanup on mount: permanently purge Aneequa from all storage keys & active state
  useEffect(() => {
    try {
      const storageKeys = [
        'campusattend_v4_students',
        'campusattend_v3_students',
        'campusattend_v2_students',
        'campusattend_students',
        'campus_attend_students',
        'campusattend_v4_records',
        'campusattend_v3_records',
        'campusattend_v2_records',
        'campusattend_records',
        'campus_attend_records',
      ];
      storageKeys.forEach((key) => {
        const val = localStorage.getItem(key);
        if (val) {
          try {
            const parsed = JSON.parse(val);
            if (Array.isArray(parsed)) {
              const cleaned = parsed.filter((item) => !isPurged(item));
              localStorage.setItem(key, JSON.stringify(cleaned));
            }
          } catch {
            // ignore
          }
        }
      });
      if (activeStudent && isPurged(activeStudent)) {
        setActiveStudent(null);
      }
    } catch {
      // ignore
    }
  }, []);

  // Sync students to localStorage (always clean)
  useEffect(() => {
    try {
      const cleaned = students.filter((s) => !isPurged(s));
      localStorage.setItem('campusattend_v4_students', JSON.stringify(cleaned));
    } catch (e) {
      console.warn('Storage sync issue', e);
    }
  }, [students]);

  // Sync records to localStorage (always clean)
  useEffect(() => {
    try {
      const cleaned = records.filter((r) => !isPurged(r));
      localStorage.setItem('campusattend_v4_records', JSON.stringify(cleaned));
    } catch (e) {
      console.warn('Storage sync issue', e);
    }
  }, [records]);

  // Student Registration handler - stores registered student in database & records
  const handleRegisterStudent = (newStudent: Student) => {
    setStudents((prev) => {
      const filtered = prev.filter((s) => s.rollNo.toUpperCase() !== newStudent.rollNo.toUpperCase());
      const updated = [newStudent, ...filtered];
      try {
        localStorage.setItem('campusattend_v4_students', JSON.stringify(updated));
      } catch (e) {
        console.warn('Storage sync issue', e);
      }
      return updated;
    });
    setActiveStudent(newStudent);
  };

  // Student Login handler - matches full roll, prefix, or suffix
  const handleLoginStudent = (rollNo: string): boolean => {
    const clean = rollNo.trim().toUpperCase();
    const student = students.find((s) => {
      const sRoll = s.rollNo.toUpperCase();
      return (
        sRoll === clean ||
        sRoll === `732925CSR${clean}` ||
        clean === `732925CSR${sRoll}` ||
        (clean.length >= 2 && sRoll.endsWith(clean))
      );
    });

    if (student) {
      setActiveStudent(student);
      return true;
    }
    return false;
  };

  const handleDeleteStudent = (studentId: string) => {
    const studentToDelete = students.find((s) => s.id === studentId);
    setStudents((prev) => prev.filter((s) => s.id !== studentId));
    setRecords((prev) =>
      prev.filter(
        (r) =>
          r.studentId !== studentId &&
          (!studentToDelete || r.rollNo.toUpperCase() !== studentToDelete.rollNo.toUpperCase())
      )
    );
    if (activeStudent?.id === studentId) {
      setActiveStudent(null);
    }
  };

  const handleDeleteRecord = (recordId: string) => {
    setRecords((prev) => prev.filter((r) => r.id !== recordId));
  };

  // Barcode / QR Scan verification handler
  const handleScan = (
    rawPayload: string,
    method: AttendanceRecord['method'] = 'QR_CAMERA'
  ) => {
    if (students.length === 0) {
      alert('Please register student details on the Register page first!');
      setActiveTab('auth');
      return;
    }

    const { scanResult: result, updatedStudents, updatedRecords } = processAttendanceScan(
      students,
      records,
      rawPayload,
      {
        date: selectedDate,
        method,
      }
    );

    if (result.success && result.student) {
      if (result.isAlreadyMarked) {
        // Second scan today
        sound.playAlreadyScanned();
        if (voiceEnabled) {
          sound.speakAnnouncement(
            `${result.student.nameEn || result.student.name}, ${result.student.rollNo} is present`
          );
        }
      } else {
        // First scan today
        sound.playSuccess();
        if (voiceEnabled) {
          sound.speakAnnouncement(`${result.student.rollNo} is present`);
        }
      }
      setStudents(updatedStudents);
      setRecords(updatedRecords);
      setActiveStudent(result.student);
      setScanResult(result);
    } else {
      // Unregistered or invalid barcode/QR
      sound.playError();
      alert(result.messageEn);
    }
  };

  const stats = calculateAttendanceStats(students, records, selectedDate);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500 selection:text-black">
      {/* Top Header with 3 Page Navigation */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeStudent={activeStudent}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Page 1: Register / Login */}
        {activeTab === 'auth' && (
          <StudentAuthPage
            students={students}
            onRegisterStudent={handleRegisterStudent}
            onLoginStudent={handleLoginStudent}
            onDeleteStudent={handleDeleteStudent}
            activeStudent={activeStudent}
            onSelectActiveStudent={(student) => setActiveStudent(student)}
            onNavigateToScanner={() => setActiveTab('scanner')}
          />
        )}

        {/* Page 2: ID Card Barcode / QR Scanner */}
        {activeTab === 'scanner' && (
          <ScannerPanel
            onScan={(payload, method) => handleScan(payload, method)}
            students={students}
            activeStudent={activeStudent}
            voiceEnabled={voiceEnabled}
            onToggleVoice={() => setVoiceEnabled((prev) => !prev)}
            onNavigateToRegister={() => setActiveTab('auth')}
          />
        )}

        {/* Page 3: Attendance Records & Analytics */}
        {activeTab === 'records' && (
          <RecordsPage
            students={students}
            records={records}
            stats={stats}
            selectedDate={selectedDate}
            setSelectedDate={setSelectedDate}
            onDeleteRecord={handleDeleteRecord}
            onDeleteStudent={handleDeleteStudent}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="mt-auto border-t border-slate-900 bg-slate-950/80 py-4 text-center text-xs text-slate-500">
        <p>
          CampusAttend · Smart Barcode &amp; QR Code Attendance Verification System
        </p>
      </footer>

      {/* Pop-up Verification Modal on Scan */}
      <ScanResultModal
        result={scanResult}
        onClose={() => setScanResult(null)}
      />
    </div>
  );
}
