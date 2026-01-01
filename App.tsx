import React, { useState, useEffect } from 'react';
import { GameState, GameStage, Player, Specialty, Question } from './types';
import { generateQuestionAI } from './services/geminiService';
import { STAGE_THRESHOLDS, getStageName } from './constants';
import GameScreen from './components/GameScreen';
import Leaderboard from './components/Leaderboard';
import SpecialtySelection from './components/SpecialtySelection';

// Helper to save/load leaderboard
const loadLeaderboard = (): Player[] => {
  const stored = localStorage.getItem('doctorate_leaderboard');
  return stored ? JSON.parse(stored) : [];
};

const saveScore = (player: Player) => {
  const current = loadLeaderboard();
  const updated = [...current, player];
  localStorage.setItem('doctorate_leaderboard', JSON.stringify(updated));
  return updated;
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    status: 'START',
    currentQuestionIndex: 0,
    questions: [],
    score: 0,
    playerName: '',
    selectedSpecialty: null,
    loading: false,
    error: null
  });

  const [leaderboard, setLeaderboard] = useState<Player[]>(loadLeaderboard());
  const [nameInput, setNameInput] = useState('');
  const [showLeaderboard, setShowLeaderboard] = useState(false);

  // Pre-load logic: We fetch ONE question at a time to keep it fresh and responsive to context
  const fetchQuestion = async (index: number, specialty: Specialty | null) => {
    setGameState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const q = await generateQuestionAI(index, specialty);
      setGameState(prev => ({
        ...prev,
        questions: [q], // We only keep the current active question
        loading: false
      }));
    } catch (err) {
      setGameState(prev => ({ ...prev, loading: false, error: "Failed to load question" }));
    }
  };

  // Start Game
  const handleStartGame = async () => {
    if (!nameInput.trim()) return;
    setGameState(prev => ({
      ...prev,
      status: 'PLAYING',
      playerName: nameInput,
      currentQuestionIndex: 0,
      score: 0,
      selectedSpecialty: null
    }));
    await fetchQuestion(0, null);
  };

  // Handle Answer
  const handleAnswer = async (isCorrect: boolean) => {
    if (isCorrect) {
      const nextIndex = gameState.currentQuestionIndex + 1;
      
      // Check for Specialty Selection Stage (After Q15)
      if (nextIndex === STAGE_THRESHOLDS.PRACTITIONER_END + 1) { // 15
        setGameState(prev => ({
          ...prev,
          currentQuestionIndex: nextIndex,
          score: nextIndex,
          status: 'SPECIALTY_SELECT',
          questions: [] // Clear previous
        }));
        return;
      }

      // Check for Win (After Q25)
      if (nextIndex > STAGE_THRESHOLDS.PHD_END) { // 25
         handleGameOver(true);
         return;
      }

      // Normal Progression
      setGameState(prev => ({
         ...prev,
         currentQuestionIndex: nextIndex,
         score: nextIndex
      }));
      
      // Fetch next
      await fetchQuestion(nextIndex, gameState.selectedSpecialty);

    } else {
      handleGameOver(false);
    }
  };

  const handleSpecialtySelect = async (spec: Specialty) => {
    setGameState(prev => ({
      ...prev,
      selectedSpecialty: spec,
      status: 'PLAYING'
    }));
    // Fetch Q16 with specialty
    await fetchQuestion(gameState.currentQuestionIndex, spec);
  };

  const handleGameOver = (victory: boolean) => {
    const finalStage = getStageName(gameState.currentQuestionIndex - (victory ? 1 : 0));
    
    const newPlayer: Player = {
      name: gameState.playerName,
      score: gameState.score,
      date: new Date().toISOString().split('T')[0],
      specialty: gameState.selectedSpecialty || undefined,
      title: victory ? 'D.Sc. (الدكتوراة)' : finalStage
    };
    
    const newBoard = saveScore(newPlayer);
    setLeaderboard(newBoard);

    setGameState(prev => ({
      ...prev,
      status: victory ? 'VICTORY' : 'GAME_OVER'
    }));
  };

  const handleReset = () => {
    setGameState({
      status: 'START',
      currentQuestionIndex: 0,
      questions: [],
      score: 0,
      playerName: '',
      selectedSpecialty: null,
      loading: false,
      error: null
    });
    setNameInput('');
    setShowLeaderboard(false);
  };

  // --- Render ---

  if (showLeaderboard) {
    return <Leaderboard players={leaderboard} onBack={() => setShowLeaderboard(false)} />;
  }

  // Start Screen
  if (gameState.status === 'START') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-slate-900 via-[#020617] to-black">
        <div className="max-w-3xl w-full text-center space-y-8 animate-fadeIn">
          {/* Logo / Title Area */}
          <div className="relative group cursor-default">
            <div className="absolute -inset-1 bg-gradient-to-r from-yellow-600 to-yellow-300 rounded-full blur opacity-25 group-hover:opacity-75 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative px-7 py-6 bg-black ring-1 ring-gray-900/5 rounded-full leading-none flex items-top justify-center space-x-6">
              <h1 className="text-5xl md:text-7xl font-extrabold text-transparent bg-clip-text bg-gradient-to-b from-yellow-300 to-yellow-700 font-cairo drop-shadow-sm">
                من سيربح الدكتوراة
              </h1>
            </div>
          </div>
          
          <p className="text-gray-400 text-lg">تصميم: نادر النجار</p>

          <div className="bg-white/5 backdrop-blur-lg p-8 rounded-2xl border border-white/10 shadow-2xl">
            <h3 className="text-xl text-yellow-100 mb-6">أدخل اسمك لتبدأ الرحلة الأكاديمية</h3>
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="اسم الطبيب/ة"
              className="w-full p-4 bg-gray-900/50 border border-gray-600 rounded-lg text-white text-center text-xl focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 outline-none transition-all mb-6"
            />
            
            <div className="flex flex-col md:flex-row gap-4 justify-center">
              <button
                onClick={handleStartGame}
                disabled={!nameInput.trim()}
                className={`px-8 py-4 rounded-full font-bold text-lg transition-all transform hover:scale-105 ${
                  nameInput.trim() 
                  ? 'bg-gradient-to-r from-yellow-600 to-yellow-500 text-black shadow-[0_0_20px_rgba(234,179,8,0.4)]' 
                  : 'bg-gray-700 text-gray-500 cursor-not-allowed'
                }`}
              >
                ابدأ اللعبة
              </button>
              
              <button
                onClick={() => setShowLeaderboard(true)}
                className="px-8 py-4 rounded-full font-bold text-lg border border-indigo-500 text-indigo-300 hover:bg-indigo-900/50 transition-all"
              >
                لوحة الشرف
              </button>
            </div>
          </div>
          
          <div className="text-sm text-gray-600 mt-8">
            مسابقة حصرية لطلبة وخريجي طب وجراحة الفم والأسنان
          </div>
        </div>
      </div>
    );
  }

  // Specialty Selection
  if (gameState.status === 'SPECIALTY_SELECT') {
    return <SpecialtySelection onSelect={handleSpecialtySelect} />;
  }

  // Game Over / Victory
  if (gameState.status === 'GAME_OVER' || gameState.status === 'VICTORY') {
    const isVictory = gameState.status === 'VICTORY';
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 text-center">
        <div className="glass-panel p-10 rounded-2xl max-w-2xl w-full border-t-4 border-b-4 border-yellow-500">
          <h1 className={`text-5xl font-bold mb-4 ${isVictory ? 'text-yellow-400 glow-text' : 'text-red-500'}`}>
            {isVictory ? 'ألف مبروك يا دكتور!' : 'انتهت اللعبة'}
          </h1>
          
          {isVictory && (
             <div className="text-6xl my-6 animate-bounce">🎓</div>
          )}

          <p className="text-2xl text-white mb-2">{gameState.playerName}</p>
          <p className="text-xl text-gray-400 mb-6">
            وصلت إلى مرحلة: <span className="text-yellow-500 font-bold">{getStageName(gameState.score)}</span>
          </p>
          
          {isVictory && (
             <p className="text-green-400 mb-8 text-lg">لقد حصلت على درجة الدكتوراة في {gameState.selectedSpecialty}</p>
          )}

          <div className="flex justify-center gap-4">
            <button
              onClick={handleReset}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-full font-bold transition-all"
            >
              لعب مرة أخرى
            </button>
            <button
              onClick={() => { handleReset(); setShowLeaderboard(true); }}
              className="px-8 py-3 border border-gray-500 hover:bg-white/10 text-white rounded-full font-bold transition-all"
            >
              المتصدرين
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Playing
  return (
    <GameScreen 
      gameState={gameState} 
      onAnswer={handleAnswer} 
      onTimeExpired={() => handleAnswer(false)} 
    />
  );
};

export default App;