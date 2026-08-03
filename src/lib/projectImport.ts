import { Tutorial, TutorialStep } from '../types';

/**
 * Parses a loaded project file (.tutorflow, .json, or .html exported file)
 * and reconstructs the full Tutorial object with all steps, base64 images, and settings.
 */
export async function parseProjectFile(file: File): Promise<Tutorial> {
  const text = await file.text();

  let parsedData: any = null;

  // 1. Try parsing directly as JSON (.tutorflow or .json)
  if (file.name.endsWith('.json') || file.name.endsWith('.tutorflow')) {
    try {
      parsedData = JSON.parse(text);
    } catch (err) {
      throw new Error('Arquivo JSON ou .tutorflow inválido ou corrompido.');
    }
  } else if (file.name.endsWith('.html') || file.name.endsWith('.htm') || text.includes('TutorFlow')) {
    // 2. Try extracting embedded project JSON from exported HTML file
    const scriptMatch = text.match(/<script id="tutorflow-project-data" type="application\/json">([\s\S]*?)<\/script>/);
    if (scriptMatch && scriptMatch[1]) {
      try {
        parsedData = JSON.parse(scriptMatch[1].trim());
      } catch (err) {
        console.warn('Falha ao ler tag script do HTML, tentando alternativa de script var...', err);
      }
    }

    if (!parsedData) {
      const varMatch = text.match(/const\s+tutorialData\s*=\s*(\{[\s\S]*?\});/);
      if (varMatch && varMatch[1]) {
        try {
          parsedData = JSON.parse(varMatch[1].trim());
        } catch (err) {
          console.warn('Falha ao ler variavel tutorialData do HTML', err);
        }
      }
    }

    if (!parsedData) {
      throw new Error('Não foi possível encontrar dados de projeto TutorFlow incorporados neste arquivo HTML.');
    }
  } else {
    // Fallback: try raw JSON parse
    try {
      parsedData = JSON.parse(text);
    } catch (err) {
      throw new Error('Formato de arquivo não suportado. Por favor, envie um arquivo .tutorflow, .json ou .html do TutorFlow.');
    }
  }

  // Validate essential fields
  if (!parsedData || typeof parsedData !== 'object') {
    throw new Error('O arquivo não contém uma estrutura de projeto válida.');
  }

  if (!Array.isArray(parsedData.steps) || parsedData.steps.length === 0) {
    throw new Error('O projeto importado não possui passos cadastrados.');
  }

  // Sanitize tutorial structure
  const now = Date.now();
  const tutorial: Tutorial = {
    id: parsedData.id || `tut_${now}_${Math.random().toString(36).substr(2, 5)}`,
    title: parsedData.title || file.name.replace(/\.[^/.]+$/, ''),
    description: parsedData.description || 'Projeto importado.',
    createdAt: typeof parsedData.createdAt === 'number' ? parsedData.createdAt : now,
    updatedAt: now,
    coverImage: parsedData.coverImage || undefined,
    steps: parsedData.steps.map((step: any, index: number) => ({
      id: step.id || `step_${index + 1}_${Math.random().toString(36).substr(2, 5)}`,
      image: step.image || '',
      title: step.title || `Passo ${index + 1}`,
      description: step.description || '',
      hotspot: step.hotspot || { x: 40, y: 40, width: 20, height: 10 },
      actionType: step.actionType || 'click',
      stepType: step.stepType || 'screen',
      targetInputText: step.targetInputText || step.inputValue || '',
      selectOptions: Array.isArray(step.selectOptions) ? step.selectOptions : [],
      targetSelectValue: step.targetSelectValue || '',
      targetDateValue: step.targetDateValue || '',
      cardImageUrl: step.cardImageUrl || undefined,
    })),
  };

  return tutorial;
}

/**
 * Downloads the tutorial as a standalone .tutorflow (JSON) project file.
 */
export function exportProjectJson(tutorial: Tutorial) {
  const jsonString = JSON.stringify(tutorial, null, 2);
  const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${tutorial.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.tutorflow`;
  a.click();
  URL.revokeObjectURL(url);
}
