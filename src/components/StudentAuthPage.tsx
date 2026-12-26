import React, { useState } from 'react';
import { UserPlus, LogIn, Upload, Image as ImageIcon, Trash2, CheckCircle2, User, ArrowRight, AlertCircle } from 'lucide-react';
import { Student } from '../types';

interface StudentAuthPageProps {
  students: Student[];
  onRegisterStudent: (newStudent: Student) => void;
  onLoginStudent: (rollNo: string) => boolean;
  onDeleteStudent: (studentId: string) => void;
  activeStudent: Student | null;
  onSelectActiveStudent: (student: Student) => void;
  onNavigateToScanner: () => void;
}

export const StudentAuthPage: React.FC<StudentAuthPageProps> = ({
  students,
  onRegisterStudent,
  onLoginStudent,
  onDeleteStudent,
  activeStudent,
  onSelectActiveStudent,
  onNavigateToScanner,
}) => {
  const [authMode, setAuthMode] = useState<'register' | 'login'>('register');

  // Register form state
  const [name, setName] = useState<string>('');
  const [rollSuffix, setRollSuffix] = useState<string>('');
  const [customRoll, setCustomRoll] = useState<string>('');
  const [isManualFullRoll, setIsManualFullRoll] = useState<boolean>(false);
  const [photoUrl, setPhotoUrl] = useState<string>('');
  const [department, setDepartment] = useState<string>('Computer Science & Engineering');

  // Login form state (Returning users)
  const [loginRollSuffix, setLoginRollSuffix] = useState<string>('');
  const [loginFullRoll, setLoginFullRoll] = useState<string>('');
  const [isLoginManualFull, setIsLoginManualFull] = useState<boolean>(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [unregisteredRoll, setUnregisteredRoll] = useState<string | null>(null);
  const [quickRegisterName, setQuickRegisterName] = useState<string>('');

  const computedRegisterRoll = isManualFullRoll
    ? customRoll.trim().toUpperCase()
    : `732925CSR${rollSuffix.trim().toUpperCase()}`;

  const computedLoginRoll = isLoginManualFull
    ? loginFullRoll.trim().toUpperCase()
    : `732925CSR${loginRollSuffix.trim().toUpperCase()}`;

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

  const handleRegisterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      alert('Please enter student name!');
      return;
    }

    const finalRoll = computedRegisterRoll.trim();
    if (!finalRoll || (!isManualFullRoll && finalRoll === '732925CSR')) {
      alert('Please enter a valid roll number!');
      return;
    }

    // Default avatar if no photo uploaded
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

    onRegisterStudent(newStudent);
    onSelectActiveStudent(newStudent);

    // Reset register form
    setName('');
    setRollSuffix('');
    setCustomRoll('');
    setPhotoUrl('');

    // Automatically navigate to scanner page
    onNavigateToScanner();
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);

    const finalRoll = computedLoginRoll.trim();
    if (!finalRoll || (!isLoginManualFull && finalRoll === '732925CSR')) {
      setLoginError('Please enter roll number to log in!');
      return;
    }

    const success = onLoginStudent(finalRoll);
    if (success) {
      setUnregisteredRoll(null);
      setLoginError(null);
      onNavigateToScanner();
    } else {
      setUnregisteredRoll(finalRoll);
      setLoginError(`Roll Number "${finalRoll}" is not registered yet.`);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Welcome & Mode Switch */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-white tracking-tight">
              Student Registration &amp; Login
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              First-time students register here. Returning students can log in with their Roll Number.
            </p>
          </div>

          {/* Toggle between Register and Login */}
          <div className="flex bg-slate-950 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                authMode === 'register'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>1st Time: Register</span>
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
                authMode === 'login'
                  ? 'bg-emerald-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>2nd Time: Login</span>
            </button>
          </div>
        </div>

        {/* Tab 1: Registration Form (1st time users) */}
        {authMode === 'register' && (
          <form onSubmit={handleRegisterSubmit} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

              {/* Roll Number */}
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
                    <div className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 font-mono font-bold text-sm tracking-wider select-none shrink-0">
                      732925CSR
                    </div>
                    <input
                      type="text"
                      maxLength={4}
                      value={rollSuffix}
                      onChange={(e) => setRollSuffix(e.target.value.toUpperCase())}
                      placeholder="__"
                      className="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 uppercase"
                    />
                    <span className="text-xs text-slate-400 font-mono font-semibold">
                      {computedRegisterRoll && computedRegisterRoll !== '732925CSR'
                        ? `= ${computedRegisterRoll}`
                        : ''}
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
            </div>

            {/* Photo Upload & Department Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Upload Photo */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Upload Student Photo
                </label>
                <div className="flex items-center gap-3 p-2.5 bg-slate-950 border border-slate-800 rounded-xl">
                  <div className="w-14 h-14 rounded-xl overflow-hidden border-2 border-slate-700 bg-slate-900 shrink-0 shadow flex items-center justify-center text-slate-600">
                    {photoUrl ? (
                      <img
                        src={photoUrl}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-600" />
                    )}
                  </div>
                  <div className="flex-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 cursor-pointer transition-colors shadow-sm">
                      <Upload className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Choose File</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <div className="text-[10px] text-slate-500 mt-1">
                      {photoUrl ? 'Photo uploaded' : 'Select passport/portrait image'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Department & Batch */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Department &amp; Batch
                </label>
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="Computer Science & Engineering">
                    Computer Science &amp; Engineering (Batch 2025 - 2029)
                  </option>
                  <option value="Information Technology">
                    Information Technology (Batch 2025 - 2029)
                  </option>
                  <option value="Electronics & Communication Engineering">
                    Electronics &amp; Communication (Batch 2025 - 2029)
                  </option>
                  <option value="Mechanical Engineering">
                    Mechanical Engineering (Batch 2025 - 2029)
                  </option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Register Student &amp; Open Scanner</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </form>
        )}

        {/* Tab 2: Login Form (Returning users) */}
        {authMode === 'login' && (
          <form onSubmit={handleLoginSubmit} className="mt-5 space-y-4 max-w-lg mx-auto">
            <div className="text-center pb-2">
              <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center mb-2">
                <LogIn className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-white">Student Login</h3>
              <p className="text-xs text-slate-400">
                Enter your registered Roll Number to log in and proceed to the scanner.
              </p>
            </div>

            {unregisteredRoll && (
              <div className="p-4 bg-amber-950/40 border border-amber-500/50 rounded-2xl space-y-3">
                <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
                  <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Roll Number &quot;{unregisteredRoll}&quot; is not registered yet!</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Enter your name below to register and open the scanner immediately:
                </p>

                <div className="space-y-2">
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      value={quickRegisterName}
                      onChange={(e) => setQuickRegisterName(e.target.value)}
                      placeholder="Enter student name (e.g. Kavya)"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        const finalName = quickRegisterName.trim() || `Student ${unregisteredRoll.slice(-2)}`;
                        const newStudent: Student = {
                          id: `stud-${Date.now()}`,
                          rollNo: unregisteredRoll,
                          name: finalName,
                          nameEn: finalName,
                          photoUrl: `data:image/svg+xml;utf8,${encodeURIComponent(
                            `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" viewBox="0 0 128 128">
                              <rect width="128" height="128" fill="#059669" rx="16"/>
                              <text x="50%" y="54%" font-family="Arial, sans-serif" font-size="44" font-weight="bold" fill="#ffffff" dominant-baseline="middle" text-anchor="middle">${(
                                finalName.slice(0, 2) || 'ST'
                              ).toUpperCase()}</text>
                            </svg>`
                          )}`,
                          collegeName: 'Velalar College of Engineering and Technology',
                          department: 'Computer Science & Engineering',
                          departmentTa: 'Computer Science & Engineering',
                          batch: '2025 - 2029',
                          section: 'A',
                        };
                        onRegisterStudent(newStudent);
                        onSelectActiveStudent(newStudent);
                        setUnregisteredRoll(null);
                        setLoginError(null);
                        setQuickRegisterName('');
                        onNavigateToScanner();
                      }}
                      className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs rounded-xl shadow transition-colors flex items-center justify-center gap-1.5"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>Register &amp; Open Scanner</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode('register');
                        if (unregisteredRoll.startsWith('732925CSR')) {
                          setRollSuffix(unregisteredRoll.replace('732925CSR', ''));
                          setIsManualFullRoll(false);
                        } else {
                          setCustomRoll(unregisteredRoll);
                          setIsManualFullRoll(true);
                        }
                        setUnregisteredRoll(null);
                        setLoginError(null);
                      }}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-colors"
                    >
                      Full Form
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-300">
                  Enter Roll Number <span className="text-emerald-400">*</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsLoginManualFull(!isLoginManualFull)}
                  className="text-[11px] text-emerald-400 hover:text-emerald-300 underline"
                >
                  {isLoginManualFull ? 'Use 732925CSR Prefix' : 'Edit Full Number'}
                </button>
              </div>

              {!isLoginManualFull ? (
                <div className="flex items-center gap-2">
                  <div className="px-3.5 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-emerald-400 font-mono font-bold text-sm tracking-wider select-none shrink-0">
                    732925CSR
                  </div>
                  <input
                    type="text"
                    maxLength={4}
                    value={loginRollSuffix}
                    onChange={(e) => setLoginRollSuffix(e.target.value.toUpperCase())}
                    placeholder="__"
                    className="w-24 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-center font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 uppercase"
                  />
                  <span className="text-xs text-slate-400 font-mono font-semibold">
                    {computedLoginRoll && computedLoginRoll !== '732925CSR'
                      ? `= ${computedLoginRoll}`
                      : ''}
                  </span>
                </div>
              ) : (
                <input
                  type="text"
                  value={loginFullRoll}
                  onChange={(e) => setLoginFullRoll(e.target.value.toUpperCase())}
                  placeholder="e.g. 732925CSR42"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 font-mono font-bold text-sm text-white focus:outline-none focus:border-emerald-500 uppercase"
                />
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>Login &amp; Open Scanner</span>
              <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </form>
        )}
      </div>

      {/* Registered Students Database Box */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-white">
              Registered Students ({students.length})
            </h3>
            <p className="text-xs text-slate-400">
              Database of registered student profiles verified during scanning
            </p>
          </div>

          {activeStudent && (
            <div className="px-3 py-1 rounded-lg bg-emerald-950/60 border border-emerald-800/60 text-emerald-400 text-xs font-mono font-semibold">
              Active: {activeStudent.rollNo}
            </div>
          )}
        </div>

        {students.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500">
            No students registered yet. Fill out the Register form above to get started.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {students.map((student) => {
              const isActive = activeStudent?.id === student.id;
              return (
                <div
                  key={student.id}
                  className={`bg-slate-950 border rounded-xl p-3.5 flex items-center justify-between gap-3 transition-colors ${
                    isActive ? 'border-emerald-500 ring-1 ring-emerald-500/50' : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={student.photoUrl}
                      alt={student.nameEn || student.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-xl object-cover border border-slate-700 shrink-0"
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
                      <div className="text-[9px] text-slate-500 font-mono">
                        {student.batch || '2025 - 2029'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectActiveStudent(student);
                        onNavigateToScanner();
                      }}
                      className="px-2.5 py-1 bg-emerald-950/60 hover:bg-emerald-900 border border-emerald-800/60 text-emerald-300 rounded-lg text-[11px] font-semibold transition-colors"
                      title="Select as active student and open scanner"
                    >
                      Scan
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Permanently delete student ${student.nameEn || student.name} (${student.rollNo}) and all attendance records?`
                          )
                        ) {
                          onDeleteStudent(student.id);
                        }
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded hover:bg-slate-800 transition-colors"
                      title="Remove student"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
