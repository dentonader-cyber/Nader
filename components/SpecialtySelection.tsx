import React from 'react';
import { SPECIALTIES } from '../constants';
import { Specialty } from '../types';

interface SpecialtySelectionProps {
  onSelect: (s: Specialty) => void;
}

const SpecialtySelection: React.FC<SpecialtySelectionProps> = ({ onSelect }) => {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 animate-fadeIn">
      <div className="text-center mb-8">
        <h2 className="text-3xl md:text-4xl font-bold text-yellow-400 mb-4 glow-text">مرحلة التخصص (الماجستير)</h2>
        <p className="text-xl text-gray-200">لقد اجتزت مرحلة الطبيب العام. اختر مسارك التخصصي لإكمال الرحلة نحو الدكتوراة.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-5xl">
        {SPECIALTIES.map((spec) => (
          <button
            key={spec}
            onClick={() => onSelect(spec)}
            className="p-6 glass-panel rounded-xl hover:bg-indigo-900/80 transition-all duration-300 border border-transparent hover:border-yellow-500 group relative overflow-hidden"
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
            <span className="text-lg font-bold text-white group-hover:text-yellow-300">{spec}</span>
          </button>
        ))}
      </div>
    </div>
  );
};

export default SpecialtySelection;