import React from 'react';
import { Player } from '../types';

interface LeaderboardProps {
  players: Player[];
  onBack: () => void;
}

const Leaderboard: React.FC<LeaderboardProps> = ({ players, onBack }) => {
  // Sort players by score (desc) then date (desc)
  const sortedPlayers = [...players].sort((a, b) => b.score - a.score);

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 w-full max-w-2xl mx-auto">
      <h2 className="text-3xl font-bold text-yellow-500 mb-6 glow-text font-cairo">لوحة الشرف (أفضل المتصدرين)</h2>
      
      <div className="w-full glass-panel rounded-xl overflow-hidden mb-8">
        <table className="w-full text-right">
          <thead className="bg-indigo-900/50 text-yellow-400">
            <tr>
              <th className="p-4">الترتيب</th>
              <th className="p-4">الاسم</th>
              <th className="p-4">اللقب/المستوى</th>
              <th className="p-4">التخصص</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-700">
            {sortedPlayers.slice(0, 10).map((player, idx) => (
              <tr key={idx} className="hover:bg-white/5 transition-colors">
                <td className="p-4 font-bold text-center text-yellow-600">{idx + 1}</td>
                <td className="p-4 font-semibold">{player.name}</td>
                <td className="p-4 text-sm text-gray-300">{player.title}</td>
                <td className="p-4 text-xs text-gray-400">{player.specialty || '-'}</td>
              </tr>
            ))}
            {sortedPlayers.length === 0 && (
              <tr>
                <td colSpan={4} className="p-8 text-center text-gray-400">لا يوجد متصدرين حتى الآن</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <button 
        onClick={onBack}
        className="px-8 py-3 bg-gradient-to-r from-blue-600 to-blue-800 rounded-full text-white font-bold hover:from-blue-500 hover:to-blue-700 transition-all border border-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.5)]"
      >
        عودة للقائمة الرئيسية
      </button>
    </div>
  );
};

export default Leaderboard;