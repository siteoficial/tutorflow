import React, { useState } from 'react';
import {
  X,
  Copy,
  Check,
  Download,
  Share2,
  ExternalLink,
  MessageCircle,
  Mail,
  FileCode,
  FolderOutput,
} from 'lucide-react';
import { Tutorial } from '../types';
import { generateStandaloneHtml, ensureDataUrls } from '../lib/exportHtml';
import { exportProjectJson } from '../lib/projectImport';

interface ShareModalProps {
  tutorial: Tutorial;
  onClose: () => void;
}

export const ShareModal: React.FC<ShareModalProps> = ({ tutorial, onClose }) => {
  const [copied, setCopied] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const shareUrl = `${window.location.origin}?play=${tutorial.id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportHtml = async () => {
    setIsExporting(true);
    try {
      const processedTutorial = await ensureDataUrls(tutorial);
      const htmlString = generateStandaloneHtml(processedTutorial);
      const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${tutorial.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_tutorflow.html`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Erro ao exportar HTML:', err);
    } finally {
      setIsExporting(false);
    }
  };

  const handleWhatsAppShare = () => {
    const text = encodeURIComponent(
      `Acesse este tutorial interativo guiado no TutorFlow: "${tutorial.title}"\n${shareUrl}`
    );
    window.open(`https://api.whatsapp.com/send?text=${text}`, '_blank');
  };

  const handleEmailShare = () => {
    const subject = encodeURIComponent(`Tutorial Interativo: ${tutorial.title}`);
    const body = encodeURIComponent(
      `Olá!\n\nAcesse o tutorial interativo guiado "${tutorial.title}" através do link abaixo:\n${shareUrl}\n\nAtenciosamente,`
    );
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-fade-in">
      <div className="w-full max-w-lg rounded-3xl glass-card border border-white/15 p-6 text-white shadow-2xl relative">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-lg text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shadow-md">
            <Share2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Compartilhar Tutorial</h3>
            <p className="text-xs text-slate-300/80">{tutorial.title}</p>
          </div>
        </div>

        {/* Copy Web Link Box */}
        <div className="space-y-2 mb-6">
          <label className="text-xs font-semibold text-slate-300">Link Direto do Player (Qualquer Navegador)</label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 rounded-xl glass-input px-3.5 py-2.5 text-xs text-slate-200 font-mono focus:outline-none"
            />
            <button
              onClick={handleCopyLink}
              className={`inline-flex items-center gap-1.5 shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition-all ${
                copied
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/30 border border-indigo-400/30'
              }`}
            >
              {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>
        </div>

        {/* Quick Social Share Buttons */}
        <div className="grid grid-cols-2 gap-3 mb-6">
          <button
            onClick={handleWhatsAppShare}
            className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-2.5 text-xs font-bold text-emerald-300 hover:bg-emerald-900/40 transition-colors"
          >
            <MessageCircle className="h-4 w-4 text-emerald-400" />
            <span>Enviar no WhatsApp</span>
          </button>

          <button
            onClick={handleEmailShare}
            className="flex items-center justify-center gap-2 rounded-xl glass border border-white/10 px-4 py-2.5 text-xs font-bold text-slate-200 hover:bg-white/15 transition-colors"
          >
            <Mail className="h-4 w-4 text-slate-300" />
            <span>Enviar por E-mail</span>
          </button>
        </div>

        {/* Standalone HTML File & Project File Export Box */}
        <div className="space-y-3">
          <div className="rounded-2xl glass border border-indigo-500/30 bg-indigo-500/10 p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-indigo-500/20 p-2.5 text-indigo-300 border border-indigo-500/30 shrink-0">
                <FileCode className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-xs font-bold text-indigo-200">Exportar como Player HTML (.html)</h4>
                <p className="text-[11px] text-indigo-200/80 mt-0.5 leading-relaxed">
                  Arquivo autocontido para reproduzir o tutorial offline. <strong className="text-white">Também pode ser reimportado no TutorFlow futuramente para edição!</strong>
                </p>
                <button
                  onClick={handleExportHtml}
                  disabled={isExporting}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-xs font-bold text-white hover:from-indigo-500 hover:to-violet-500 transition-all shadow-md shadow-indigo-500/20 border border-indigo-400/30 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>{isExporting ? 'Embutindo Imagens...' : 'Baixar Player (.html)'}</span>
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl glass border border-emerald-500/30 bg-emerald-500/10 p-4">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-emerald-500/20 p-2.5 text-emerald-300 border border-emerald-500/30 shrink-0">
                <FolderOutput className="h-5 w-5" />
              </div>
              <div className="flex-1">
                <h4 className="text-xs font-bold text-emerald-200">Exportar Arquivo de Projeto (.tutorflow)</h4>
                <p className="text-[11px] text-emerald-200/80 mt-0.5 leading-relaxed">
                  Baixa o arquivo de projeto leve com todos os passos, imagens e hotspots para backup e reedição futura no TutorFlow.
                </p>
                <button
                  onClick={() => exportProjectJson(tutorial)}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition-all shadow-md shadow-emerald-600/20 border border-emerald-400/30 cursor-pointer"
                >
                  <Download className="h-4 w-4" />
                  <span>Baixar Projeto (.tutorflow)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
