import React, { useState, useRef, useEffect } from 'react';
import {
  GripVertical,
  Trash2,
  Copy,
  Plus,
  Play,
  Save,
  MousePointer,
  Type,
  Eye,
  EyeOff,
  Move,
  Sliders,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Image as ImageIcon,
  CheckCircle2,
  Info,
  AlertTriangle,
  Link,
  ChevronDown,
  FolderOutput,
} from 'lucide-react';
import { TutorialStep, ActionType, Hotspot, Tutorial, StepType } from '../types';
import { exportProjectJson } from '../lib/projectImport';

interface StepEditorProps {
  steps: TutorialStep[];
  title: string;
  onSave: (tutorial: Tutorial) => void;
  onTestPlayer: (steps: TutorialStep[], title: string) => void;
}

export const StepEditor: React.FC<StepEditorProps> = ({
  steps: initialSteps,
  title: initialTitle,
  onSave,
  onTestPlayer,
}) => {
  const [tutorialTitle, setTutorialTitle] = useState(initialTitle || 'Meu Tutorial Interativo');
  const [tutorialDesc, setTutorialDesc] = useState('Tutorial guiado interativo.');
  const [steps, setSteps] = useState<TutorialStep[]>(initialSteps);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [isDraggingHotspot, setIsDraggingHotspot] = useState(false);
  const [isResizingHotspot, setIsResizingHotspot] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [initialHotspot, setInitialHotspot] = useState<Hotspot>({ x: 40, y: 40, width: 20, height: 10 });

  // Drag and drop steps reordering state
  const [draggedStepIdx, setDraggedStepIdx] = useState<number | null>(null);
  const [dragOverStepIdx, setDragOverStepIdx] = useState<number | null>(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [rawOptionsText, setRawOptionsText] = useState<string>('');

  const imageContainerRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentStep = steps[selectedIndex] || steps[0];

  useEffect(() => {
    if (currentStep) {
      setRawOptionsText((currentStep.selectOptions || []).join('\n'));
    }
  }, [currentStep?.id, currentStep?.actionType]);

  useEffect(() => {
    if (steps.length === 0) {
      setSteps([
        {
          id: `step_${Date.now()}`,
          image: createBlankCanvasImage(),
          title: 'Passo 1',
          description: 'Descreva este passo aqui.',
          hotspot: { x: 40, y: 40, width: 20, height: 10 },
          actionType: 'click',
          stepType: 'screen',
        },
      ]);
    }
  }, []);

  const createBlankCanvasImage = (): string => {
    const canvas = document.createElement('canvas');
    canvas.width = 1280;
    canvas.height = 720;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Nova Tela do Passo', 520, 360);
    return canvas.toDataURL('image/png');
  };

  const handleUpdateStep = (updates: Partial<TutorialStep>) => {
    setSteps((prev) =>
      prev.map((s, idx) => (idx === selectedIndex ? { ...s, ...updates } : s))
    );
  };

  const handleUpdateHotspot = (hotspotUpdates: Partial<Hotspot>) => {
    if (!currentStep) return;
    const newHotspot = { ...currentStep.hotspot, ...hotspotUpdates };
    newHotspot.x = Math.max(0, Math.min(100 - newHotspot.width, newHotspot.x));
    newHotspot.y = Math.max(0, Math.min(100 - newHotspot.height, newHotspot.y));
    newHotspot.width = Math.max(3, Math.min(100, newHotspot.width));
    newHotspot.height = Math.max(3, Math.min(100, newHotspot.height));

    handleUpdateStep({ hotspot: newHotspot });
  };

  const moveStep = (index: number, direction: 'up' | 'down') => {
    const newSteps = [...steps];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSteps.length) return;

    const temp = newSteps[index];
    newSteps[index] = newSteps[targetIndex];
    newSteps[targetIndex] = temp;

    setSteps(newSteps);
    setSelectedIndex(targetIndex);
  };

  const handleReorderSteps = (from: number, to: number) => {
    if (from === to) return;
    const newSteps = [...steps];
    const [moved] = newSteps.splice(from, 1);
    newSteps.splice(to, 0, moved);
    setSteps(newSteps);
    setSelectedIndex(to);
  };

  const duplicateStep = (index: number) => {
    const stepToCopy = steps[index];
    const newStep: TutorialStep = {
      ...stepToCopy,
      id: `step_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
      title: `${stepToCopy.title} (Cópia)`,
    };

    const newSteps = [...steps];
    newSteps.splice(index + 1, 0, newStep);
    setSteps(newSteps);
    setSelectedIndex(index + 1);
  };

  const deleteStep = (index: number) => {
    if (steps.length <= 1) return;
    const newSteps = steps.filter((_, idx) => idx !== index);
    setSteps(newSteps);
    setSelectedIndex(Math.max(0, index - 1));
  };

  const addStep = (type: StepType) => {
    setShowAddMenu(false);
    let newStep: TutorialStep;

    if (type === 'info') {
      newStep = {
        id: `step_${Date.now()}`,
        image: createBlankCanvasImage(),
        title: 'Informação',
        description: 'Digite aqui a explicação ou contexto necessário para o usuário.',
        hotspot: { x: 40, y: 40, width: 20, height: 10 },
        actionType: 'observe',
        stepType: 'info',
      };
    } else if (type === 'warning') {
      newStep = {
        id: `step_${Date.now()}`,
        image: createBlankCanvasImage(),
        title: 'Atenção',
        description: 'Antes de começar este tutorial, lembre-se de verificar esta condição importante.',
        hotspot: { x: 40, y: 40, width: 20, height: 10 },
        actionType: 'observe',
        stepType: 'warning',
      };
    } else {
      newStep = {
        id: `step_${Date.now()}`,
        image: createBlankCanvasImage(),
        title: `Passo ${steps.length + 1}`,
        description: 'Digite aqui a instrução para o usuário.',
        hotspot: { x: 40, y: 40, width: 20, height: 10 },
        actionType: 'click',
        stepType: 'screen',
      };
    }

    setSteps([...steps, newStep]);
    setSelectedIndex(steps.length);
  };

  const handleCustomImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const reader = new FileReader();
      reader.onload = () => {
        handleUpdateStep({ image: reader.result as string });
      };
      reader.readAsDataURL(e.target.files[0]);
    }
  };

  const handleMouseDownHotspot = (e: React.MouseEvent, isResize: boolean) => {
    e.stopPropagation();
    if (!imageContainerRef.current) return;
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialHotspot({ ...currentStep.hotspot });

    if (isResize) {
      setIsResizingHotspot(true);
    } else {
      setIsDraggingHotspot(true);
    }
  };

  const handleMouseMoveContainer = (e: React.MouseEvent) => {
    if (!imageContainerRef.current || (!isDraggingHotspot && !isResizingHotspot)) return;

    const rect = imageContainerRef.current.getBoundingClientRect();
    const deltaX = ((e.clientX - dragStart.x) / rect.width) * 100;
    const deltaY = ((e.clientY - dragStart.y) / rect.height) * 100;

    if (isDraggingHotspot) {
      handleUpdateHotspot({
        x: Math.round((initialHotspot.x + deltaX) * 10) / 10,
        y: Math.round((initialHotspot.y + deltaY) * 10) / 10,
      });
    } else if (isResizingHotspot) {
      handleUpdateHotspot({
        width: Math.round((initialHotspot.width + deltaX) * 10) / 10,
        height: Math.round((initialHotspot.height + deltaY) * 10) / 10,
      });
    }
  };

  const handleMouseUpContainer = () => {
    setIsDraggingHotspot(false);
    setIsResizingHotspot(false);
  };

  const handleSaveTutorial = () => {
    const fullTutorial: Tutorial = {
      id: `tut_${Date.now()}`,
      title: tutorialTitle,
      description: tutorialDesc,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      coverImage: steps[0]?.image || '',
      steps,
    };
    onSave(fullTutorial);
  };

  if (!currentStep) return null;

  const currentStepType = currentStep.stepType || 'screen';

  return (
    <div className="flex h-[calc(100vh-64px)] w-full overflow-hidden text-slate-100">
      {/* Left Sidebar: Step List */}
      <div className="flex w-80 shrink-0 flex-col border-r border-white/10 glass bg-slate-900/40 backdrop-blur-xl">
        <div className="border-b border-white/10 p-4">
          <input
            type="text"
            value={tutorialTitle}
            onChange={(e) => setTutorialTitle(e.target.value)}
            className="w-full rounded-xl glass-input px-3 py-2 text-sm font-bold text-white transition-all"
            placeholder="Título do Tutorial"
          />
          <div className="mt-2.5 flex items-center justify-between text-xs text-slate-400 relative">
            <span>{steps.length} passo(s) (arraste para reordenar)</span>

            <div className="relative">
              <button
                onClick={() => setShowAddMenu(!showAddMenu)}
                className="inline-flex items-center gap-1 rounded-lg bg-indigo-500/20 px-2.5 py-1 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-500/30 font-semibold transition-all cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Novo Passo</span>
                <ChevronDown className="h-3 w-3 ml-0.5" />
              </button>

              {/* Add Step Type Dropdown Menu */}
              {showAddMenu && (
                <div className="absolute right-0 top-8 z-50 w-56 rounded-2xl glass-card border border-white/20 p-2 shadow-2xl bg-slate-900/95 backdrop-blur-2xl animate-fade-in space-y-1">
                  <button
                    onClick={() => addStep('screen')}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 hover:bg-indigo-600/30 hover:text-white transition-all text-left cursor-pointer"
                  >
                    <ImageIcon className="h-4 w-4 text-indigo-400" />
                    <div>
                      <div className="font-bold">Tela com Imagem</div>
                      <div className="text-[10px] text-slate-400">Passo interativo com print</div>
                    </div>
                  </button>

                  <button
                    onClick={() => addStep('info')}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 hover:text-emerald-200 transition-all text-left cursor-pointer"
                  >
                    <Info className="h-4 w-4 text-emerald-400" />
                    <div>
                      <div className="font-bold">Card Informativo</div>
                      <div className="text-[10px] text-emerald-400/80">Card verde explicativo</div>
                    </div>
                  </button>

                  <button
                    onClick={() => addStep('warning')}
                    className="w-full flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-all text-left cursor-pointer"
                  >
                    <AlertTriangle className="h-4 w-4 text-red-400" />
                    <div>
                      <div className="font-bold">Card de Atenção</div>
                      <div className="text-[10px] text-red-400/80">Card vermelho de alerta</div>
                    </div>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* List of Steps with Drag & Drop */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {steps.map((step, idx) => {
            const isInfo = step.stepType === 'info';
            const isWarning = step.stepType === 'warning';

            return (
              <div
                key={step.id}
                draggable
                onDragStart={(e) => {
                  setDraggedStepIdx(idx);
                  e.dataTransfer.setData('text/plain', idx.toString());
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverStepIdx(idx);
                }}
                onDragEnd={() => {
                  setDraggedStepIdx(null);
                  setDragOverStepIdx(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  if (draggedStepIdx !== null && draggedStepIdx !== idx) {
                    handleReorderSteps(draggedStepIdx, idx);
                  }
                  setDraggedStepIdx(null);
                  setDragOverStepIdx(null);
                }}
                onClick={() => setSelectedIndex(idx)}
                className={`group relative flex items-center gap-2.5 rounded-2xl border p-2.5 transition-all cursor-grab active:cursor-grabbing select-none ${
                  selectedIndex === idx
                    ? 'border-indigo-400 bg-indigo-500/20 shadow-lg shadow-indigo-500/15'
                    : 'border-white/10 glass hover:border-white/20 hover:bg-white/10'
                } ${
                  dragOverStepIdx === idx ? 'border-2 border-indigo-400 bg-indigo-500/30 scale-[1.02]' : ''
                } ${draggedStepIdx === idx ? 'opacity-40' : ''}`}
              >
                {/* Drag Grip Handle */}
                <div className="text-slate-500 hover:text-slate-300 cursor-grab active:cursor-grabbing p-0.5">
                  <GripVertical className="h-4 w-4" />
                </div>

                {/* Thumbnail / Icon Badge */}
                <div
                  className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-xl border flex items-center justify-center ${
                    isInfo
                      ? 'border-emerald-500/40 bg-emerald-950/80 text-emerald-400'
                      : isWarning
                      ? 'border-red-500/40 bg-red-950/80 text-red-400'
                      : 'border-white/15 bg-slate-950'
                  }`}
                >
                  {isInfo ? (
                    <Info className="h-6 w-6" />
                  ) : isWarning ? (
                    <AlertTriangle className="h-6 w-6" />
                  ) : (
                    <img src={step.image} alt="" className="h-full w-full object-cover" />
                  )}
                  <span className="absolute bottom-1 right-1 rounded bg-slate-950/90 px-1 py-0.5 text-[9px] font-bold text-indigo-300">
                    #{idx + 1}
                  </span>
                </div>

                {/* Title & Type */}
                <div className="flex-1 min-w-0">
                  <h4 className="truncate text-xs font-bold text-slate-200">
                    {step.title || `Passo ${idx + 1}`}
                  </h4>
                  <p className="truncate text-[11px] text-slate-400 mt-0.5">{step.description}</p>
                  <span
                    className={`inline-block mt-1 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider border ${
                      isInfo
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                        : isWarning
                        ? 'bg-red-500/20 text-red-300 border-red-500/30'
                        : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'
                    }`}
                  >
                    {isInfo ? 'Informativo' : isWarning ? 'Atenção' : step.actionType}
                  </span>
                </div>

                {/* Arrow actions */}
                <div className="opacity-0 group-hover:opacity-100 transition-opacity flex flex-col gap-0.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveStep(idx, 'up');
                    }}
                    disabled={idx === 0}
                    className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Mover para cima"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      moveStep(idx, 'down');
                    }}
                    disabled={idx === steps.length - 1}
                    className="p-1 text-slate-400 hover:text-white disabled:opacity-30 cursor-pointer"
                    title="Mover para baixo"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Buttons */}
        <div className="border-t border-white/10 p-4 space-y-2">
          <button
            onClick={() => onTestPlayer(steps, tutorialTitle)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl glass border border-white/15 py-2 text-xs font-bold text-slate-200 hover:bg-white/10 transition-all shadow-sm cursor-pointer"
          >
            <Play className="h-4 w-4 text-indigo-400 fill-indigo-400" />
            <span>Testar no Player Imersivo</span>
          </button>

          <button
            onClick={() =>
              exportProjectJson({
                id: `tut_${Date.now()}`,
                title: tutorialTitle,
                description: tutorialDesc,
                createdAt: Date.now(),
                updatedAt: Date.now(),
                steps,
              })
            }
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-all shadow-sm cursor-pointer"
            title="Baixar backup do arquivo de projeto (.tutorflow) para reabrir futuramente"
          >
            <FolderOutput className="h-4 w-4 text-emerald-400" />
            <span>Baixar Projeto (.tutorflow)</span>
          </button>

          <button
            onClick={handleSaveTutorial}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-2.5 text-xs font-bold text-white hover:from-indigo-500 hover:to-violet-500 transition-all shadow-lg shadow-indigo-500/25 border border-indigo-400/30 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            <span>Salvar e Compartilhar</span>
          </button>
        </div>
      </div>

      {/* Main Workspace Canvas */}
      <div
        className="flex-1 flex flex-col items-center justify-center p-6 overflow-hidden relative"
        onMouseMove={handleMouseMoveContainer}
        onMouseUp={handleMouseUpContainer}
      >
        <div className="mb-3 flex items-center justify-between w-full max-w-4xl px-2 text-xs text-slate-300/80">
          <span className="flex items-center gap-1.5 font-medium text-slate-200">
            {currentStepType === 'info' ? (
              <><Info className="h-4 w-4 text-emerald-400" /> Card Informativo verde (estilo explicação):</>
            ) : currentStepType === 'warning' ? (
              <><AlertTriangle className="h-4 w-4 text-red-400" /> Card de Atenção vermelho (estilo aviso):</>
            ) : (
              <><Move className="h-4 w-4 text-indigo-400" /> Arraste o retângulo roxo para definir a área de clique:</>
            )}
          </span>

          {currentStepType === 'screen' && (
            <>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl glass border border-white/15 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/15 transition-all cursor-pointer"
              >
                <ImageIcon className="h-3.5 w-3.5 text-indigo-300" />
                <span>Trocar Imagem do Passo</span>
              </button>
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleCustomImageUpload} className="hidden" />
            </>
          )}
        </div>

        {/* Display Area */}
        {currentStepType === 'info' ? (
          /* Info Card Preview (Styled like Image 1) */
          <div className="w-full max-w-2xl rounded-2xl border border-emerald-500/40 bg-[#e6f4ea] p-6 text-slate-900 shadow-2xl transition-all my-auto">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#b7e4c7] text-[#064e3b] shadow-sm">
                <Info className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-2">
                {currentStep.title && (
                  <h3 className="text-base font-bold text-emerald-950">{currentStep.title}</h3>
                )}
                <p className="text-sm font-medium leading-relaxed text-emerald-950/90 whitespace-pre-wrap">
                  {currentStep.description || 'Digite aqui a explicação informativa do seu tutorial.'}
                </p>
              </div>
            </div>
          </div>
        ) : currentStepType === 'warning' ? (
          /* Warning Card Preview (Styled like Image 2) */
          <div className="w-full max-w-2xl rounded-2xl border border-red-300 bg-[#fce8e6] p-6 text-slate-900 shadow-2xl transition-all my-auto">
            <div className="flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#ea4335] text-white shadow-md">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div className="flex-1 space-y-2">
                <h3 className="text-base font-bold text-red-950">
                  *{currentStep.title || 'Atenção'}
                </h3>
                <p className="text-sm font-medium leading-relaxed text-red-950/90 whitespace-pre-wrap">
                  {currentStep.description || 'Antes de começar este tutorial, lembre-se desta recomendação importante.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          /* Interactive Screen Shot Canvas */
          <div
            ref={imageContainerRef}
            className="relative max-w-4xl max-h-[calc(100vh-220px)] rounded-none overflow-hidden border border-white/20 bg-black shadow-2xl select-none"
          >
            <img
              src={currentStep.image}
              alt="Step Screenshot"
              className="max-w-full max-h-[calc(100vh-220px)] object-contain block pointer-events-none"
            />

            {/* Dark Overlay with cutout */}
            <div
              className="absolute inset-0 bg-slate-950/60 pointer-events-none"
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

            {/* Interactive Hotspot Box */}
            <div
              onMouseDown={(e) => handleMouseDownHotspot(e, false)}
              className="absolute cursor-move rounded-none border-2 border-indigo-400 bg-indigo-500/25 shadow-xl shadow-indigo-500/50 transition-shadow hover:bg-indigo-500/35"
              style={{
                left: `${currentStep.hotspot.x}%`,
                top: `${currentStep.hotspot.y}%`,
                width: `${currentStep.hotspot.width}%`,
                height: `${currentStep.hotspot.height}%`,
              }}
            >
              {/* Action Label Badge */}
              <div className="absolute -top-7 left-0 rounded-lg bg-indigo-600 border border-indigo-400/40 px-2 py-0.5 text-[10px] font-bold text-white shadow-lg">
                🎯 Hotspot ({currentStep.actionType})
              </div>

              {/* Resize Handle */}
              <div
                onMouseDown={(e) => handleMouseDownHotspot(e, true)}
                className="absolute -bottom-2 -right-2 h-5 w-5 cursor-nwse-resize rounded-full bg-indigo-400 border-2 border-white shadow hover:scale-125 transition-transform"
                title="Arrastar para redimensionar"
              />
            </div>
          </div>
        )}
      </div>

      {/* Right Sidebar: Step Properties & Controls */}
      <div className="w-80 shrink-0 border-l border-white/10 glass bg-slate-900/40 backdrop-blur-xl p-5 overflow-y-auto space-y-6">
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center justify-between">
            <span>Propriedades do Passo #{selectedIndex + 1}</span>
            <div className="flex gap-1">
              <button
                onClick={() => duplicateStep(selectedIndex)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                title="Duplicar passo"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                onClick={() => deleteStep(selectedIndex)}
                disabled={steps.length <= 1}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-red-500/20 hover:text-red-400 disabled:opacity-30 transition-colors cursor-pointer"
                title="Excluir passo"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </h3>

          {/* Step Category Selection */}
          <div className="space-y-1.5 mb-4">
            <label className="text-xs font-medium text-slate-300">Estilo do Passo</label>
            <div className="grid grid-cols-3 gap-1.5">
              <button
                onClick={() => handleUpdateStep({ stepType: 'screen' })}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[10px] font-bold transition-all cursor-pointer ${
                  currentStepType === 'screen'
                    ? 'border-indigo-400 bg-indigo-500/30 text-white'
                    : 'border-white/10 glass text-slate-400 hover:bg-white/10'
                }`}
              >
                <ImageIcon className="h-4 w-4 mb-1" />
                <span>Com Imagem</span>
              </button>

              <button
                onClick={() => handleUpdateStep({ stepType: 'info' })}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[10px] font-bold transition-all cursor-pointer ${
                  currentStepType === 'info'
                    ? 'border-emerald-400 bg-emerald-500/30 text-emerald-200'
                    : 'border-white/10 glass text-slate-400 hover:bg-white/10'
                }`}
              >
                <Info className="h-4 w-4 mb-1 text-emerald-400" />
                <span>Informativo</span>
              </button>

              <button
                onClick={() => handleUpdateStep({ stepType: 'warning' })}
                className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[10px] font-bold transition-all cursor-pointer ${
                  currentStepType === 'warning'
                    ? 'border-red-400 bg-red-500/30 text-red-200'
                    : 'border-white/10 glass text-slate-400 hover:bg-white/10'
                }`}
              >
                <AlertTriangle className="h-4 w-4 mb-1 text-red-400" />
                <span>Atenção</span>
              </button>
            </div>
          </div>

          {/* Title Input */}
          <div className="space-y-1.5 mb-4">
            <label className="text-xs font-medium text-slate-300">Título do Passo</label>
            <input
              type="text"
              value={currentStep.title}
              onChange={(e) => handleUpdateStep({ title: e.target.value })}
              className="w-full rounded-xl glass-input px-3 py-2 text-xs font-semibold text-white focus:outline-none"
            />
          </div>

          {/* Description Textarea */}
          <div className="space-y-1.5 mb-4">
            <label className="text-xs font-medium text-slate-300">
              {currentStepType === 'screen' ? 'Orientação ao Usuário' : 'Texto do Card'}
            </label>
            <textarea
              rows={4}
              value={currentStep.description}
              onChange={(e) => handleUpdateStep({ description: e.target.value })}
              className="w-full rounded-xl glass-input px-3 py-2 text-xs text-slate-200 focus:outline-none resize-none"
            />
          </div>

          {/* Card Auxiliary Image Option */}
          <div className="space-y-1.5 mb-4">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-300">
                Imagem de Apoio no Card (Opcional)
              </label>
              {currentStep.cardImageUrl && (
                <button
                  type="button"
                  onClick={() => handleUpdateStep({ cardImageUrl: '' })}
                  className="text-[11px] font-semibold text-rose-400 hover:text-rose-300 cursor-pointer"
                >
                  Remover Imagem
                </button>
              )}
            </div>

            {currentStep.cardImageUrl ? (
              <div className="relative rounded-xl border border-white/10 bg-black/40 overflow-hidden p-2">
                <img
                  src={currentStep.cardImageUrl}
                  alt="Apoio do card"
                  className="w-full max-h-36 object-contain rounded-lg"
                />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <label className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300 cursor-pointer inline-flex items-center gap-1">
                    <ImageIcon className="h-3.5 w-3.5" />
                    <span>Trocar imagem</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            handleUpdateStep({ cardImageUrl: event.target?.result as string });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center p-3 rounded-xl border border-dashed border-white/20 bg-slate-900/40 hover:bg-white/5 transition-all cursor-pointer text-center group">
                <ImageIcon className="h-5 w-5 text-indigo-400 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-xs font-semibold text-slate-300">Anexar Imagem ao Card</span>
                <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, WebP ou GIF</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        handleUpdateStep({ cardImageUrl: event.target?.result as string });
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
              </label>
            )}
          </div>

          {/* Action Type Selection (only relevant for screen steps) */}
          {currentStepType === 'screen' && (
            <>
              <div className="space-y-1.5 mb-4">
                <label className="text-xs font-medium text-slate-300">Tipo de Interação Exigida</label>
                <select
                  value={currentStep.actionType}
                  onChange={(e) => handleUpdateStep({ actionType: e.target.value as ActionType })}
                  className="w-full rounded-xl glass-input px-3 py-2 text-xs font-semibold text-indigo-300 focus:outline-none bg-slate-900 border border-indigo-500/30 cursor-pointer [&>option]:bg-slate-900 [&>option]:text-slate-100"
                >
                  <option value="click" className="bg-slate-900 text-slate-100 py-1">🖱️ Clique simples (click)</option>
                  <option value="input" className="bg-slate-900 text-slate-100 py-1">⌨️ Entrada de texto (input)</option>
                  <option value="select" className="bg-slate-900 text-slate-100 py-1">📋 Seleção em Lista (dropdown)</option>
                  <option value="date" className="bg-slate-900 text-slate-100 py-1">📅 Seleção de Data (date)</option>
                  <option value="hover" className="bg-slate-900 text-slate-100 py-1">🔍 Passar o mouse (hover)</option>
                  <option value="scroll" className="bg-slate-900 text-slate-100 py-1">📜 Rolagem (scroll)</option>
                  <option value="observe" className="bg-slate-900 text-slate-100 py-1">👀 Apenas observar (botão próximo)</option>
                </select>
              </div>

              {currentStep.actionType === 'input' && (
                <div className="space-y-1.5 mb-4 rounded-2xl border border-indigo-500/30 glass bg-indigo-500/10 p-3">
                  <label className="text-xs font-medium text-indigo-300">Texto Sugerido para Digitar</label>
                  <input
                    type="text"
                    value={currentStep.targetInputText || ''}
                    onChange={(e) => handleUpdateStep({ targetInputText: e.target.value })}
                    placeholder="Ex: Empresa ABC Ltda"
                    className="w-full rounded-xl glass-input px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>
              )}

              {currentStep.actionType === 'select' && (
                <div className="space-y-3 mb-4 rounded-2xl border border-indigo-500/30 glass bg-indigo-500/10 p-3">
                  <div>
                    <label className="text-xs font-medium text-indigo-300 block mb-1">
                      Opções da Lista (separadas por vírgula ou linha)
                    </label>
                    <textarea
                      rows={4}
                      value={rawOptionsText}
                      onKeyDown={(e) => e.stopPropagation()}
                      onChange={(e) => {
                        const raw = e.target.value;
                        setRawOptionsText(raw);
                        const opts = raw
                          .split(/[\n,]/)
                          .map((s) => s.trim())
                          .filter(Boolean);
                        handleUpdateStep({ selectOptions: opts });
                      }}
                      placeholder={"Ex:\nManhã\nTarde\nNoite"}
                      className="w-full rounded-xl glass-input px-3 py-2 text-xs text-white focus:outline-none resize-y min-h-[80px]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-indigo-300 block mb-1">
                      Opção Obrigatória a Selecionar (Opcional)
                    </label>
                    <select
                      value={currentStep.targetSelectValue || ''}
                      onChange={(e) => handleUpdateStep({ targetSelectValue: e.target.value })}
                      className="w-full rounded-xl glass-input px-3 py-1.5 text-xs text-white focus:outline-none bg-slate-900 border border-indigo-500/30 cursor-pointer"
                    >
                      <option value="">-- Qualquer opção selecionada avançará --</option>
                      {(currentStep.selectOptions || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {currentStep.actionType === 'date' && (
                <div className="space-y-1.5 mb-4 rounded-2xl border border-indigo-500/30 glass bg-indigo-500/10 p-3">
                  <label className="text-xs font-medium text-indigo-300 block mb-1">
                    Data Específica Alvo (Opcional)
                  </label>
                  <input
                    type="date"
                    value={currentStep.targetDateValue || ''}
                    onChange={(e) => handleUpdateStep({ targetDateValue: e.target.value })}
                    className="w-full rounded-xl glass-input px-3 py-1.5 text-xs text-white focus:outline-none bg-slate-900 border border-indigo-500/30 [color-scheme:dark] cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">
                    Se definida, o usuário só avançará ao escolher exatamente esta data. Se em branco, qualquer data selecionada avançará.
                  </p>
                </div>
              )}

              {/* Precise Numeric Hotspot Controls */}
              <div className="pt-4 border-t border-white/10 space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
                  Ajuste Numérico Fino (%)
                </label>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400">Posição X:</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={currentStep.hotspot.x}
                      onChange={(e) => handleUpdateHotspot({ x: parseFloat(e.target.value) || 0 })}
                      className="w-full rounded-lg glass-input px-2 py-1 text-slate-200"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400">Posição Y:</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={currentStep.hotspot.y}
                      onChange={(e) => handleUpdateHotspot({ y: parseFloat(e.target.value) || 0 })}
                      className="w-full rounded-lg glass-input px-2 py-1 text-slate-200"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400">Largura W:</span>
                    <input
                      type="number"
                      min={3}
                      max={100}
                      value={currentStep.hotspot.width}
                      onChange={(e) => handleUpdateHotspot({ width: parseFloat(e.target.value) || 5 })}
                      className="w-full rounded-lg glass-input px-2 py-1 text-slate-200"
                    />
                  </div>

                  <div>
                    <span className="text-[10px] text-slate-400">Altura H:</span>
                    <input
                      type="number"
                      min={3}
                      max={100}
                      value={currentStep.hotspot.height}
                      onChange={(e) => handleUpdateHotspot({ height: parseFloat(e.target.value) || 5 })}
                      className="w-full rounded-lg glass-input px-2 py-1 text-slate-200"
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

