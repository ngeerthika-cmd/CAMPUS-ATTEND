import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseQrData,
  findStudentByRoll,
  processAttendanceScan,
  calculateAttendanceStats,
  generateAttendanceCsv,
} from './attendance';
import { Student } from '../types';

test('parseQrData correctly parses plain roll numbers, barcodes, JSON, and URLs', () => {
  assert.equal(parseQrData('732925CSR01'), '732925CSR01');
  assert.equal(parseQrData('  732925csr01  \n'), '732925CSR01');
  assert.equal(parseQrData('{"rollNo":"732925CSR01"}'), '732925CSR01');
  assert.equal(parseQrData('https://velalarengg.ac.in/id?rollNo=732925CSR01'), '732925CSR01');
  assert.equal(parseQrData('regNo=732925CSR01'), '732925CSR01');
});

test('processAttendanceScan rejects wrong or unregistered QR code', () => {
  const students: Student[] = [
    {
      id: 'stud-1',
      rollNo: '732925CSR01',
      name: 'Kavya',
      nameEn: 'Kavya',
      photoUrl: 'data:image/svg+xml;utf8,dummy',
      department: 'Computer Science & Engineering',
      departmentTa: 'Computer Science & Engineering',
      batch: '2025 - 2029',
      section: 'A',
    },
  ];

  const result = processAttendanceScan(students, [], 'UNKNOWN_QR_CODE');
  assert.equal(result.scanResult.success, false);
  assert.match(result.scanResult.messageEn, /not registered/i);
  assert.equal(result.updatedRecords.length, 0);
});

test('processAttendanceScan marks registered student as PRESENT on first scan with Roll Number', () => {
  const students: Student[] = [
    {
      id: 'stud-1',
      rollNo: '732925CSR01',
      name: 'Kavya',
      nameEn: 'Kavya',
      photoUrl: 'data:image/svg+xml;utf8,dummy',
      department: 'Computer Science & Engineering',
      departmentTa: 'Computer Science & Engineering',
      batch: '2025 - 2029',
      section: 'A',
    },
  ];
  const targetDate = '2026-10-25';
  const scanTime = '09:30:00 AM';

  const { scanResult, updatedRecords } = processAttendanceScan(
    students,
    [],
    '732925CSR01',
    { date: targetDate, time: scanTime, method: 'QR_CAMERA' }
  );

  assert.equal(scanResult.success, true);
  assert.equal(scanResult.isFirstScan, true);
  assert.equal(scanResult.isAlreadyMarked, false);
  assert.equal(scanResult.student?.rollNo, '732925CSR01');
  assert.equal(scanResult.record?.status, 'PRESENT');
  assert.equal(scanResult.record?.scanCount, 1);
  assert.equal(updatedRecords.length, 1);
});

test('processAttendanceScan on second scan shows student Name, Photo, Roll Number and PRESENT status', () => {
  const students: Student[] = [
    {
      id: 'stud-1',
      rollNo: '732925CSR01',
      name: 'Kavya',
      nameEn: 'Kavya',
      photoUrl: 'data:image/svg+xml;utf8,dummy',
      department: 'Computer Science & Engineering',
      departmentTa: 'Computer Science & Engineering',
      batch: '2025 - 2029',
      section: 'A',
    },
  ];
  const targetDate = '2026-10-25';
  const time1 = '09:30:00 AM';
  const time2 = '09:45:00 AM';

  // 1st Scan
  const firstPass = processAttendanceScan(
    students,
    [],
    '732925CSR01',
    { date: targetDate, time: time1, method: 'QR_CAMERA' }
  );

  // 2nd Scan
  const secondPass = processAttendanceScan(
    students,
    firstPass.updatedRecords,
    '732925CSR01',
    { date: targetDate, time: time2, method: 'QR_CAMERA' }
  );

  assert.equal(secondPass.scanResult.success, true);
  assert.equal(secondPass.scanResult.isAlreadyMarked, true);
  assert.equal(secondPass.scanResult.isFirstScan, false);
  assert.equal(secondPass.scanResult.student?.rollNo, '732925CSR01');
  assert.equal(secondPass.scanResult.student?.nameEn, 'Kavya');
  assert.equal(secondPass.scanResult.record?.status, 'PRESENT');
  assert.equal(secondPass.scanResult.record?.scanCount, 2);
  assert.equal(secondPass.scanResult.record?.time, time1); // preserves initial arrival
  assert.equal(secondPass.updatedRecords.length, 1); // no duplicate row
});

test('calculateAttendanceStats calculates correct totals and percentages', () => {
  const students: Student[] = [
    {
      id: 'stud-1',
      rollNo: '732925CSR01',
      name: 'Kavya',
      nameEn: 'Kavya',
      photoUrl: 'data:image/svg+xml;utf8,dummy',
      department: 'Computer Science & Engineering',
      departmentTa: 'Computer Science & Engineering',
      batch: '2025 - 2029',
      section: 'A',
    },
  ];
  const targetDate = '2026-10-25';
  const { updatedRecords } = processAttendanceScan(
    students,
    [],
    '732925CSR01',
    { date: targetDate }
  );

  const stats = calculateAttendanceStats(students, updatedRecords, targetDate);
  assert.equal(stats.totalStudents, 1);
  assert.equal(stats.presentCount, 1);
  assert.equal(stats.absentCount, 0);
  assert.equal(stats.percentage, 100);

  const csv = generateAttendanceCsv(students, updatedRecords, targetDate);
  assert.match(csv, /Date,Student Name,Roll Number/);
  assert.match(csv, /2025 - 2029/);
});
