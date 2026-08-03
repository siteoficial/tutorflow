import React, { useState, useEffect } from 'react';
import { AppView, Tutorial, TutorialStep } from './types';
import { Navbar } from './components/Navbar';
import { Uploader } from './components/Uploader';
import { StepExtractor } from './components/StepExtractor';
import { StepEditor } from './components/StepEditor';
import { TutorialPlayer } from './components/TutorialPlayer';
import { TutorialList } from './components/TutorialList';
import { ShareModal } from './components/ShareModal';
import { saveTutorial, getTutorial, listTutorials, deleteTutorial } from './lib/storage';
import { createDemoTutorial } from './lib/demoData';
import { generateStandaloneHtml } from './lib/exportHtml';
import { parseProjectFile } from './lib/projectImport';

export default function App() {
  const [currentView, setCurrentView] = useState<AppView>('list');
  const [tutorials, setTutorials] = useState<Tutorial[]>([]);

  // Working state for active creation/editing flow
  const [extractedImages, setExtractedImages] = useState<string[]>([]);
  const [titleHint, setTitleHint] = useState<string>('');
  const [editorSteps, setEditorSteps] = useState<TutorialStep[]>([]);
  const [editorTitle, setEditorTitle] = useState<string>('');

  // Active player state
  const [activeTutorial, setActiveTutorial] = useState<Tutorial | null>(null);

  // Share Modal state
  const [shareModalTutorial, setShareModalTutorial] = useState<Tutorial | null>(null);

  useEffect(() => {
    loadTutorials();
    checkDirectPlayUrl();
  }, []);

  const loadTutorials = async () => {
    try {
      const list = await listTutorials();
      setTutorials(list);
    } catch (e) {
      console.error('Erro ao carregar tutoriais:', e);
    }
  };

  // Import Project (.tutorflow, .json, or .html)
  const handleImportProject = async (file: File) => {
    try {
      const importedTutorial = await parseProjectFile(file);
      await saveTutorial(importedTutorial);
      await loadTutorials();
      setEditorSteps(importedTutorial.steps);
      setEditorTitle(importedTutorial.title);
      setCurrentView('editor');
    } catch (err: any) {
      console.error('Erro na importação do projeto:', err);
      alert(err.message || 'Não foi possível carregar o arquivo de projeto.');
    }
  };

  // Check if URL contains ?play={id}
  const checkDirectPlayUrl = async () => {
    const params = new URLSearchParams(window.location.search);
    const playId = params.get('play');
    if (playId) {
      try {
        const tut = await getTutorial(playId);
        if (tut) {
          setActiveTutorial(tut);
          setCurrentView('player');
          return;
        }
      } catch (e) {
        console.error('Erro ao carregar tutorial direto do link:', e);
      }
    }
  };

  // Handle uploaded images from Uploader
  const handleProcessImages = (images: string[], hint?: string, skipAi?: boolean) => {
    if (skipAi) {
      const defaultSteps: TutorialStep[] = images.map((img, i) => ({
        id: `step_${i + 1}_${Math.random().toString(36).substr(2, 5)}`,
        image: img,
        title: `Passo ${i + 1}`,
        description: 'Clique no local indicado para avançar.',
        hotspot: { x: 40, y: 40, width: 20, height: 10 },
        actionType: 'click',
      }));
      setEditorSteps(defaultSteps);
      setEditorTitle(hint || `Tutorial ${new Date().toLocaleDateString('pt-BR')}`);
      setCurrentView('editor');
    } else {
      setExtractedImages(images);
      setTitleHint(hint || '');
      setCurrentView('extracting');
    }
  };

  // Handle Gemini Step Extractor completion
  const handleExtractionComplete = (steps: TutorialStep[], title: string) => {
    setEditorSteps(steps);
    setEditorTitle(title);
    setCurrentView('editor');
  };

  // Save Tutorial from Editor
  const handleSaveTutorial = async (tutorial: Tutorial) => {
    try {
      const savedId = await saveTutorial(tutorial);
      const updatedTutorial = { ...tutorial, id: savedId };
      await loadTutorials();
      setShareModalTutorial(updatedTutorial);
      setCurrentView('list');
    } catch (e) {
      console.error('Erro ao salvar tutorial:', e);
      alert('Não foi possível salvar o tutorial.');
    }
  };

  // Test Player directly from Editor
  const handleTestPlayerFromEditor = (steps: TutorialStep[], title: string) => {
    const tempTutorial: Tutorial = {
      id: `temp_${Date.now()}`,
      title,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      steps,
    };
    setActiveTutorial(tempTutorial);
    setCurrentView('player');
  };

  // Launch Player for existing tutorial
  const handlePlayTutorial = (tutorial: Tutorial) => {
    setActiveTutorial(tutorial);
    setCurrentView('player');
  };

  // Edit existing tutorial
  const handleEditTutorial = (tutorial: Tutorial) => {
    setEditorSteps(tutorial.steps);
    setEditorTitle(tutorial.title);
    setCurrentView('editor');
  };

  // Delete tutorial
  const handleDeleteTutorial = async (id: string) => {
    try {
      await deleteTutorial(id);
      await loadTutorials();
    } catch (e) {
      console.error('Erro ao excluir:', e);
    }
  };

  // Load Demo Tutorial
  const handleLoadDemo = () => {
    const demo = createDemoTutorial();
    setEditorSteps(demo.steps);
    setEditorTitle(demo.title);
    setCurrentView('editor');
  };

  // Export HTML File directly
  const handleExportHtml = (tutorial: Tutorial) => {
    const htmlString = generateStandaloneHtml(tutorial);
    const blob = new Blob([htmlString], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tutorial.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_tutorflow.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen mesh-bg text-slate-100 font-sans antialiased selection:bg-indigo-500 selection:text-white relative">
      {/* Navbar */}
      <Navbar
        currentView={currentView}
        setView={setCurrentView}
        onLoadDemo={handleLoadDemo}
        onImportProject={handleImportProject}
        tutorialTitle={editorTitle}
      />

      {/* Views */}
      <main className="w-full">
        {currentView === 'list' && (
          <TutorialList
            tutorials={tutorials}
            onPlay={handlePlayTutorial}
            onEdit={handleEditTutorial}
            onDelete={handleDeleteTutorial}
            onShare={(tut) => setShareModalTutorial(tut)}
            onExportHtml={handleExportHtml}
            onCreateNew={() => setCurrentView('upload')}
            onLoadDemo={handleLoadDemo}
            onImportProject={handleImportProject}
          />
        )}

        {currentView === 'upload' && (
          <Uploader
            onProcessImages={handleProcessImages}
            onLoadDemo={handleLoadDemo}
            onImportProject={handleImportProject}
          />
        )}

        {currentView === 'extracting' && (
          <StepExtractor
            images={extractedImages}
            titleHint={titleHint}
            onComplete={handleExtractionComplete}
            onErrorFallback={(imgs) => {
              const defaultSteps: TutorialStep[] = imgs.map((img, i) => ({
                id: `step_${i + 1}`,
                image: img,
                title: `Passo ${i + 1}`,
                description: 'Clique no local indicado para avançar.',
                hotspot: { x: 40, y: 40, width: 20, height: 10 },
                actionType: 'click',
              }));
              handleExtractionComplete(defaultSteps, titleHint || 'Novo Tutorial');
            }}
          />
        )}

        {currentView === 'editor' && (
          <StepEditor
            steps={editorSteps}
            title={editorTitle}
            onSave={handleSaveTutorial}
            onTestPlayer={handleTestPlayerFromEditor}
          />
        )}

        {currentView === 'player' && activeTutorial && (
          <TutorialPlayer
            steps={activeTutorial.steps}
            title={activeTutorial.title}
            onExit={() => setCurrentView('list')}
            onOpenShareModal={() => setShareModalTutorial(activeTutorial)}
          />
        )}
      </main>

      {/* Share Modal */}
      {shareModalTutorial && (
        <ShareModal
          tutorial={shareModalTutorial}
          onClose={() => setShareModalTutorial(null)}
        />
      )}
    </div>
  );
}
