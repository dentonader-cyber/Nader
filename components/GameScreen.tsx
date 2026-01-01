import React, { useState, useEffect, useRef } from 'react';
import { GameState, Question } from '../types';
import { getStageName, getTimerDuration, TOTAL_QUESTIONS } from '../constants';
import { generateVoiceOver, getDeepDiveContent } from '../services/geminiService';

interface GameScreenProps {
  gameState: GameState;
  onAnswer: (isCorrect: boolean) => void;
  onTimeExpired: () => void;
}

// Helper component for Bilingual Text
const BilingualText = ({ text, className = "", secondaryClassName = "text-indigo-200" }: { text: string, className?: string, secondaryClassName?: string }) => {
  const parts = text.split('\n');
  const ar = parts[0];
  const en = parts.slice(1).join(' '); // Join remaining parts if any

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <span dir="rtl" lang="ar">{ar}</span>
      {en && <span dir="ltr" lang="en" className={`font-sans opacity-90 text-[0.8em] font-light ${secondaryClassName}`}>{en}</span>}
    </div>
  );
};

const GameScreen: React.FC<GameScreenProps> = ({ gameState, onAnswer, onTimeExpired }) => {
  const { questions, currentQuestionIndex, loading, error } = gameState;
  const currentQuestion = questions[0];
  
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isResultShown, setIsResultShown] = useState(false);
  const [timeLeft, setTimeLeft] = useState(getTimerDuration(currentQuestionIndex));
  
  // Audio State
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  // Search Grounding State
  const [deepDiveData, setDeepDiveData] = useState<{ text: string, groundingChunks: any[] } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  
  // Reset for new question
  useEffect(() => {
    setTimeLeft(getTimerDuration(currentQuestionIndex));
    setSelectedOption(null);
    setIsConfirmed(false);
    setIsResultShown(false);
    setDeepDiveData(null);
    setIsSearching(false);
  }, [currentQuestionIndex, currentQuestion]);

  // Timer Logic
  useEffect(() => {
    if (loading || isResultShown || isConfirmed) return; // Stop timer when confirmed or result shown

    if (timeLeft <= 0) {
      onTimeExpired();
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeLeft, loading, isResultShown, isConfirmed, onTimeExpired]);

  const handleOptionClick = (index: number) => {
    if (isConfirmed) return;
    setSelectedOption(index);
  };

  const handleConfirm = () => {
    if (selectedOption === null) return;
    setIsConfirmed(true);
    
    // Reveal delay
    setTimeout(() => {
      setIsResultShown(true);
    }, 1500);
  };

  const handleNext = () => {
     if (selectedOption === null) return;
     const correct = selectedOption === currentQuestion?.correctIndex;
     onAnswer(correct);
  };

  // TTS Handler
  const handlePlayAudio = async () => {
    if (isPlayingAudio || !currentQuestion) return;
    
    setIsAudioLoading(true);
    try {
      // Create a clean text for reading by replacing newlines with pauses
      const cleanText = currentQuestion.text.replace(/\n/g, '. ') + ". Options: " + currentQuestion.options.map(o => o.replace(/\n/g, ' ')).join('. ');
      
      const audioBuffer = await generateVoiceOver(cleanText);
      
      if (audioBuffer) {
        if (!audioContextRef.current) {
          audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        const ctx = audioContextRef.current;
        const decodedBuffer = await ctx.decodeAudioData(audioBuffer);
        const source = ctx.createBufferSource();
        source.buffer = decodedBuffer;
        source.connect(ctx.destination);
        source.onended = () => setIsPlayingAudio(false);
        source.start(0);
        setIsPlayingAudio(true);
      }
    } catch (e) {
      console.error("Audio Playback Failed", e);
    } finally {
      setIsAudioLoading(false);
    }
  };

  // Search Grounding Handler
  const handleDeepDive = async () => {
    if (!currentQuestion) return;
    setIsSearching(true);
    // Use the whole text (Ar+En) for context
    const data = await getDeepDiveContent(currentQuestion.text + " " + currentQuestion.explanation);
    setDeepDiveData(data as any);
    setIsSearching(false);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center animate-pulse">
        <div className="w-16 h-16 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin mb-4"></div>
        <h2 className="text-2xl font-bold text-yellow-400">جاري إحضار السؤال...</h2>
        <p className="text-gray-400 mt-2">استخدام Gemini Intelligence للتدقيق العلمي...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen text-center">
        <h2 className="text-red-500 text-2xl font-bold mb-4">حدث خطأ</h2>
        <p>{error}</p>
        <button onClick={() => window.location.reload()} className="mt-4 px-6 py-2 bg-blue-600 rounded">إعادة تحميل</button>
      </div>
    );
  }

  if (!currentQuestion) return null;

  return (
    <div className="flex flex-col min-h-screen w-full max-w-5xl mx-auto p-4 relative">
      {/* Header Info */}
      <div className="flex justify-between items-center mb-6 text-sm md:text-base glass-panel p-3 rounded-lg">
        <div className="flex flex-col">
           <span className="text-gray-400">المرحلة</span>
           <span className="font-bold text-yellow-400">{getStageName(currentQuestionIndex)}</span>
        </div>
        <div className="flex flex-col items-center">
           <div className={`text-3xl font-bold font-mono ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
             {timeLeft}
           </div>
           <span className="text-xs text-gray-500">الثواني المتبقية</span>
        </div>
        <div className="flex flex-col items-end">
           <span className="text-gray-400">السؤال</span>
           <span className="font-bold text-white">{currentQuestionIndex + 1} <span className="text-gray-500">/ {TOTAL_QUESTIONS}</span></span>
        </div>
      </div>

      {/* Question Card */}
      <div className="flex-grow flex flex-col justify-center mb-8 relative">
        <div className="w-full glass-panel border-2 border-indigo-500/50 p-6 md:p-10 rounded-2xl mb-8 shadow-[0_0_30px_rgba(79,70,229,0.2)] text-center relative overflow-hidden group">
            {/* Audio Button */}
            <button 
              onClick={handlePlayAudio}
              disabled={isPlayingAudio || isAudioLoading}
              className={`absolute top-4 left-4 p-3 rounded-full transition-colors z-20 ${isPlayingAudio ? 'bg-green-500 text-white animate-pulse' : 'bg-indigo-800 text-gray-300 hover:bg-indigo-700'}`}
              title="قراءة السؤال"
            >
              {isAudioLoading ? (
                 <svg className="animate-spin h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                 </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                </svg>
              )}
            </button>

            {/* Decorative Grid */}
            <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none"></div>
            
            <div className="relative z-10 text-2xl md:text-3xl font-bold leading-relaxed text-white font-cairo">
              <BilingualText text={currentQuestion.text} secondaryClassName="text-indigo-200 mt-2 block" />
            </div>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {currentQuestion.options.map((opt, idx) => {
            let statusClass = "bg-indigo-950 hover:bg-indigo-800 border-indigo-700";
            
            if (isConfirmed && isResultShown) {
               if (idx === currentQuestion.correctIndex) {
                 statusClass = "bg-green-600 border-green-400 animate-pulse shadow-[0_0_20px_rgba(34,197,94,0.6)]";
               } else if (idx === selectedOption) {
                 statusClass = "bg-red-600 border-red-400";
               } else {
                 statusClass = "bg-gray-800 opacity-50";
               }
            } else if (idx === selectedOption) {
              statusClass = "bg-yellow-600 border-yellow-400 text-white shadow-[0_0_15px_rgba(234,179,8,0.5)]";
            }

            return (
              <button
                key={idx}
                onClick={() => handleOptionClick(idx)}
                disabled={isConfirmed}
                className={`
                  relative p-4 md:p-6 rounded-xl border-2 transition-all duration-200 
                  text-lg font-semibold text-right flex items-center group
                  ${statusClass}
                `}
              >
                <span className="bg-indigo-900/50 w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-full ml-4 text-sm border border-white/20">
                  {['أ', 'ب', 'ج', 'د'][idx]}
                </span>
                <span className="flex-grow">
                   <BilingualText text={opt} className="items-start text-right" secondaryClassName="text-gray-300" />
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Controls / Explanation Area */}
      <div className="min-h-[160px] flex items-center justify-center pb-8">
        {!isConfirmed && (
          <button
            onClick={handleConfirm}
            disabled={selectedOption === null}
            className={`
              px-12 py-4 rounded-full text-xl font-bold tracking-wider uppercase transition-all
              ${selectedOption !== null 
                ? 'bg-gradient-to-r from-yellow-600 to-yellow-500 text-black hover:scale-105 shadow-[0_0_20px_rgba(234,179,8,0.4)]' 
                : 'bg-gray-700 text-gray-500 cursor-not-allowed'}
            `}
          >
            تثبيت الإجابة
          </button>
        )}

        {isResultShown && (
           <div className="w-full glass-panel p-6 rounded-xl border-t-4 border-green-500 animate-fadeIn">
              <h3 className="text-green-400 font-bold mb-2 text-xl">التفسير العلمي:</h3>
              <div className="text-gray-200 text-base md:text-lg mb-4 leading-relaxed">
                 <BilingualText text={currentQuestion.explanation} secondaryClassName="text-gray-400 mt-2 block" />
              </div>
              <div className="text-sm text-gray-400 text-left mb-4" dir="ltr">Ref: {currentQuestion.reference}</div>
              
              {/* Deep Dive Section */}
              <div className="mb-4">
                 {!deepDiveData && !isSearching && (
                   <button 
                     onClick={handleDeepDive}
                     className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-2 transition-colors"
                   >
                     <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                     </svg>
                     تحقق من المعلومات عبر Google (Live Grounding)
                   </button>
                 )}
                 
                 {isSearching && <span className="text-sm text-yellow-500 animate-pulse">جاري البحث في المصادر الطبية...</span>}

                 {deepDiveData && (
                   <div className="bg-black/30 p-4 rounded-lg border border-gray-700 mt-2">
                     <h4 className="text-yellow-500 font-bold text-sm mb-2">نتائج البحث الموثقة (Google Grounding):</h4>
                     <p className="text-sm text-gray-300 mb-3">{deepDiveData.text}</p>
                     <div className="flex flex-wrap gap-2">
                       {deepDiveData.groundingChunks.map((chunk, i) => (
                         chunk.web?.uri ? (
                            <a key={i} href={chunk.web.uri} target="_blank" rel="noreferrer" className="text-xs bg-indigo-900/50 text-indigo-200 px-2 py-1 rounded hover:bg-indigo-800 truncate max-w-[200px] border border-indigo-700">
                              🔗 {chunk.web.title || "مصدر خارجي"}
                            </a>
                         ) : null
                       ))}
                     </div>
                   </div>
                 )}
              </div>

              <button 
                onClick={handleNext}
                className="w-full bg-green-700 hover:bg-green-600 text-white py-3 rounded-lg font-bold transition-colors shadow-lg"
              >
                السؤال التالي
              </button>
           </div>
        )}
      </div>
    </div>
  );
};

export default GameScreen;