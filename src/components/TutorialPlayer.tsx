import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Sparkles,
  RotateCcw,
  Share2,
  CheckCircle2,
  ArrowRight,
  MousePointer,
  Keyboard,
  Volume2,
  VolumeX,
  Info,
  AlertTriangle,
  Link,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { TutorialStep, ActionType } from '../types';

interface TutorialPlayerProps {
  steps: TutorialStep[];
  title: string;
  onExit: () => void;
  onOpenShareModal?: () => void;
}

export const TutorialPlayer: React.FC<TutorialPlayerProps> = ({
  steps,
  title,
  onExit,
  onOpenShareModal,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [shake, setShake] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [inputText, setInputText] = useState('');
  const [selectValue, setSelectValue] = useState('');
  const [dateValue, setDateValue] = useState('');
  const [imageLoaded, setImageLoaded] = useState(false);

  const imgRef = useRef<HTMLImageElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const activeInputRef = useRef<HTMLInputElement | HTMLSelectElement | null>(null);

  const currentStep = steps[currentIndex];

  useEffect(() => {
    setImageLoaded(false);
    setInputText('');
    setSelectValue('');
    setDateValue('');
    setTimeout(() => {
      activeInputRef.current?.focus();
    }, 100);
  }, [currentIndex]);

  useEffect(() => {
    if (isCompleted) {
      triggerConfetti();
    }
  }, [isCompleted]);

  const triggerConfetti = () => {
    try {
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e', '#fbbf24'],
      });
      setTimeout(() => {
        confetti({
          particleCount: 50,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e', '#fbbf24'],
        });
        confetti({
          particleCount: 50,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e', '#fbbf24'],
        });
      }, 250);
    } catch (e) {
      // Ignore if canvas-confetti environment issue
    }
  };

  const playSound = (type: 'success' | 'error') => {
    if (!soundEnabled) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (type === 'success') {
        osc.frequency.setValueAtTime(587.33, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else {
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.setValueAtTime(180, ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25);
        osc.start();
        osc.stop(ctx.currentTime + 0.25);
      }
    } catch (e) {
      // Ignore WebAudio restrictions
    }
  };

  const handleNextStep = () => {
    playSound('success');
    if (currentIndex + 1 < steps.length) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const handleIncorrectClick = () => {
    if (currentStep?.stepType === 'info' || currentStep?.stepType === 'warning') return;
    playSound('error');
    setShake(true);
    setTimeout(() => setShake(false), 500);

    if (activeInputRef.current) {
      setTimeout(() => {
        activeInputRef.current?.focus();
      }, 50);
    }
  };

  const handleHotspotClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (currentStep.actionType === 'click') {
      handleNextStep();
    }
  };

  const handleInputSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentStep.actionType === 'input' && inputText.trim()) {
      handleNextStep();
    }
  };

  const handleSelectChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    setSelectValue(val);
    if (!val) return;

    if (currentStep.targetSelectValue) {
      if (val === currentStep.targetSelectValue) {
        handleNextStep();
      }
    } else {
      handleNextStep();
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setDateValue(val);
  };

  const handleRestart = () => {
    setIsCompleted(false);
    setCurrentIndex(0);
  };

  if (!currentStep) return null;

  const totalSteps = steps.length;
  const progressPercent = Math.round(((currentIndex + 1) / totalSteps) * 100);
  const isInfo = currentStep.stepType === 'info';
  const isWarning = currentStep.stepType === 'warning';

  return (
    <div className="fixed inset-0 z-50 flex flex-col mesh-bg text-white select-none overflow-hidden">
      {/* Top Floating Control Bar */}
      <div className="absolute top-0 left-0 right-0 z-40 flex h-14 items-center justify-between border-b border-white/10 glass bg-slate-900/40 px-6 backdrop-blur-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-extrabold text-xs border border-indigo-400/30 shadow-sm">
            TF
          </div>
          <span className="text-xs font-bold text-slate-200 truncate max-w-xs">{title}</span>
        </div>

        {/* Progress Display */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-300">
              Passo <span className="text-indigo-400">{currentIndex + 1}</span> de {totalSteps}
            </span>
            <div className="h-2 w-32 overflow-hidden rounded-full bg-slate-900/80 border border-white/10">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400 transition-all duration-300 shadow-md"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1.5 rounded-lg text-slate-300 hover:bg-white/10 transition-colors cursor-pointer"
            title={soundEnabled ? 'Silenciar áudio' : 'Ativar áudio'}
          >
            {soundEnabled ? <Volume2 className="h-4 w-4 text-indigo-400" /> : <VolumeX className="h-4 w-4 text-slate-500" />}
          </button>

          <button
            onClick={onExit}
            className="inline-flex items-center gap-1.5 rounded-xl glass border border-white/15 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 transition-all shadow-sm cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
            <span>Sair do Tutorial</span>
          </button>
        </div>
      </div>

      {/* Main Fullscreen Interactive Stage */}
      <div
        ref={containerRef}
        onClick={handleIncorrectClick}
        className={`relative flex-1 flex items-center justify-center overflow-hidden pt-14 p-6 ${
          shake ? 'animate-shake' : ''
        }`}
      >
        {isInfo ? (
          /* Info Card View (Styled like user's green attachment) */
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-emerald-400/50 bg-[#e6f4ea] p-8 text-slate-900 shadow-2xl animate-fade-in"
          >
            <div className="flex items-start gap-4 mb-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#b7e4c7] text-[#064e3b] shadow-md border border-emerald-300/60">
                <Info className="h-6 w-6" />
              </div>
              <div className="flex-1 space-y-2">
                {currentStep.title && (
                  <h3 className="text-lg font-extrabold text-emerald-950">{currentStep.title}</h3>
                )}
                <p className="text-base font-medium leading-relaxed text-emerald-950/90 whitespace-pre-wrap">
                  {currentStep.description}
                </p>
                {currentStep.cardImageUrl && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-emerald-300/60 bg-emerald-900/10 p-1">
                    <img
                      src={currentStep.cardImageUrl}
                      alt="Imagem de apoio"
                      className="w-full max-h-60 object-contain rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleNextStep}
                className="inline-flex items-center gap-2 rounded-xl bg-[#34a853] px-6 py-3 text-sm font-bold text-white hover:bg-[#2e9648] transition-all shadow-lg shadow-emerald-600/20 border border-emerald-400/40 cursor-pointer"
              >
                <span>Entendi / Continuar</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : isWarning ? (
          /* Warning Card View (Styled like user's red attachment) */
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl rounded-2xl border border-red-300 bg-[#fce8e6] p-8 text-slate-900 shadow-2xl animate-fade-in"
          >
            <div className="flex items-start gap-4 mb-6">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#ea4335] text-white shadow-lg">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="text-lg font-extrabold text-red-950">
                  *{currentStep.title || 'Atenção'}
                </h3>
                <p className="text-base font-medium leading-relaxed text-red-950/90 whitespace-pre-wrap">
                  {currentStep.description}
                </p>
                {currentStep.cardImageUrl && (
                  <div className="mt-3 overflow-hidden rounded-xl border border-red-300/60 bg-red-900/10 p-1">
                    <img
                      src={currentStep.cardImageUrl}
                      alt="Imagem de alerta"
                      className="w-full max-h-60 object-contain rounded-lg"
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleNextStep}
                className="inline-flex items-center gap-2 rounded-xl bg-[#ea4335] px-6 py-3 text-sm font-bold text-white hover:bg-[#d9382a] transition-all shadow-lg shadow-red-600/20 border border-red-400/40 cursor-pointer"
              >
                <span>Entendi / Continuar</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          /* Standard Screenshot Step View */
          <div className="relative max-w-full max-h-full flex items-center justify-center">
            <img
              ref={imgRef}
              src={currentStep.image}
              alt="Step Screenshot"
              onLoad={() => setImageLoaded(true)}
              className="max-w-full max-h-[calc(100vh-56px)] object-contain block shadow-2xl transition-opacity duration-300"
            />

            {/* Dark Overlay Cutout SVG */}
            {imageLoaded && (
              <div
                className="absolute inset-0 bg-slate-950/65 transition-all duration-300 pointer-events-none"
                style={{
                  clipPath: `polygon(
                    0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%,
                    ${currentStep.hotspot.x}% ${currentStep.hotspot.y}%,
                    ${currentStep.hotspot.x}% ${currentStep.hotspot.y + currentStep.hotspot.height}%,
                    ${currentStep.hotspot.x + currentStep.hotspot.width}% ${currentStep.hotspot.y + currentStep.hotspot.height}%,
                    ${currentStep.hotspot.x + currentStep.hotspot.width}% ${currentStep.hotspot.y}%,
                    ${currentStep.hotspot.x}% ${currentStep.hotspot.y}%
                  )`,
                }}
              />
            )}

            {/* Interactive Hotspot Box */}
            {imageLoaded && (
              <div
                onClick={handleHotspotClick}
                className={`absolute cursor-pointer rounded-none border-2 border-indigo-400 bg-indigo-500/25 shadow-xl shadow-indigo-500/50 transition-all ${
                  currentStep.actionType === 'click' ? 'animate-pulse' : ''
                }`}
                style={{
                  left: `${currentStep.hotspot.x}%`,
                  top: `${currentStep.hotspot.y}%`,
                  width: `${currentStep.hotspot.width}%`,
                  height: `${currentStep.hotspot.height}%`,
                }}
              >
                {/* Input Overlay field */}
                {currentStep.actionType === 'input' && (
                  <form onSubmit={handleInputSubmit} onClick={(e) => e.stopPropagation()} className="w-full h-full relative flex items-center">
                    <input
                      ref={(el) => { activeInputRef.current = el; }}
                      type="text"
                      autoFocus
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder={currentStep.targetInputText ? `Digite '${currentStep.targetInputText}'` : 'Digite aqui...'}
                      className="w-full h-full rounded-md glass-input border-2 border-indigo-400 px-2.5 py-1 text-xs text-white placeholder-slate-400 focus:outline-none shadow-2xl"
                    />
                  </form>
                )}

                {/* Select Overlay field */}
                {currentStep.actionType === 'select' && (
                  <div onClick={(e) => e.stopPropagation()} className="w-full h-full relative flex items-center">
                    <select
                      ref={(el) => { activeInputRef.current = el; }}
                      value={selectValue}
                      onChange={handleSelectChange}
                      className="w-full h-full rounded-md glass-input border-2 border-indigo-400 px-2 py-0.5 text-xs font-semibold text-white bg-slate-900 shadow-2xl focus:outline-none cursor-pointer [&>option]:bg-slate-900 [&>option]:text-white"
                    >
                      <option value="" disabled>-- Selecione uma opção --</option>
                      {(currentStep.selectOptions || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Date Overlay field */}
                {currentStep.actionType === 'date' && (
                  <div onClick={(e) => e.stopPropagation()} className="w-full h-full relative flex items-center">
                    <input
                      ref={(el) => { activeInputRef.current = el; }}
                      type="date"
                      value={dateValue}
                      onClick={(e) => {
                        try {
                          (e.currentTarget as HTMLInputElement).showPicker?.();
                        } catch (_) {}
                      }}
                      onChange={handleDateChange}
                      className="w-full h-full rounded-md glass-input border-2 border-indigo-400 px-2 py-0.5 text-xs font-semibold text-white bg-slate-900 shadow-2xl focus:outline-none cursor-pointer [color-scheme:dark]"
                    />
                  </div>
                )}

                {/* Hover Trigger */}
                {currentStep.actionType === 'hover' && (
                  <div
                    onMouseEnter={() => setTimeout(handleNextStep, 300)}
                    className="w-full h-full flex items-center justify-center text-[10px] font-bold text-indigo-200 bg-indigo-500/30 rounded"
                  >
                    Passe o mouse
                  </div>
                )}
              </div>
            )}

            {/* Tooltip Speech Balloon (Orientação ao Usuário) */}
            {imageLoaded && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute z-40 max-w-sm rounded-2xl glass-card border border-indigo-400/40 p-4 text-white shadow-2xl backdrop-blur-2xl transition-all duration-300 animate-fade-in"
                style={(() => {
                  const hs = currentStep.hotspot;
                  const style: React.CSSProperties = {};

                  // Vertical placement: If hotspot is in lower half (> 50%), place ABOVE hotspot
                  if (hs.y > 50) {
                    const bottomPct = Math.min(96, Math.max(2, (100 - hs.y) + 2));
                    style.bottom = `${bottomPct}%`;
                    style.top = 'auto';
                  } else {
                    const topPct = Math.min(96, Math.max(2, hs.y + hs.height + 2));
                    style.top = `${topPct}%`;
                    style.bottom = 'auto';
                  }

                  // Horizontal placement: If hotspot is near right edge (> 60%), align right edge
                  if (hs.x > 60) {
                    const rightPct = Math.min(96, Math.max(2, 100 - (hs.x + hs.width)));
                    style.right = `${rightPct}%`;
                    style.left = 'auto';
                  } else {
                    const leftPct = Math.min(65, Math.max(2, hs.x));
                    style.left = `${leftPct}%`;
                    style.right = 'auto';
                  }

                  return style;
                })()}
              >
                {/* Header with Title on Left and Avançar Button on Top Right Corner */}
                <div className="flex items-center justify-between gap-3 mb-2 pb-1 border-b border-white/10">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-300 min-w-0">
                    <MousePointer className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    <span className="truncate">{currentStep.title || `Passo ${currentIndex + 1}`}</span>
                  </div>

                  {(currentStep.actionType === 'input' || currentStep.actionType === 'date' || currentStep.actionType === 'observe' || currentStep.actionType === 'scroll') && (
                    <button
                      onClick={handleNextStep}
                      disabled={
                        (currentStep.actionType === 'input' && !inputText.trim()) ||
                        (currentStep.actionType === 'date' && (!dateValue || (currentStep.targetDateValue ? dateValue !== currentStep.targetDateValue : false)))
                      }
                      className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
                        (currentStep.actionType === 'input' && !inputText.trim()) ||
                        (currentStep.actionType === 'date' && (!dateValue || (currentStep.targetDateValue ? dateValue !== currentStep.targetDateValue : false)))
                          ? 'bg-slate-800 text-slate-500 border-slate-700/50 cursor-not-allowed opacity-60'
                          : 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white border-indigo-400/40 shadow-md cursor-pointer hover:scale-105 active:scale-95'
                      }`}
                      title={
                        currentStep.actionType === 'input' && !inputText.trim()
                          ? 'Digite no campo destacado para avançar'
                          : currentStep.actionType === 'date' && !dateValue
                          ? 'Selecione uma data para avançar'
                          : 'Avançar para a próxima etapa'
                      }
                    >
                      <span>Avançar</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <p className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto pr-1">
                  {currentStep.description}
                </p>

                {currentStep.cardImageUrl && (
                  <div className="mt-2.5 overflow-hidden rounded-xl border border-white/10 bg-black/40 p-1">
                    <img
                      src={currentStep.cardImageUrl}
                      alt="Imagem do card"
                      className="w-full max-h-48 object-contain rounded-lg"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Completion Modal */}
      {isCompleted && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 animate-fade-in">
          <div className="w-full max-w-md rounded-3xl glass-card border border-white/15 p-8 text-center shadow-2xl">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-emerald-500/20 to-indigo-500/20 text-emerald-300 border border-emerald-500/30 mb-5 shadow-lg shadow-emerald-500/10">
              <Sparkles className="h-10 w-10 text-emerald-400" />
            </div>

            <h2 className="text-2xl font-extrabold text-white">Tutorial Concluído!</h2>
            <p className="mt-2 text-xs text-slate-300/80 leading-relaxed">
              Você completou com sucesso todos os {totalSteps} passos do tutorial interativo <span className="font-semibold text-slate-100">"{title}"</span>.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              <button
                onClick={handleRestart}
                className="inline-flex items-center justify-center gap-2 rounded-xl glass border border-white/15 py-3 text-xs font-bold text-slate-200 hover:bg-white/10 transition-all cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Refazer Tutorial</span>
              </button>

              {onOpenShareModal && (
                <button
                  onClick={onOpenShareModal}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3 text-xs font-bold text-white hover:from-indigo-500 hover:to-violet-500 transition-all shadow-lg shadow-indigo-500/25 border border-indigo-400/30 cursor-pointer"
                >
                  <Share2 className="h-4 w-4" />
                  <span>Compartilhar / Exportar</span>
                </button>
              )}

              <button
                onClick={onExit}
                className="py-2 text-xs text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                Voltar à lista de tutoriais
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

