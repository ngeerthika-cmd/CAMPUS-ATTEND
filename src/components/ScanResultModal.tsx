import React from 'react';
import { CheckCircle2, X } from 'lucide-react';
import { ScanResult } from '../types';

interface ScanResultModalProps {
  result: ScanResult | null;
  onClose: () => void;
}

export const ScanResultModal: React.FC<ScanResultModalProps> = ({
  result,
  onClose,
}) => {
  if (!result || !result.student) return null;

  const { student, isAlreadyMarked, scanTime } = result;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 shadow-2xl relative space-y-6 animate-scale-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* 1. FIRST TIME SCAN (New check-in) */}
        {!isAlreadyMarked && (
          <div className="p-6 rounded-2xl bg-slate-950 border-2 border-emerald-500/60 text-center space-y-4">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 flex items-center justify-center shadow-lg">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            {/* Strictly: Roll Number + IS PRESENT */}
            <div>
              <h2 className="text-2xl sm:text-3xl font-black font-mono text-emerald-400 tracking-wider">
                {student.rollNo} IS PRESENT
              </h2>
              <div className="text-xs font-mono text-slate-400 mt-2">
                Time: {scanTime}
              </div>
            </div>
          </div>
        )}

        {/* 2. SECOND TIME SCAN (Already marked) */}
        {isAlreadyMarked && (
          <div className="p-6 rounded-2xl bg-slate-950 border-2 border-emerald-500/60 text-center space-y-4">
            {/* 1. NAME in the CENTER FIRST */}
            <div>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
                STUDENT NAME
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5 tracking-tight">
                {student.nameEn || student.name}
              </h2>
            </div>

            {/* 2. PHOTO below the NAME */}
            <div className="relative w-32 h-32 mx-auto rounded-2xl overflow-hidden border-2 border-emerald-500/80 shadow-2xl bg-slate-900">
              <img
                src={student.photoUrl}
                alt={student.nameEn || student.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-2 right-2 bg-emerald-600 text-white p-1 rounded-full shadow">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>

            {/* 3. BELOW PHOTO: Roll Number + IS PRESENT */}
            <div>
              <h3 className="text-xl sm:text-2xl font-black font-mono text-emerald-400 tracking-wider">
                {student.rollNo} IS PRESENT
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                {student.department} · {student.batch || '2025 - 2029'}
              </p>
              <div className="text-[11px] font-mono text-slate-400 mt-1">
                Time: {scanTime}
              </div>
            </div>
          </div>
        )}

        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Done</span>
        </button>
      </div>
    </div>
  );
};
