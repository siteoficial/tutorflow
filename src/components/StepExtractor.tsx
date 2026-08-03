import React, { useEffect, useState } from 'react';
import { Sparkles, AlertCircle, CheckCircle2, ArrowRight, RotateCcw, ZapOff } from 'lucide-react';
import { TutorialStep, ActionType } from '../types';

interface StepExtractorProps {
  images: string[];
  titleHint?: string;
  onComplete: (steps: TutorialStep[], tutorialTitle: string) => void;
  onErrorFallback: (images: string[]) => void;
}

export const StepExtractor: React.FC<StepExtractorProps> = ({
  images,
  titleHint,
  onComplete,
  onErrorFallback,
}) => {
  const [statusText, setStatusText] = useState('Iniciando análise multimodal do Gemini AI...');
  const [progress, setProgress] = useState(15);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    analyzeWithGemini();
  }, [images]);

  const analyzeWithGemini = async () => {
    try {
      setStatusText('Enviando capturas de tela para o modelo Gemini 3.6 Flash...');
      setProgress(35);

      const response = await fetch('/api/analyze-frames', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          images,
          titleHint,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `Erro HTTP ${response.status}`);
      }

      setProgress(85);
      setStatusText('Formatando mapa de interações e hotspots...');

      const data = await response.json();
      const rawSteps = data.steps || [];

      // Map raw steps to full TutorialStep objects
      const finalSteps: TutorialStep[] = images.map((img, idx) => {
        const aiStep = rawSteps[idx] || {};

        return {
          id: `step_${idx + 1}_${Math.random().toString(36).substr(2, 5)}`,
          image: img,
          title: aiStep.title || `Passo ${idx + 1}: Interagir na Tela`,
          description: aiStep.description || `Clique na área destacada da tela para prosseguir.`,
          hotspot: {
            x: sanitizePercentage(aiStep.hotspot?.x, 40),
            y: sanitizePercentage(aiStep.hotspot?.y, 40),
            width: sanitizePercentage(aiStep.hotspot?.width, 20),
            height: sanitizePercentage(aiStep.hotspot?.height, 10),
          },
          actionType: validateActionType(aiStep.actionType),
          targetInputText: aiStep.targetInputText || '',
        };
      });

      setProgress(100);
      setStatusText('Análise concluída com sucesso!');

      setTimeout(() => {
        onComplete(
          finalSteps,
          titleHint || `Tutorial ${new Date().toLocaleDateString('pt-BR')}`
        );
      }, 600);
    } catch (err: any) {
      console.error('Erro na análise da IA:', err);
      setErrorMsg(
        err.message || 'Falha ao conectar com a API Gemini. Você pode editar os passos manualmente.'
      );
    }
  };

  const sanitizePercentage = (val: any, defaultVal: number): number => {
    const num = parseFloat(val);
    if (isNaN(num) || num < 0 || num > 100) return defaultVal;
    return Math.round(num * 10) / 10;
  };

  const validateActionType = (val: string): ActionType => {
    const valid: ActionType[] = ['click', 'input', 'hover', 'scroll', 'observe'];
    if (valid.includes(val as ActionType)) return val as ActionType;
    return 'click';
  };

  const handleRetry = () => {
    setErrorMsg(null);
    setProgress(15);
    setStatusText('Reagendando análise multimodal no Gemini AI...');
    analyzeWithGemini();
  };

  const handleManualFallback = () => {
    // Generate default steps with default hotspots so creator can manually edit
    const fallbackSteps: TutorialStep[] = images.map((img, idx) => ({
      id: `step_${idx + 1}`,
      image: img,
      title: `Passo ${idx + 1}`,
      description: 'Clique na área destacada para prosseguir.',
      hotspot: { x: 40, y: 40, width: 20, height: 10 },
      actionType: 'click',
    }));

    onComplete(
      fallbackSteps,
      titleHint || `Tutorial ${new Date().toLocaleDateString('pt-BR')}`
    );
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="rounded-3xl glass-card p-8 shadow-2xl">
        {!errorMsg ? (
          <div className="space-y-6">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500/25 to-violet-500/25 text-indigo-300 border border-indigo-400/30 shadow-lg shadow-indigo-500/20">
              <Sparkles className="h-10 w-10 animate-spin text-indigo-400" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-white">Analisando com Gemini Multimodal</h2>
              <p className="mt-2 text-sm text-slate-300/90">{statusText}</p>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-900/80 border border-white/10">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 via-violet-500 to-sky-400 transition-all duration-500 shadow-md"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between text-xs text-slate-400 font-mono">
                <span>Passo 1/2: Extração</span>
                <span>Passo 2/2: Detecção IA ({progress}%)</span>
              </div>
            </div>

            {/* Skip AI Button */}
            <div className="pt-2">
              <button
                onClick={handleManualFallback}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500/15 border border-amber-500/30 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-500/25 transition-all shadow-sm"
              >
                <ZapOff className="h-3.5 w-3.5 text-amber-400" />
                <span>Pular Análise com IA & Editar Manualmente (0 Tokens)</span>
              </button>
            </div>

            {/* Extracted Thumbnails Preview */}
            <div className="pt-4 border-t border-white/10">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                {images.length} Captura(s) Identificada(s)
              </div>
              <div className="flex justify-center gap-2 overflow-x-auto py-2">
                {images.slice(0, 5).map((img, idx) => (
                  <div key={idx} className="relative h-14 w-24 shrink-0 rounded-lg overflow-hidden border border-white/15">
                    <img src={img} alt={`Frame ${idx}`} className="h-full w-full object-cover" />
                    <span className="absolute bottom-1 right-1 rounded bg-slate-950/80 px-1 py-0.5 text-[10px] font-bold text-indigo-300">
                      #{idx + 1}
                    </span>
                  </div>
                ))}
                {images.length > 5 && (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg glass text-xs font-bold text-slate-300 border border-white/15">
                    +{images.length - 5}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 border border-amber-500/30">
              <AlertCircle className="h-8 w-8 text-amber-400" />
            </div>

            <div>
              <h2 className="text-lg font-bold text-white">Aviso na Análise da IA</h2>
              <p className="mt-2 text-xs text-amber-300/90">{errorMsg}</p>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row justify-center gap-3">
              <button
                onClick={handleRetry}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-3 text-xs font-bold text-white hover:from-indigo-500 hover:to-violet-500 transition-all shadow-lg shadow-indigo-500/25 border border-indigo-400/30"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Tentar Novamente com IA</span>
              </button>

              <button
                onClick={handleManualFallback}
                className="inline-flex items-center justify-center gap-2 rounded-xl glass border border-white/15 px-5 py-3 text-xs font-bold text-slate-200 hover:bg-white/10 transition-all shadow-sm"
              >
                <span>Continuar no Editor Manual</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
