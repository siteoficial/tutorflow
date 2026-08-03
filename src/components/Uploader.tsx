import React, { useState, useRef } from 'react';
import { Upload, Video, Image as ImageIcon, Sparkles, AlertCircle, Film, ArrowRight, CheckCircle2, ZapOff, Bot, FolderInput } from 'lucide-react';
import { extractFramesFromVideo } from '../lib/videoFrameExtractor';

interface UploaderProps {
  onProcessImages: (images: string[], titleHint?: string, skipAi?: boolean) => void;
  onLoadDemo: () => void;
  onImportProject?: (file: File) => void;
}

export const Uploader: React.FC<UploaderProps> = ({ onProcessImages, onLoadDemo, onImportProject }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isProcessingVideo, setIsProcessingVideo] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [progress, setProgress] = useState(0);
  const [titleHint, setTitleHint] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [skipAi, setSkipAi] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleFiles(Array.from(e.target.files));
    }
  };

  const handleFiles = async (files: File[]) => {
    setErrorMessage('');

    // Check if it's a video file
    const videoFile = files.find(f => f.type.startsWith('video/'));
    
    if (videoFile) {
      setIsProcessingVideo(true);
      setStatusMessage('Iniciando análise do arquivo de vídeo...');
      setProgress(5);

      try {
        const frames = await extractFramesFromVideo(videoFile, 12, (info) => {
          setProgress(info.progress);
          setStatusMessage(info.message);
        });

        if (frames.length === 0) {
          throw new Error('Nenhum frame válido foi extraído do vídeo.');
        }

        setStatusMessage(`Extração concluída com sucesso! ${frames.length} capturas geradas.`);
        setProgress(100);
        setTimeout(() => {
          onProcessImages(frames, titleHint || videoFile.name.replace(/\.[^/.]+$/, ''), skipAi);
        }, 500);
      } catch (err: any) {
        setErrorMessage(err.message || 'Erro ao processar o vídeo. Tente enviar screenshots individuais.');
        setIsProcessingVideo(false);
      }
      return;
    }

    // Process image files
    const imageFiles = files.filter(f => f.type.startsWith('image/'));
    if (imageFiles.length > 0) {
      // Sort images by name numerically (e.g. step-1, step-2, step-10)
      imageFiles.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' }));

      setStatusMessage(`Carregando ${imageFiles.length} captura(s) de tela...`);
      setIsProcessingVideo(true);
      setProgress(20);

      try {
        const base64Images: string[] = [];
        for (let i = 0; i < imageFiles.length; i++) {
          const base64 = await readFileAsDataURL(imageFiles[i]);
          base64Images.push(base64);
          setProgress(Math.round(((i + 1) / imageFiles.length) * 100));
        }

        onProcessImages(base64Images, titleHint || 'Tutorial ' + new Date().toLocaleDateString('pt-BR'), skipAi);
      } catch (err: any) {
        setErrorMessage('Erro ao ler os arquivos de imagem.');
        setIsProcessingVideo(false);
      }
    } else {
      setErrorMessage('Por favor, selecione um vídeo (MP4, WebM) ou imagens (PNG, JPG, WebP).');
    }
  };

  const readFileAsDataURL = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hero Welcome */}
      <div className="text-center mb-10">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-500/20 px-3 py-1 text-xs font-semibold text-indigo-300 border border-indigo-500/30 mb-4 shadow-sm">
          <Sparkles className="h-3.5 w-3.5 text-indigo-400" /> Transforme Gravações em Tutoriais Interativos
        </span>
        <h1 className="text-3xl font-extrabold text-white sm:text-4xl tracking-tight">
          Crie um Tutorial Guiado em Segundos
        </h1>
        <p className="mt-3 text-base text-slate-300/90 max-w-2xl mx-auto">
          Faça upload de uma gravação de tela em vídeo ou sequência de screenshots. A inteligência artificial identificará automaticamente os botões e gerará um simulador clicável.
        </p>
      </div>

      {/* Optional Title Hint & Skip AI Toggle */}
      <div className="mb-6 space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5 uppercase tracking-wider">
            Título do Tutorial / Sistema (Opcional)
          </label>
          <input
            type="text"
            value={titleHint}
            onChange={(e) => setTitleHint(e.target.value)}
            placeholder="Ex: Como criar um pedido no SystemPro ERP"
            className="w-full rounded-xl glass-input px-4 py-3 text-sm placeholder-slate-500 transition-all shadow-inner"
          />
        </div>

        {/* Skip AI / Manual Mode Toggle */}
        <div className="flex items-center justify-between rounded-xl glass-card p-3.5 border border-white/10 hover:border-amber-500/30 transition-all">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-lg border ${skipAi ? 'bg-amber-500/20 text-amber-300 border-amber-500/40' : 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30'}`}>
              {skipAi ? <ZapOff className="h-4 w-4 text-amber-400" /> : <Bot className="h-4 w-4 text-indigo-400" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">
                  {skipAi ? 'Modo Manual Ativado (Pular Análise de IA)' : 'Análise Automática com Gemini AI'}
                </span>
                {skipAi && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300 border border-amber-500/40">
                    0 Tokens Gastos
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {skipAi
                  ? 'As imagens serão carregadas diretamente no editor manual para você configurar os cliques e textos sem consumir tokens.'
                  : 'A IA identificará botões, caixas de texto e gerará instruções automaticamente.'}
              </p>
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
            <input
              type="checkbox"
              checked={skipAi}
              onChange={(e) => setSkipAi(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
          </label>
        </div>
      </div>

      {/* Drag & Drop Area */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => !isProcessingVideo && fileInputRef.current?.click()}
        className={`relative cursor-pointer overflow-hidden rounded-2xl border-2 border-dashed p-10 text-center transition-all ${
          isDragging
            ? 'border-indigo-400 bg-indigo-500/15 scale-[1.01]'
            : 'border-white/15 glass hover:border-indigo-400/50 hover:bg-white/10'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="video/mp4,video/webm,image/png,image/jpeg,image/webp"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />

        {isProcessingVideo ? (
          <div className="py-6 space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 animate-pulse">
              <Film className="h-8 w-8 animate-spin text-indigo-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-white">{statusMessage}</h3>
              <p className="text-xs text-slate-400 mt-1">
                Extraindo frames nos momentos relevantes de clique e navegação...
              </p>
            </div>
            <div className="mx-auto w-full max-w-xs bg-slate-900/80 h-2.5 rounded-full overflow-hidden border border-white/10">
              <div
                className="bg-gradient-to-r from-indigo-500 via-purple-500 to-sky-400 h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        ) : (
          <div className="py-6 space-y-5">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-500/30 to-violet-500/30 text-indigo-300 border border-indigo-400/30 group-hover:scale-110 transition-transform shadow-lg shadow-indigo-500/10">
              <Upload className="h-10 w-10 text-indigo-400" />
            </div>

            <div>
              <h3 className="text-lg font-bold text-white">
                Arraste um vídeo de tela ou capturas de tela aqui
              </h3>
              <p className="mt-1 text-sm text-slate-300/80">
                Suporta vídeos (<span className="text-indigo-300 font-mono">.mp4</span>, <span className="text-indigo-300 font-mono">.webm</span>) ou imagens numeradas (<span className="text-indigo-300 font-mono">.png</span>, <span className="text-indigo-300 font-mono">.jpg</span>)
              </p>
            </div>

            <div className="inline-flex items-center gap-2 rounded-xl glass border border-white/15 px-5 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/15 hover:text-white transition-all shadow-sm">
              <span>Selecionar do Computador</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </div>
        )}
      </div>

      {/* Error Alert */}
      {errorMessage && (
        <div className="mt-4 flex items-center gap-3 rounded-xl border border-red-500/30 bg-red-950/40 p-4 text-xs text-red-300 backdrop-blur-md">
          <AlertCircle className="h-5 w-5 shrink-0 text-red-400" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Quick Feature Badges & Demo Callout */}
      <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-xl glass-card p-4 flex items-start gap-3">
          <div className="rounded-lg bg-indigo-500/20 p-2 text-indigo-300 border border-indigo-500/30">
            <Video className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Extração Inteligente</h4>
            <p className="text-xs text-slate-400 mt-1">Extrai telas automaticamente nos momentos de clique da gravação.</p>
          </div>
        </div>

        <div className="rounded-xl glass-card p-4 flex items-start gap-3">
          <div className="rounded-lg bg-violet-500/20 p-2 text-violet-300 border border-violet-500/30">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Detecção com Gemini AI</h4>
            <p className="text-xs text-slate-400 mt-1">Mapeia hotspots de cliques e gera títulos/instruções para o usuário.</p>
          </div>
        </div>

        <div className="rounded-xl glass-card p-4 flex items-start gap-3">
          <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-300 border border-emerald-500/30">
            <CheckCircle2 className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Simulação Imersiva</h4>
            <p className="text-xs text-slate-400 mt-1">Player em tela cheia com borda pulsante, feedbacks sonoros e exportação HTML.</p>
          </div>
        </div>
      </div>

      {/* Import Existing Project File Callout */}
      {onImportProject && (
        <div className="mt-8 rounded-2xl glass border border-emerald-500/30 bg-emerald-950/20 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-500/20 p-3 text-emerald-400 border border-emerald-500/30">
              <FolderInput className="h-6 w-6" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-emerald-200">Já possui um projeto exportado anteriormente?</h4>
              <p className="text-xs text-emerald-300/80 mt-0.5">
                Abra arquivos <span className="font-mono text-emerald-300">.tutorflow</span>, <span className="font-mono text-emerald-300">.json</span> ou até um player <span className="font-mono text-emerald-300">.html</span> gerado para reabrir e continuar editando sem perder nada.
              </p>
            </div>
          </div>
          <button
            onClick={() => projectInputRef.current?.click()}
            className="shrink-0 rounded-xl border border-emerald-500/40 bg-emerald-600 hover:bg-emerald-500 px-5 py-2.5 text-xs font-bold text-white transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
          >
            Carregar Arquivo de Projeto
          </button>
          <input
            ref={projectInputRef}
            type="file"
            accept=".tutorflow,.json,.html,.htm"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                onImportProject(e.target.files[0]);
              }
            }}
            className="hidden"
          />
        </div>
      )}

      {/* Demo Callout */}
      <div className="mt-8 rounded-2xl glass border border-amber-500/30 bg-amber-950/20 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-amber-500/20 p-3 text-amber-400 border border-amber-500/30">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-amber-200">Não tem um vídeo agora?</h4>
            <p className="text-xs text-amber-300/80 mt-0.5">
              Experimente o TutorFlow instantaneamente usando nosso tutorial de demonstração interativo.
            </p>
          </div>
        </div>
        <button
          onClick={onLoadDemo}
          className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 px-5 py-2.5 text-xs font-bold text-slate-950 hover:from-amber-400 hover:to-amber-500 transition-all shadow-md shadow-amber-500/20"
        >
          Carregar Exemplo Demonstrativo
        </button>
      </div>
    </div>
  );
};
