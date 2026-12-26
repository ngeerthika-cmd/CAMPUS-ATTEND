import { AttendanceRecord, AttendanceStats, ScanResult, Student } from '../types';

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getRelativeDateString(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  return now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
}

/**
 * Universal Parser for QR Code or Barcode payload:
 * - Direct roll number string: "732925CSR01", etc.
 * - JSON payload: {"rollNo":"732925CSR01", "name":"..."}
 * - URL or Query parameter: "https://...verify?rollNo=732925CSR01"
 */
export function parseQrData(raw: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();

  // Try JSON parse
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed.rollNo) return String(parsed.rollNo).trim().toUpperCase();
      if (parsed.roll) return String(parsed.roll).trim().toUpperCase();
      if (parsed.id) return String(parsed.id).trim().toUpperCase();
      if (parsed.regNo) return String(parsed.regNo).trim().toUpperCase();
    } catch {
      // not valid JSON, continue
    }
  }

  // Try URL parameter parse or key=value query string
  if (trimmed.includes('?') || trimmed.includes('&') || trimmed.includes('=')) {
    try {
      const queryString = trimmed.includes('?') ? trimmed.split('?')[1] : trimmed;
      const params = new URLSearchParams(queryString);
      const rollNoParam =
        params.get('rollNo') ||
        params.get('roll') ||
        params.get('id') ||
        params.get('regNo');
      if (rollNoParam) return rollNoParam.trim().toUpperCase();
    } catch {
      // ignore
    }
  }

  // Sanitize barcode / raw string: remove trailing spaces / control characters
  return trimmed.replace(/[\r\n\t]/g, '').trim().toUpperCase();
}

/**
 * Finds a student by roll number (case-insensitive) or internal id
 */
export function findStudentByRoll(students: Student[], query: string): Student | null {
  const clean = parseQrData(query).toUpperCase();
  if (!clean) return null;

  // 1. Direct exact match
  const exact = students.find(
    (s) => s.rollNo.toUpperCase() === clean || s.id.toUpperCase() === clean
  );
  if (exact) return exact;

  // 2. If QR code payload contains the student's roll number
  const containsMatch = students.find((s) => clean.includes(s.rollNo.toUpperCase()));
  if (containsMatch) return containsMatch;

  return null;
}

/**
 * Generates an SVG avatar placeholder data URL
 */
export function generateAvatarDataUrl(name: string, rollNo: string): string {
  const initials = (name.replace(/student/i, '').trim().slice(0, 2) || rollNo.slice(-2)).toUpperCase();
  const colors = ['#059669', '#2563eb', '#7c3aed', '#db2777', '#d97706', '#0891b2'];
  const hash = rollNo.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  const color = colors[hash % colors.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
    <rect width="128" height="128" fill="${color}" rx="16"/>
    <text x="50%" y="54%" font-family="Arial, sans-serif" font-size="44" font-weight="bold" fill="#ffffff" dominant-baseline="middle" text-anchor="middle">${initials}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

/**
 * Attendance processor:
 * - Scans QR Code / Barcode
 * - Matches strictly against registered students
 * - If WRONG / UNREGISTERED QR code is scanned: rejects and informs user!
 * - If FIRST SCAN: marks PRESENT and displays `<rollNo> IS PRESENT`
 * - If SECOND SCAN: displays Name, Photo, and `<rollNo> IS PRESENT`
 */
export function processAttendanceScan(
  students: Student[],
  currentRecords: AttendanceRecord[],
  rawPayload: string,
  options?: {
    date?: string;
    time?: string;
    method?: AttendanceRecord['method'];
  }
): {
  scanResult: ScanResult;
  updatedStudents: Student[];
  updatedRecords: AttendanceRecord[];
} {
  const cleanRoll = parseQrData(rawPayload);
  const targetDate = options?.date || getTodayDateString();
  const scanTime = options?.time || getCurrentTimeString();
  const method = options?.method || 'QR_CAMERA';

  if (!cleanRoll) {
    const errorResult: ScanResult = {
      success: false,
      isAlreadyMarked: false,
      isFirstScan: false,
      student: null,
      record: null,
      messageTa: 'Invalid or empty QR Code scanned!',
      messageEn: 'Invalid or empty QR Code scanned!',
      scanTime,
    };
    return {
      scanResult: errorResult,
      updatedStudents: students,
      updatedRecords: currentRecords,
    };
  }

  const student = findStudentByRoll(students, cleanRoll);

  // If scanned QR code does NOT match any registered student:
  if (!student) {
    const errorResult: ScanResult = {
      success: false,
      isAlreadyMarked: false,
      isFirstScan: false,
      student: null,
      record: null,
      messageTa: `Scanned QR Code "${cleanRoll}" is not registered!`,
      messageEn: `Scanned QR Code "${cleanRoll}" is not registered! Only registered student QR codes can be marked present.`,
      scanTime,
    };
    return {
      scanResult: errorResult,
      updatedStudents: students,
      updatedRecords: currentRecords,
    };
  }

  // Check if student already has a record for today
  const existingIndex = currentRecords.findIndex(
    (r) => r.studentId === student.id && r.date === targetDate
  );

  // SECOND TIME SCAN: (Already Marked Present)
  // Shows Name, Photo, Roll Number and status PRESENT!
  if (existingIndex >= 0) {
    const existing = currentRecords[existingIndex];
    const newCount = (existing.scanCount || 1) + 1;
    const updatedRecord: AttendanceRecord = {
      ...existing,
      scanCount: newCount,
      lastScannedTime: scanTime,
      status: 'PRESENT',
    };

    const newRecordsList = [...currentRecords];
    newRecordsList[existingIndex] = updatedRecord;

    const result: ScanResult = {
      success: true,
      isAlreadyMarked: true,
      isFirstScan: false,
      student,
      record: updatedRecord,
      messageTa: `${student.nameEn || student.name}, ${student.rollNo} is already marked PRESENT!`,
      messageEn: `${student.nameEn || student.name}, ${student.rollNo} is already marked PRESENT!`,
      scanTime,
    };

    return {
      scanResult: result,
      updatedStudents: students,
      updatedRecords: newRecordsList,
    };
  }

  // FIRST TIME SCAN:
  // Fresh scan marks PRESENT with Roll Number!
  const newRecord: AttendanceRecord = {
    id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    studentId: student.id,
    rollNo: student.rollNo,
    name: student.name,
    nameEn: student.nameEn,
    photoUrl: student.photoUrl,
    department: student.department,
    departmentTa: student.departmentTa,
    date: targetDate,
    time: scanTime,
    timestamp: Date.now(),
    status: 'PRESENT',
    scanCount: 1,
    method,
  };

  const result: ScanResult = {
    success: true,
    isAlreadyMarked: false,
    isFirstScan: true,
    student,
    record: newRecord,
    messageTa: `${student.rollNo} IS PRESENT`,
    messageEn: `${student.rollNo} IS PRESENT`,
    scanTime,
  };

  return {
    scanResult: result,
    updatedStudents: students,
    updatedRecords: [newRecord, ...currentRecords],
  };
}

/**
 * Calculate attendance statistics
 */
export function calculateAttendanceStats(
  students: Student[],
  records: AttendanceRecord[],
  targetDate: string
): AttendanceStats {
  const totalStudents = students.length;
  // Get unique present student identifiers (studentId and uppercase rollNo) for target date
  const presentKeys = new Set<string>();
  records
    .filter((r) => r.date === targetDate && r.status === 'PRESENT')
    .forEach((r) => {
      if (r.studentId) presentKeys.add(r.studentId);
      if (r.rollNo) presentKeys.add(r.rollNo.toUpperCase());
    });

  const presentCount = students.filter(
    (s) => presentKeys.has(s.id) || presentKeys.has(s.rollNo.toUpperCase())
  ).length;

  const absentCount = Math.max(0, totalStudents - presentCount);
  const percentage =
    totalStudents > 0 ? Math.round((presentCount / totalStudents) * 100) : 0;

  return {
    totalStudents,
    presentCount,
    absentCount,
    percentage,
  };
}

/**
 * Formats a date string (YYYY-MM-DD) into a human readable display string
 */
export function formatDisplayDate(dateStr: string): string {
  try {
    const [year, month, day] = dateStr.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
    });
  } catch {
    return dateStr;
  }
}

/**
 * Generates CSV string for exporting attendance records
 */
export function generateAttendanceCsv(
  students: Student[],
  records: AttendanceRecord[],
  targetDate: string
): string {
  const headers = [
    'Date',
    'Student Name',
    'Roll Number',
    'Department',
    'Batch',
    'Attendance Status',
    'Check-in Time',
    'Scan Count',
  ];

  const rows = students.map((student) => {
    const record = records.find(
      (r) =>
        (r.studentId === student.id ||
          (r.rollNo && r.rollNo.toUpperCase() === student.rollNo.toUpperCase())) &&
        r.date === targetDate
    );
    const status = record?.status === 'PRESENT' ? 'PRESENT' : 'ABSENT';
    const time = record?.time || '-';
    const scans = record?.scanCount || 0;

    return [
      targetDate,
      `"${(student.nameEn || student.name).replace(/"/g, '""')}"`,
      student.rollNo,
      `"${student.department.replace(/"/g, '""')}"`,
      student.batch || '2025 - 2029',
      status,
      time,
      scans,
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
