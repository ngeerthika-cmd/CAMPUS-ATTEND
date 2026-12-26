import React, { useState } from 'react';
import { UserPlus, Upload, CheckCircle2, User, Camera, Trash2, Image as ImageIcon } from 'lucide-react';
import { Student } from '../types';

interface StudentRegisterFormProps {
  students: Student[];
  onSaveStudent: (student: Student) => void;
  onDeleteStudent: (studentId: string) => void;
}

export const StudentRegisterForm: React.FC<StudentRegisterFormProps> = ({
  students,
  onSaveStudent,
  onDeleteStudent,
}) => {
  const [name, setName] = useState<string>('');
  const [rollSuffix, setRollSuffix] = useState<string>('');
  const [customRoll, setCustomRoll] = useState<string>('');
  const [isManualFullRoll, setIsManualFullRoll] = useState<boolean>(false);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [department, setDepartment] = useState<string>('Computer Science & Engineering');

  const computedRollNo = isManualFullRoll
    ? customRoll.trim().toUpperCase()
    : `732925CSR${rollSuffix.trim().toUpperCase()}`;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setPhotoUrl(event.target.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter student name!');
      return;
    }

    const finalRoll = computedRollNo.trim();
    if (!finalRoll || finalRoll === '732925CSR') {
      alert('Please enter roll number (732925CSR__)!');
      return;
    }

    // Generate fallback avatar if no photo uploaded
    const finalPhoto =
      photoUrl ||
      `data:image/svg+xml;utf8,${encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
          <rect width="128" height="128" fill="#059669" rx="16"/>
          <text x="50%" y="54%" font-family="Arial, sans-serif" font-size="44" font-weight="bold" fill="#ffffff" dominant-baseline="middle" text-anchor="middle">${(
            name.slice(0, 2) || 'ST'
          ).toUpperCase()}</text>
        </svg>`
      )}`;

    const newStudent: Student = {
      id: `stud-${Date.now()}`,
      rollNo: finalRoll,
      name: name.trim(),
      nameEn: name.trim(),
      photoUrl: finalPhoto,
      collegeName: 'Velalar College of Engineering and Technology',
      department: department,
      departmentTa: department,
      batch: '2025 - 2029',
      section: 'A',
    };

    onSaveStudent(newStudent);
    setName('');
    setRollSuffix('');
    setCustomRoll('');
    setPhotoUrl('');
  };

  return (
    <div className="space-y-6">
      {/* Registration Form Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-xl">
        <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-800">
          <div className="w-10 h-10 rounded-xl bg-emerald-600/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">
              1. Register Student Details
            </h2>
            <p className="text-xs text-slate-400">
              Enter name, roll number (732925CSR__), and upload photo
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Student Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Student Name <span className="text-emerald-400">*</span>
            </label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter student name (e.g. Kavya)"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 font-medium"
              />
            </div>
          </div>

          {/* Roll Number Input (Format: 732925CSR__) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-300">
                Roll Number <span className="text-emerald-400">*</span>
              </label>
              <button
                type="button"
                onClick={() => setIsManualFullRoll(!isManualFullRoll)}
                className="text-[11px] text-emerald-400 hover:text-emerald-300 underline"
              >
                {isManualFullRoll ? 'Use 732925CSR Prefix' : 'Edit Full Number'}
              </button>
            </div>

            {!isManualFullRoll ? (
              <div className="flex items-center gap-2">
                {/* Prefix Badge */}
                <div className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 font-mono font-bold text-sm tracking-wider select-none shrink-0">
                  732925CSR
                </div>
                {/* Last Digits Input */}
                <input
                  type="text"
                  maxLength={4}
                  value={rollSuffix}
                  onChange={(e) => setRollSuffix(e.target.value.toUpperCase())}
                  placeholder="__"
                  className="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 uppercase"
                />
                <span className="text-xs text-slate-400 font-mono font-semibold">
                  {computedRollNo && computedRollNo !== '732925CSR' ? `= ${computedRollNo}` : ''}
                </span>
              </div>
            ) : (
              <input
                type="text"
                value={customRoll}
                onChange={(e) => setCustomRoll(e.target.value.toUpperCase())}
                placeholder="e.g. 732925CSR42"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 uppercase"
              />
            )}
          </div>

          {/* Upload Student Photo */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Upload Student Photo
            </label>
            <div className="flex items-center gap-4 p-3 bg-slate-950 border border-slate-800 rounded-xl">
              <div className="w-16 h-16 rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-900 shrink-0 shadow flex items-center justify-center text-slate-600">
                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Preview"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <ImageIcon className="w-7 h-7 text-slate-600" />
                )}
              </div>

              <div className="flex-1 space-y-1.5">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 cursor-pointer transition-colors shadow-sm">
                  <Upload className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Choose Photo File</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                <div className="text-[11px] text-slate-500">
                  {photoUrl ? 'Photo loaded successfully' : 'Select a student portrait image'}
                </div>
              </div>
            </div>
          </div>

          {/* Department Selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Computer Science & Engineering">
                Computer Science & Engineering
              </option>
              <option value="Information Technology">
                Information Technology
              </option>
              <option value="Electronics & Communication Engineering">
                Electronics & Communication Engineering
              </option>
              <option value="Mechanical Engineering">
                Mechanical Engineering
              </option>
            </select>
          </div>

          {/* Save Button */}
          <button
            type="submit"
            className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Save Student Details</span>
          </button>
        </form>
      </div>

      {/* Saved Database List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white">
              Saved Students ({students.length})
            </h3>
            <p className="text-[11px] text-slate-400">
              Details saved here will be displayed upon scanning
            </p>
          </div>
        </div>

        {students.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            No students saved yet. Fill the form above and click &quot;Save Student Details&quot;.
          </div>
        ) : (
          <div className="space-y-3">
            {students.map((student) => (
              <div
                key={student.id}
                className="bg-slate-950 border border-slate-800 hover:border-emerald-500/50 rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={student.photoUrl}
                    alt={student.nameEn}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-xl object-cover border border-emerald-500/40 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      {student.nameEn || student.name}
                    </div>
                    <div className="text-xs font-mono font-bold text-emerald-400 tracking-wider">
                      {student.rollNo}
                    </div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {student.department}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onDeleteStudent(student.id)}
                    className="p-1.5 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition-colors"
                    title="Remove student"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
