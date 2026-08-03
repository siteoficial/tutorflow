import React, { useRef } from 'react';
import {
  Play,
  Edit,
  Trash2,
  Copy,
  Download,
  Share2,
  Calendar,
  Layers,
  Plus,
  Sparkles,
  ExternalLink,
  Check,
  FolderInput,
} from 'lucide-react';
import { Tutorial } from '../types';

interface TutorialListProps {
  tutorials: Tutorial[];
  onPlay: (tutorial: Tutorial) => void;
  onEdit: (tutorial: Tutorial) => void;
  onDelete: (id: string) => void;
  onShare: (tutorial: Tutorial) => void;
  onExportHtml: (tutorial: Tutorial) => void;
  onCreateNew: () => void;
  onLoadDemo: () => void;
  onImportProject?: (file: File) => void;
}

export const TutorialList: React.FC<TutorialListProps> = ({
  tutorials,
  onPlay,
  onEdit,
  onDelete,
  onShare,
  onExportHtml,
  onCreateNew,
  onLoadDemo,
  onImportProject,
}) => {
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [tutorialToDelete, setTutorialToDelete] = React.useState<Tutorial | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCopyLink = (e: React.MouseEvent, tutorial: Tutorial) => {
    e.stopPropagation();
    const playUrl = `${window.location.origin}?play=${tutorial.id}`;
    navigator.clipboard.writeText(playUrl);
    setCopiedId(tutorial.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0] && onImportProject) {
      onImportProject(e.target.files[0]);
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Hidden File Input for Importing Project Files */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".tutorflow,.json,.html,.htm"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight sm:text-3xl">
            Meus Tutoriais Interativos
          </h1>
          <p className="mt-1 text-xs text-slate-300/80">
            Gerencie, compartilhe ou edite seus simuladores de sistema criados com TutorFlow.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {onImportProject && (
            <button
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-all shadow-sm cursor-pointer"
              title="Importar projeto (.tutorflow, .json ou .html)"
            >
              <FolderInput className="h-4 w-4 text-emerald-400" />
              <span>Carregar Projeto</span>
            </button>
          )}

          <button
            onClick={onLoadDemo}
            className="inline-flex items-center gap-1.5 rounded-xl glass border border-white/15 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-white/10 transition-all shadow-sm cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Exemplo Demonstrativo</span>
          </button>

          <button
            onClick={onCreateNew}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white hover:from-indigo-500 hover:to-violet-500 transition-all shadow-lg shadow-indigo-500/25 border border-indigo-400/30 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Criar Novo Tutorial</span>
          </button>
        </div>
      </div>

      {/* Grid of Tutorials */}
      {tutorials.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tutorials.map((tutorial) => {
            const isCopied = copiedId === tutorial.id;
            const formattedDate = new Date(tutorial.createdAt).toLocaleDateString('pt-BR', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            });

            return (
              <div
                key={tutorial.id}
                className="group relative flex flex-col overflow-hidden rounded-2xl glass-card transition-all hover:border-indigo-400/40 hover:shadow-2xl hover:shadow-indigo-500/10"
              >
                {/* Thumbnail Header */}
                <div
                  onClick={() => onPlay(tutorial)}
                  className="relative aspect-video w-full overflow-hidden bg-slate-950 cursor-pointer"
                >
                  <img
                    src={tutorial.coverImage || tutorial.steps[0]?.image}
                    alt={tutorial.title}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent opacity-60" />

                  {/* Step Count Badge */}
                  <span className="absolute top-3 left-3 rounded-full bg-slate-950/80 px-2.5 py-1 text-[11px] font-bold text-indigo-300 border border-white/15 backdrop-blur-md flex items-center gap-1">
                    <Layers className="h-3 w-3" /> {tutorial.steps.length} passo(s)
                  </span>

                  {/* Play Overlay Button */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-slate-950/40 backdrop-blur-xs">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-500/40 scale-90 group-hover:scale-100 transition-transform border border-indigo-400/40">
                      <Play className="h-6 w-6 fill-white ml-0.5" />
                    </div>
                  </div>
                </div>

                {/* Body Content */}
                <div className="flex flex-1 flex-col p-5">
                  <h3
                    onClick={() => onPlay(tutorial)}
                    className="cursor-pointer font-bold text-slate-100 hover:text-indigo-300 transition-colors line-clamp-1 text-base"
                  >
                    {tutorial.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-300/80 line-clamp-2 leading-relaxed">
                    {tutorial.description || 'Sem descrição.'}
                  </p>

                  <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-400">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Criado em {formattedDate}</span>
                  </div>

                  {/* Actions Footer */}
                  <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={(e) => handleCopyLink(e, tutorial)}
                        className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all ${
                          isCopied
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                            : 'glass text-slate-200 hover:bg-white/15 border border-white/10'
                        }`}
                        title="Copiar link do player imersivo"
                      >
                        {isCopied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        <span>{isCopied ? 'Copiado!' : 'Copiar Link'}</span>
                      </button>

                      <button
                        onClick={() => onExportHtml(tutorial)}
                        className="inline-flex items-center gap-1.5 rounded-xl glass border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:bg-white/15 transition-all"
                        title="Baixar player em arquivo .html offline"
                      >
                        <Download className="h-3.5 w-3.5 text-indigo-300" />
                        <span>Exportar .html</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onEdit(tutorial);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
                        title="Editar passos do tutorial"
                      >
                        <Edit className="h-4 w-4" />
                      </button>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setTutorialToDelete(tutorial);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors cursor-pointer"
                        title="Excluir tutorial"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-3xl glass-card p-12 text-center border border-white/12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-4 shadow-lg shadow-indigo-500/10">
            <Layers className="h-8 w-8 text-indigo-400" />
          </div>
          <h3 className="text-lg font-bold text-white">Nenhum tutorial criado ainda</h3>
          <p className="mt-1 text-xs text-slate-300/80 max-w-sm mx-auto">
            Faça upload de uma gravação de tela ou teste nosso exemplo interativo pronto para ver o TutorFlow em ação.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onImportProject && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/15 px-5 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 transition-all shadow-md cursor-pointer"
              >
                <FolderInput className="h-4 w-4 text-emerald-400" />
                <span>Carregar Arquivo de Projeto (.tutorflow / .html)</span>
              </button>
            )}

            <button
              onClick={onLoadDemo}
              className="inline-flex items-center gap-2 rounded-xl glass border border-white/15 px-5 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/10 transition-all shadow-sm cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Testar Exemplo Pronto</span>
            </button>

            <button
              onClick={onCreateNew}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-xs font-bold text-white hover:from-indigo-500 hover:to-violet-500 transition-all shadow-lg shadow-indigo-500/25 border border-indigo-400/30 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Criar Primeiro Tutorial</span>
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {tutorialToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md rounded-2xl glass-card border border-red-500/30 p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400 mb-3">
              <div className="p-2 rounded-xl bg-red-500/20 border border-red-500/30">
                <Trash2 className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-white">Excluir Tutorial</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tem certeza que deseja excluir o tutorial <strong className="text-white">"{tutorialToDelete.title}"</strong>? Esta ação é permanente e removerá todos os passos do tutorial.
            </p>
            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => setTutorialToDelete(null)}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-white/10 transition-all border border-white/10 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                onClick={async () => {
                  const idToDelete = tutorialToDelete.id;
                  setTutorialToDelete(null);
                  await onDelete(idToDelete);
                }}
                className="rounded-xl bg-red-600 hover:bg-red-500 px-4 py-2 text-xs font-bold text-white transition-all shadow-lg shadow-red-600/30 border border-red-400/30 cursor-pointer"
              >
                Sim, Excluir
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
