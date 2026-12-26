import React, { useState } from 'react';
import { X, UserPlus, Image as ImageIcon } from 'lucide-react';
import { Student } from '../types';

interface AddStudentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddStudent: (newStudent: Student) => void;
  isTamil: boolean;
}

export const AddStudentModal: React.FC<AddStudentModalProps> = ({
  isOpen,
  onClose,
  onAddStudent,
  isTamil,
}) => {
  const [rollNo, setRollNo] = useState('');
  const [name, setName] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [departmentTa, setDepartmentTa] = useState('கணினி அறிவியல் மற்றும் பொறியியல்');
  const [batch, setBatch] = useState('2023 - 2027 (II Year)');
  const [section, setSection] = useState('A');
  const [photoUrl, setPhotoUrl] = useState('/src/assets/images/student_geerthika_1792834097606.jpg');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rollNo.trim() || !name.trim()) {
      alert(
        isTamil
          ? 'ரோல் எண் மற்றும் மாணவர் பெயர் கட்டாயம்!'
          : 'Roll number and student name are required!'
      );
      return;
    }

    const student: Student = {
      id: `stud-${Date.now()}`,
      rollNo: rollNo.trim().toUpperCase(),
      name: name.trim(),
      nameEn: nameEn.trim() || name.trim(),
      photoUrl,
      department,
      departmentTa,
      batch,
      section,
    };

    onAddStudent(student);
    onClose();
    // reset form
    setRollNo('');
    setName('');
    setNameEn('');
  };

  const handleImageFile = (e: React.ChangeEvent<HTMLInputElement>) => {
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-student-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in"
    >
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 text-slate-100 max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          aria-label={isTamil ? 'மூடுக' : 'Close'}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 mb-4">
          <div className="w-9 h-9 rounded-xl bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 flex items-center justify-center">
            <UserPlus className="w-5 h-5" />
          </div>
          <div>
            <h2 id="add-student-title" className="text-base font-bold text-white">
              {isTamil ? 'புதிய மாணவர் சேர்க்கை' : 'Add New Student'}
            </h2>
            <p className="text-xs text-slate-400">
              {isTamil
                ? 'புதிய மாணவர் விவரங்களை உள்ளிட்டு க்யூஆர் அடையாள அட்டையை உருவாக்கவும்'
                : 'Enter details to generate student QR identity card'}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Photo Preview & Upload */}
          <div className="flex items-center gap-4 p-3 bg-slate-950 rounded-xl border border-slate-800">
            <img
              src={photoUrl}
              alt="Student Preview"
              className="w-16 h-16 rounded-xl object-cover border border-slate-700 shrink-0"
            />
            <div className="flex-1">
              <label className="block text-[11px] text-slate-300 font-medium mb-1">
                {isTamil ? 'மாணவர் புகைப்படம்' : 'Student Photo'}
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageFile}
                className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-slate-800 file:text-slate-200 hover:file:bg-slate-700 cursor-pointer"
              />
            </div>
          </div>

          {/* Roll Number */}
          <div>
            <label className="block text-slate-300 font-medium mb-1">
              {isTamil ? 'ரோல் எண் (Roll Number)' : 'Roll Number'} *
            </label>
            <input
              type="text"
              required
              value={rollNo}
              onChange={(e) => setRollNo(e.target.value)}
              placeholder={isTamil ? 'எ.கா: 2024CS107' : 'e.g. 2024CS107'}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-emerald-500"
            />
          </div>

          {/* Names */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                {isTamil ? 'பெயர் (தமிழ்)' : 'Name (Tamil)'} *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="எ.கா: சஞ்சய் குமார்"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                {isTamil ? 'Name (English)' : 'Name (English)'}
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                placeholder="e.g. Sanjay Kumar"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Department */}
          <div>
            <label className="block text-slate-300 font-medium mb-1">
              {isTamil ? 'துறை' : 'Department'}
            </label>
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                if (e.target.value.includes('Computer')) {
                  setDepartmentTa('கணினி அறிவியல் மற்றும் பொறியியல்');
                } else if (e.target.value.includes('Information')) {
                  setDepartmentTa('தகவல் தொழில்நுட்பவியல்');
                } else if (e.target.value.includes('Electronics')) {
                  setDepartmentTa('மின்னணுவியல் மற்றும் தகவல் தொடர்பு');
                } else {
                  setDepartmentTa('இயந்திரப் பொறியியல்');
                }
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
            >
              <option value="Computer Science & Engineering">
                Computer Science & Engineering
              </option>
              <option value="Information Technology">
                Information Technology
              </option>
              <option value="Electronics & Communication">
                Electronics & Communication
              </option>
              <option value="Mechanical Engineering">
                Mechanical Engineering
              </option>
            </select>
          </div>

          {/* Batch & Section */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                {isTamil ? 'ஆண்டு / பிரிவு' : 'Batch'}
              </label>
              <input
                type="text"
                value={batch}
                onChange={(e) => setBatch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                {isTamil ? 'பிரிவு' : 'Section'}
              </label>
              <input
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          <div className="pt-3 flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl font-medium transition-colors"
            >
              {isTamil ? 'ரத்துசெய்' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="flex-1 py-2 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-semibold shadow transition-colors"
            >
              {isTamil ? 'மாணவரை சேர்' : 'Save Student'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
