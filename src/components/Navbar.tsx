import React, { useRef } from 'react';
import { Layers, Plus, Sparkles, Film, ArrowLeft, FolderInput } from 'lucide-react';
import { AppView } from '../types';

interface NavbarProps {
  currentView: AppView;
  setView: (view: AppView) => void;
  onLoadDemo: () => void;
  onImportProject?: (file: File) => void;
  tutorialTitle?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentView,
  setView,
  onLoadDemo,
  onImportProject,
  tutorialTitle,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Hide Navbar when in Player mode for full immersive full-screen experience!
  if (currentView === 'player') {
    return null;
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && onImportProject) {
      onImportProject(e.target.files[0]);
      e.target.value = '';
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full glass border-b border-white/10 bg-slate-900/40 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <div
            onClick={() => setView('list')}
            className="flex cursor-pointer items-center gap-2.5 transition-opacity hover:opacity-90"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 shadow-lg shadow-indigo-500/25 border border-indigo-400/30">
              <Film className="h-5 w-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight text-white">Tutor<span className="text-indigo-400">Flow</span></span>
              <span className="hidden sm:inline-block ml-2 rounded-full bg-indigo-500/20 px-2 py-0.5 text-[10px] font-semibold text-indigo-300 border border-indigo-500/30">
                IA Interativo
              </span>
            </div>
          </div>

          {tutorialTitle && (
            <div className="hidden md:flex items-center gap-2 ml-4 pl-4 border-l border-white/10 text-sm text-slate-400 truncate max-w-xs">
              <span className="truncate font-medium text-slate-200">{tutorialTitle}</span>
            </div>
          )}
        </div>

        {/* Navigation Actions */}
        <div className="flex items-center gap-3">
          {currentView !== 'list' && (
            <button
              onClick={() => setView('list')}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white transition-all"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Meus Tutoriais</span>
            </button>
          )}

          {onImportProject && (
            <>
              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-xl glass border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20 transition-all shadow-sm cursor-pointer"
                title="Abrir arquivo de projeto (.tutorflow, .json ou player .html) para editar"
              >
                <FolderInput className="h-3.5 w-3.5 text-emerald-400" />
                <span>Carregar Projeto</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".tutorflow,.json,.html,.htm"
                onChange={handleFileChange}
                className="hidden"
              />
            </>
          )}

          <button
            onClick={onLoadDemo}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl glass border border-white/10 px-3.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10 hover:text-white transition-all shadow-sm cursor-pointer"
            title="Carregar um exemplo interativo pré-configurado"
          >
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            <span>Testar Exemplo</span>
          </button>

          <button
            onClick={() => setView('upload')}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all shadow-lg ${
              currentView === 'upload'
                ? 'bg-indigo-500 text-white shadow-indigo-500/30 ring-2 ring-indigo-400/40'
                : 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white hover:from-indigo-500 hover:to-violet-500 shadow-indigo-500/25 border border-indigo-400/30'
            }`}
          >
            <Plus className="h-4 w-4" />
            <span>Criar Tutorial</span>
          </button>
        </div>
      </div>
    </header>
  );
};
