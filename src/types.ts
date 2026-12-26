export interface Student {
  id: string;
  rollNo: string;
  name: string;
  nameEn: string;
  photoUrl: string;
  department: string;
  departmentTa: string;
  batch: string;
  section: string;
  collegeName?: string;
  bloodGroup?: string;
  contactNumber?: string;
  parentName?: string;
  isAutoRegistered?: boolean;
}

export interface AttendanceRecord {
  id: string;
  studentId: string;
  rollNo: string;
  name: string;
  nameEn: string;
  photoUrl: string;
  department: string;
  departmentTa: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM:SS AM/PM
  timestamp: number;
  status: 'PRESENT' | 'ABSENT' | 'LATE';
  scanCount: number;
  method: 'QR_CAMERA' | 'QR_IMAGE' | 'QUICK_SCAN' | 'MANUAL';
  lastScannedTime?: string;
}

export interface ScanResult {
  success: boolean;
  isAlreadyMarked: boolean;
  isFirstScan: boolean; // First time scan for this student / roll number
  student: Student | null;
  record: AttendanceRecord | null;
  messageTa: string;
  messageEn: string;
  scanTime: string;
}

export interface AttendanceStats {
  totalStudents: number;
  presentCount: number;
  absentCount: number;
  percentage: number;
}
