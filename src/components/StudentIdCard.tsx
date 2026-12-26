import React, { useEffect, useState } from 'react';
import { generateQrDataUrl } from '../utils/qrGenerator';
import { Student } from '../types';
import { CheckCircle2, Download, QrCode, GraduationCap } from 'lucide-react';

interface StudentIdCardProps {
  student: Student;
  onScan: (rollNo: string) => void;
  isTamil: boolean;
  isPresent?: boolean;
}

export const StudentIdCard: React.FC<StudentIdCardProps> = ({
  student,
  onScan,
  isTamil,
  isPresent,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    let isMounted = true;
    generateQrDataUrl(student.rollNo).then((url) => {
      if (isMounted) setQrDataUrl(url);
    });
    return () => {
      isMounted = false;
    };
  }, [student.rollNo]);

  const handleDownload = () => {
    const cardEl = document.getElementById(`id-card-${student.id}`);
    if (!cardEl) return;
    // Window print or download notice
    window.print();
  };

  return (
    <div
      id={`id-card-${student.id}`}
      className="relative bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 border border-slate-700/80 rounded-2xl p-5 shadow-xl flex flex-col justify-between hover:border-emerald-500/50 transition-all"
    >
      {/* College / Institution Top Bar */}
      <div>
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-500 text-slate-950 flex items-center justify-center font-bold">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-white tracking-wide uppercase">
                {isTamil ? 'அரசு பொறியியல் கல்லூரி' : 'College of Engineering & Tech'}
              </div>
              <div className="text-[9px] text-slate-400">
                {isTamil ? 'மாணவர் அடையாள அட்டை' : 'Student Identity Card'}
              </div>
            </div>
          </div>

          {/* Status Chip if marked today */}
          {isPresent && (
            <div className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 text-[10px] font-semibold flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>PRESENT</span>
            </div>
          )}
        </div>

        {/* Card Body */}
        <div className="mt-4 flex items-start gap-4">
          {/* Photo */}
          <div className="relative shrink-0">
            <img
              src={student.photoUrl}
              alt={student.nameEn}
              referrerPolicy="no-referrer"
              className="w-20 h-24 object-cover rounded-xl border border-slate-700 shadow"
            />
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0 space-y-1.5">
            <div>
              <div className="text-xs font-bold text-white truncate">
                {isTamil ? student.name : student.nameEn}
              </div>
              {isTamil && (
                <div className="text-[10px] text-slate-400 truncate">
                  {student.nameEn}
                </div>
              )}
            </div>

            <div>
              <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-semibold">
                {isTamil ? 'ரோல் எண் (Roll No)' : 'Roll Number'}
              </span>
              <span className="text-base font-mono font-bold text-emerald-400">
                {student.rollNo}
              </span>
            </div>

            <div>
              <span className="text-[9px] text-slate-400 block">
                {isTamil ? 'துறை' : 'Department'}:
              </span>
              <span className="text-[11px] text-slate-200 font-medium truncate block">
                {isTamil ? student.departmentTa : student.department}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* QR Code and Actions Footer */}
      <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between gap-3">
        {/* QR Code display */}
        <div className="flex items-center gap-2">
          {qrDataUrl ? (
            <img
              src={qrDataUrl}
              alt={`QR Code for ${student.rollNo}`}
              className="w-16 h-16 p-1 bg-white rounded-lg shadow shrink-0"
            />
          ) : (
            <div className="w-16 h-16 bg-slate-800 rounded-lg animate-pulse" />
          )}
          <div className="text-[10px] text-slate-400 space-y-0.5">
            <span className="font-mono text-emerald-400 font-semibold block">
              {student.rollNo}
            </span>
            <span>{isTamil ? 'ஸ்கேன் செய்யவும்' : 'Scan QR for attendance'}</span>
          </div>
        </div>

        {/* Action Buttons: Download QR & Scan this card */}
        <div className="flex items-center gap-1.5 shrink-0">
          {qrDataUrl && (
            <a
              href={qrDataUrl}
              download={`QR_${student.rollNo}.png`}
              title={isTamil ? 'க்யூஆர் பதிவிறக்கம்' : 'Download QR Image'}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl border border-slate-700 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
            </a>
          )}
          <button
            onClick={() => onScan(student.rollNo)}
            className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold shadow flex items-center gap-1.5 transition-colors shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>{isTamil ? 'இதை ஸ்கேன் செய்' : 'Scan Card'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
