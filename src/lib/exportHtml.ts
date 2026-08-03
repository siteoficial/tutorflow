import { Tutorial } from "../types";

/**
 * Ensures all step images in the tutorial are converted into Base64 Data URLs
 * before generating the standalone HTML file, guaranteeing offline availability.
 */
export async function ensureDataUrls(tutorial: Tutorial): Promise<Tutorial> {
  const updatedSteps = await Promise.all(
    tutorial.steps.map(async (step) => {
      if (
        step.image &&
        (step.image.startsWith('blob:') ||
          step.image.startsWith('http://') ||
          step.image.startsWith('https://'))
      ) {
        try {
          const res = await fetch(step.image);
          const blob = await res.blob();
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(reader.result as string);
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
          return { ...step, image: base64 };
        } catch (err) {
          console.warn('Erro ao converter imagem do passo para DataURL:', err);
          return step;
        }
      }
      return step;
    })
  );

  let coverImage = tutorial.coverImage;
  if (
    coverImage &&
    (coverImage.startsWith('blob:') ||
      coverImage.startsWith('http://') ||
      coverImage.startsWith('https://'))
  ) {
    try {
      const res = await fetch(coverImage);
      const blob = await res.blob();
      coverImage = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
    } catch {}
  }

  return { ...tutorial, coverImage, steps: updatedSteps };
}

/**
 * Generates a self-contained, offline-ready single HTML file
 * containing the full interactive TutorFlow player, inline styles,
 * interactive vanilla JS, and base64 images embedded.
 */
export function generateStandaloneHtml(tutorial: Tutorial): string {
  const tutorialJson = JSON.stringify(tutorial);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>TutorFlow - ${escapeHtml(tutorial.title)}</title>
  <script src="https://cdn.jsdelivr.net/npm/canvas-confetti@1.9.3/dist/confetti.browser.min.js"></script>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, sans-serif; }
    body, html { width: 100%; height: 100%; overflow: hidden; background-color: #090d16; color: #ffffff; user-select: none; }
    
    .player-container { width: 100vw; height: 100vh; display: flex; flex-direction: column; background: #0b0f19; overflow: hidden; position: relative; }
    
    /* Top Bar */
    .top-bar { height: 56px; background: rgba(15, 23, 42, 0.85); backdrop-filter: blur(12px); border-bottom: 1px solid rgba(255, 255, 255, 0.1); display: flex; align-items: center; justify-content: space-between; padding: 0 20px; z-index: 50; flex-shrink: 0; }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 16px; color: #38bdf8; }
    .title { font-size: 14px; font-weight: 600; color: #f1f5f9; text-overflow: ellipsis; overflow: hidden; white-space: nowrap; max-width: 40%; }
    .progress-box { display: flex; align-items: center; gap: 12px; font-size: 13px; color: #94a3b8; }
    .progress-bar-bg { width: 140px; height: 6px; background: rgba(255, 255, 255, 0.15); border-radius: 99px; overflow: hidden; }
    .progress-bar-fill { height: 100%; background: linear-gradient(90deg, #38bdf8, #818cf8); width: 0%; transition: width 0.3s ease; }

    /* Main Viewport */
    .viewport { flex: 1; position: relative; width: 100%; height: calc(100vh - 56px); display: flex; align-items: center; justify-content: center; background: #030712; overflow: hidden; }
    .img-wrapper { position: relative; max-width: 100%; max-height: calc(100vh - 56px); display: flex; align-items: center; justify-content: center; }
    .step-img { max-width: 100vw; max-height: calc(100vh - 56px); object-fit: contain; display: block; box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5); }

    /* Overlay Darkener & Hotspot Hole Cutout */
    .overlay-cutout { position: absolute; inset: 0; background-color: rgba(3, 7, 18, 0.65); pointer-events: auto; transition: clip-path 0.3s ease; z-index: 20; }
    
    /* Hotspot Highlight */
    .hotspot-box { position: absolute; cursor: pointer; z-index: 30; box-sizing: border-box; border: 2px solid #818cf8; border-radius: 4px; background: rgba(99, 102, 241, 0.25); box-shadow: 0 0 20px rgba(99, 102, 241, 0.5); transition: all 0.3s ease; }
    .hotspot-box.click-mode { animation: pulse-border 1.8s infinite; }
    @keyframes pulse-border {
      0% { box-shadow: 0 0 0 0 rgba(129, 140, 248, 0.7), inset 0 0 10px rgba(129, 140, 248, 0.3); }
      70% { box-shadow: 0 0 0 16px rgba(129, 140, 248, 0), inset 0 0 20px rgba(129, 140, 248, 0.5); }
      100% { box-shadow: 0 0 0 0 rgba(129, 140, 248, 0), inset 0 0 10px rgba(129, 140, 248, 0.3); }
    }

    /* Tooltip Balloon */
    .tooltip { position: absolute; z-index: 40; background: rgba(15, 23, 42, 0.95); backdrop-filter: blur(16px); border: 1px solid rgba(129, 140, 248, 0.4); border-radius: 16px; padding: 16px; color: #ffffff; max-width: 380px; min-width: 240px; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5), 0 0 15px rgba(99, 102, 241, 0.2); animation: fadeIn 0.3s ease; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: translateY(0); } }
    .tooltip-header { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-weight: 700; font-size: 13px; color: #818cf8; margin-bottom: 8px; padding-bottom: 6px; border-bottom: 1px solid rgba(255,255,255,0.1); }
    .tooltip-title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 800; color: #38bdf8; }
    .tooltip-desc { font-size: 12px; line-height: 1.5; color: #e2e8f0; margin-bottom: 0; white-space: pre-wrap; max-height: 200px; overflow-y: auto; }
    .tooltip-btn { background: linear-gradient(135deg, #4f46e5, #7c3aed); color: #fff; border: 1px solid rgba(129, 140, 248, 0.4); padding: 6px 14px; border-radius: 12px; font-weight: 700; font-size: 12px; cursor: pointer; transition: all 0.2s; flex-shrink: 0; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.4); }
    .tooltip-btn:hover:not(:disabled) { filter: brightness(1.15); transform: translateY(-1px); }
    .tooltip-btn:disabled { background: #334155 !important; color: #94a3b8 !important; cursor: not-allowed !important; opacity: 0.6 !important; box-shadow: none !important; border-color: transparent !important; }

    /* Input & Select Overlay */
    .overlay-input { width: 100%; height: 100%; background: #0f172a; border: 2px solid #818cf8; border-radius: 6px; padding: 4px 8px; color: #fff; font-size: 12px; outline: none; box-shadow: 0 0 12px rgba(129, 140, 248, 0.5); box-sizing: border-box; }

    /* Shake Effect */
    .shake { animation: shake 0.4s cubic-bezier(.36,.07,.19,.97) both; }
    @keyframes shake {
      10%, 90% { transform: translate3d(-2px, 0, 0); }
      20%, 80% { transform: translate3d(4px, 0, 0); }
      30%, 50%, 70% { transform: translate3d(-6px, 0, 0); }
      40%, 60% { transform: translate3d(6px, 0, 0); }
    }

    /* Modal Completion */
    .modal-overlay { position: fixed; inset: 0; background: rgba(3, 7, 18, 0.85); backdrop-filter: blur(8px); display: none; align-items: center; justify-content: center; z-index: 100; }
    .modal-card { background: #0f172a; border: 1px solid rgba(255,255,255,0.15); border-radius: 20px; padding: 36px; text-align: center; max-width: 440px; width: 90%; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
    .modal-title { font-size: 24px; font-weight: 800; color: #f8fafc; margin-bottom: 12px; }
    .modal-desc { font-size: 14px; color: #94a3b8; line-height: 1.6; margin-bottom: 24px; }
    .modal-actions { display: flex; gap: 12px; justify-content: center; }
    .btn-secondary { background: #1e293b; color: #cbd5e1; border: 1px solid rgba(255,255,255,0.1); padding: 10px 20px; border-radius: 10px; font-weight: 600; cursor: pointer; }
    .btn-primary { background: linear-gradient(135deg, #0284c7, #4f46e5); color: #fff; border: none; padding: 10px 20px; border-radius: 10px; font-weight: 600; cursor: pointer; }
  </style>
</head>
<body>
  <div class="player-container">
    <div class="top-bar">
      <div class="brand">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/></svg>
        TutorFlow
      </div>
      <div class="title" id="tutorialTitle"></div>
      <div class="progress-box">
        <span id="stepCounter">Passo 1 de 1</span>
        <div class="progress-bar-bg">
          <div class="progress-bar-fill" id="progressBar"></div>
        </div>
      </div>
    </div>

    <div class="viewport" id="viewport">
      <div class="img-wrapper" id="imgWrapper">
        <img id="stepImg" class="step-img" src="" alt="Passo" />
        <div class="overlay-cutout" id="overlayCutout"></div>
        <div id="hotspotBox" class="hotspot-box"></div>
        <div id="tooltip" class="tooltip">
          <div class="tooltip-header">
            <span class="tooltip-title" id="tooltipHeader">📌 Passo Atual</span>
            <button class="tooltip-btn" id="tooltipBtn">Avançar &rarr;</button>
          </div>
          <div class="tooltip-desc" id="tooltipDesc">Descrição do passo</div>
        </div>
      </div>
    </div>
  </div>

  <div class="modal-overlay" id="completionModal">
    <div class="modal-card">
      <div style="font-size:48px; margin-bottom:12px;">🎉</div>
      <div class="modal-title">Tutorial Concluído!</div>
      <div class="modal-desc">Você completou todas as etapas deste tutorial interativo com sucesso.</div>
      <div class="modal-actions">
        <button class="btn-secondary" onclick="restartTutorial()">Refazer</button>
      </div>
    </div>
  </div>

  <script id="tutorflow-project-data" type="application/json">${tutorialJson.replace(/<\/script>/g, '<\\/script>')}</script>
  <script>
    let tutorialData;
    try {
      tutorialData = JSON.parse(document.getElementById('tutorflow-project-data').textContent);
    } catch(e) {
      tutorialData = ${tutorialJson};
    }

    let currentStepIndex = 0;

    function escapeHtml(str) {
      if (!str) return '';
      return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    const tutorialTitleEl = document.getElementById('tutorialTitle');
    const stepCounterEl = document.getElementById('stepCounter');
    const progressBarEl = document.getElementById('progressBar');
    const stepImgEl = document.getElementById('stepImg');
    const overlayCutout = document.getElementById('overlayCutout');
    const hotspotBox = document.getElementById('hotspotBox');
    const tooltip = document.getElementById('tooltip');
    const tooltipHeader = document.getElementById('tooltipHeader');
    const tooltipDesc = document.getElementById('tooltipDesc');
    const tooltipBtn = document.getElementById('tooltipBtn');
    const imgWrapper = document.getElementById('imgWrapper');

    tutorialTitleEl.textContent = tutorialData.title || 'Tutorial Interativo';

    function triggerConfetti() {
      if (typeof confetti === 'function') {
        try {
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 },
            colors: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e', '#fbbf24']
          });
          setTimeout(function() {
            confetti({
              particleCount: 50,
              angle: 60,
              spread: 55,
              origin: { x: 0 },
              colors: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e', '#fbbf24']
            });
            confetti({
              particleCount: 50,
              angle: 120,
              spread: 55,
              origin: { x: 1 },
              colors: ['#38bdf8', '#818cf8', '#34d399', '#f43f5e', '#fbbf24']
            });
          }, 250);
        } catch(e) {}
      }
    }

    function renderStep(index) {
      const cardContainerExisting = document.getElementById('infoCardContainer');

      if (!tutorialData.steps || index >= tutorialData.steps.length) {
        if (cardContainerExisting) cardContainerExisting.style.display = 'none';
        imgWrapper.style.display = 'none';
        document.getElementById('completionModal').style.display = 'flex';
        triggerConfetti();
        return;
      }

      currentStepIndex = index;
      const step = tutorialData.steps[index];
      const total = tutorialData.steps.length;

      stepCounterEl.textContent = 'Passo ' + (index + 1) + ' de ' + total;
      progressBarEl.style.width = (((index + 1) / total) * 100) + '%';

      const isInfo = step.stepType === 'info';
      const isWarning = step.stepType === 'warning';

      if (isInfo || isWarning) {
        imgWrapper.style.display = 'none';
        
        let cardContainer = cardContainerExisting;
        if (!cardContainer) {
          cardContainer = document.createElement('div');
          cardContainer.id = 'infoCardContainer';
          document.getElementById('viewport').appendChild(cardContainer);
        }
        cardContainer.style.cssText = 'width: 100%; max-width: 680px; display: flex; justify-content: center; align-items: center; z-index: 40; margin: auto; padding: 20px; box-sizing: border-box;';
        cardContainer.style.display = 'flex';

        if (isInfo) {
          const titleHtml = step.title ? '<h3 style="font-size: 18px; font-weight: 800; color: #064e3b; margin-bottom: 8px; margin-top: 0;">' + escapeHtml(step.title) + '</h3>' : '';
          const cardImgHtml = step.cardImageUrl ? '<div style="margin-top: 12px; border-radius: 12px; overflow: hidden; background: rgba(6,78,59,0.08); padding: 4px;"><img src="' + step.cardImageUrl + '" style="max-width: 100%; max-height: 240px; object-fit: contain; border-radius: 8px; display: block; margin: auto;" /></div>' : '';
          cardContainer.innerHTML =
            '<div style="width: 100%; border-radius: 16px; border: 1px solid #34d399; background: #e6f4ea; padding: 32px; color: #064e3b; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); font-family: system-ui, -apple-system, sans-serif;">' +
              '<div style="display: flex; align-items: flex-start; gap: 16px; margin-bottom: 24px;">' +
                '<div style="width: 48px; height: 48px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #b7e4c7; color: #064e3b; box-shadow: 0 2px 8px rgba(6, 78, 59, 0.15); border: 1px solid rgba(16, 185, 129, 0.3);">' +
                  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>' +
                '</div>' +
                '<div style="flex: 1;">' +
                  titleHtml +
                  '<p style="font-size: 15px; font-weight: 500; line-height: 1.6; color: #065f46; white-space: pre-wrap; margin: 0;">' + escapeHtml(step.description || '') + '</p>' +
                  cardImgHtml +
                '</div>' +
              '</div>' +
              '<div style="display: flex; justify-content: flex-end;">' +
                '<button onclick="nextStep()" style="background: #34a853; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: 0 4px 14px rgba(52, 168, 83, 0.3); transition: all 0.2s;">Entendi / Continuar &rarr;</button>' +
              '</div>' +
            '</div>';
        } else {
          const cardImgHtml = step.cardImageUrl ? '<div style="margin-top: 12px; border-radius: 12px; overflow: hidden; background: rgba(234,67,53,0.08); padding: 4px;"><img src="' + step.cardImageUrl + '" style="max-width: 100%; max-height: 240px; object-fit: contain; border-radius: 8px; display: block; margin: auto;" /></div>' : '';
          cardContainer.innerHTML =
            '<div style="width: 100%; border-radius: 16px; border: 1px solid #fca5a5; background: #fce8e6; padding: 32px; color: #7f1d1d; box-shadow: 0 20px 25px -5px rgba(0,0,0,0.5); font-family: system-ui, -apple-system, sans-serif;">' +
              '<div style="display: flex; align-items: flex-start; gap: 16px; margin-bottom: 24px;">' +
                '<div style="width: 48px; height: 48px; flex-shrink: 0; display: flex; align-items: center; justify-content: center; border-radius: 50%; background: #ea4335; color: white; box-shadow: 0 4px 12px rgba(234, 67, 53, 0.3);">' +
                  '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>' +
                '</div>' +
                '<div style="flex: 1;">' +
                  '<h3 style="font-size: 18px; font-weight: 800; color: #7f1d1d; margin-bottom: 8px; margin-top: 0;">*' + escapeHtml(step.title || 'Atenção') + '</h3>' +
                  '<p style="font-size: 15px; font-weight: 500; line-height: 1.6; color: #991b1b; white-space: pre-wrap; margin: 0;">' + escapeHtml(step.description || '') + '</p>' +
                  cardImgHtml +
                '</div>' +
              '</div>' +
              '<div style="display: flex; justify-content: flex-end;">' +
                '<button onclick="nextStep()" style="background: #ea4335; color: white; border: none; padding: 12px 24px; border-radius: 12px; font-weight: 700; font-size: 14px; cursor: pointer; box-shadow: 0 4px 14px rgba(234, 67, 53, 0.3); transition: all 0.2s;">Entendi / Continuar &rarr;</button>' +
              '</div>' +
            '</div>';
        }
        return;
      }

      const cardContainer = document.getElementById('infoCardContainer');
      if (cardContainer) cardContainer.style.display = 'none';
      imgWrapper.style.display = 'flex';

      stepImgEl.src = step.image;

      stepImgEl.onload = function() {
        updatePositions(step);
      };
      if (stepImgEl.complete && stepImgEl.naturalWidth > 0) {
        updatePositions(step);
      }
    }

    function updatePositions(step) {
      if (!step) return;

      const hs = step.hotspot || { x: 40, y: 40, width: 20, height: 10 };

      // Polygon clip-path for dark overlay cutout
      overlayCutout.style.clipPath = 'polygon(' +
        '0% 0%, 100% 0%, 100% 100%, 0% 100%, 0% 0%, ' +
        hs.x + '% ' + hs.y + '%, ' +
        hs.x + '% ' + (hs.y + hs.height) + '%, ' +
        (hs.x + hs.width) + '% ' + (hs.y + hs.height) + '%, ' +
        (hs.x + hs.width) + '% ' + hs.y + '%, ' +
        hs.x + '% ' + hs.y + '%' +
      ')';

      // Position hotspot box using percentages matching player
      hotspotBox.style.left = hs.x + '%';
      hotspotBox.style.top = hs.y + '%';
      hotspotBox.style.width = hs.width + '%';
      hotspotBox.style.height = hs.height + '%';

      if (step.actionType === 'click') {
        hotspotBox.classList.add('click-mode');
      } else {
        hotspotBox.classList.remove('click-mode');
      }

      tooltipHeader.textContent = step.title ? ('📌 ' + step.title) : ('📌 Passo ' + (currentStepIndex + 1));
      tooltipDesc.textContent = step.description || '';

      var cardImgEl = document.getElementById('tooltipCardImg');
      if (!cardImgEl) {
        cardImgEl = document.createElement('img');
        cardImgEl.id = 'tooltipCardImg';
        cardImgEl.style.cssText = 'max-width:100%;max-height:200px;object-fit:contain;border-radius:8px;margin-top:10px;display:block;border:1px solid rgba(255,255,255,0.1);';
        tooltip.appendChild(cardImgEl);
      }
      if (step.cardImageUrl) {
        cardImgEl.src = step.cardImageUrl;
        cardImgEl.style.display = 'block';
      } else {
        cardImgEl.style.display = 'none';
      }

      // Position Tooltip dynamically to avoid overlapping hotspot
      tooltip.style.top = 'auto';
      tooltip.style.bottom = 'auto';
      tooltip.style.left = 'auto';
      tooltip.style.right = 'auto';

      if (hs.y > 50) {
        var bottomPct = Math.min(96, Math.max(2, (100 - hs.y) + 2));
        tooltip.style.bottom = bottomPct + '%';
      } else {
        var topPct = Math.min(96, Math.max(2, hs.y + hs.height + 2));
        tooltip.style.top = topPct + '%';
      }

      if (hs.x > 60) {
        var rightPct = Math.min(96, Math.max(2, 100 - (hs.x + hs.width)));
        tooltip.style.right = rightPct + '%';
      } else {
        var leftPct = Math.min(65, Math.max(2, hs.x));
        tooltip.style.left = leftPct + '%';
      }

      // Setup actions
      hotspotBox.onclick = null;
      hotspotBox.innerHTML = '';

      tooltipBtn.onclick = function(e) {
        if (e) e.stopPropagation();
        nextStep();
      };

      if (step.actionType === 'click') {
        tooltipBtn.style.display = 'none';
        hotspotBox.onclick = function(e) {
          e.stopPropagation();
          nextStep();
        };
      } else if (step.actionType === 'input') {
        tooltipBtn.style.display = 'inline-block';
        tooltipBtn.disabled = true;

        var wrap = document.createElement('form');
        wrap.style.cssText = 'display:flex;width:100%;height:100%;position:relative;align-items:center;margin:0;padding:0;';

        var input = document.createElement('input');
        input.type = 'text';
        input.className = 'overlay-input';
        input.placeholder = step.targetInputText ? ("Digite '" + step.targetInputText + "'") : "Digite aqui...";

        var updateBtnState = function() {
          var val = input.value.trim();
          tooltipBtn.disabled = val.length === 0;
        };

        input.addEventListener('input', function(e) {
          if (e) e.stopPropagation();
          updateBtnState();
        });
        input.addEventListener('keyup', updateBtnState);
        input.addEventListener('change', updateBtnState);

        input.addEventListener('keydown', function(e) {
          if (e) e.stopPropagation();
          if (e.key === 'Enter') {
            e.preventDefault();
            if (input.value.trim().length > 0) {
              nextStep();
            }
          }
        });

        wrap.onsubmit = function(e) {
          e.preventDefault();
          e.stopPropagation();
          if (input.value.trim().length > 0) {
            nextStep();
          }
        };

        wrap.appendChild(input);
        hotspotBox.appendChild(wrap);
        setTimeout(function() { input.focus(); }, 100);
      } else if (step.actionType === 'select') {
        tooltipBtn.style.display = 'none';

        var select = document.createElement('select');
        select.className = 'overlay-input';
        select.style.cssText = 'background:#0f172a;color:#fff;cursor:pointer;font-weight:600;border:2px solid #818cf8;border-radius:6px;width:100%;height:100%;padding:4px;outline:none;';

        var defaultOpt = document.createElement('option');
        defaultOpt.value = '';
        defaultOpt.disabled = true;
        defaultOpt.selected = true;
        defaultOpt.textContent = '-- Selecione uma opção --';
        select.appendChild(defaultOpt);

        var options = step.selectOptions || [];
        options.forEach(function(optVal) {
          var opt = document.createElement('option');
          opt.value = optVal;
          opt.textContent = optVal;
          opt.style.background = '#0f172a';
          opt.style.color = '#ffffff';
          select.appendChild(opt);
        });

        select.onclick = function(e) { if (e) e.stopPropagation(); };
        select.onchange = function(e) {
          if (e) e.stopPropagation();
          var val = select.value;
          if (!val) {
            tooltipBtn.disabled = true;
            return;
          }
          var target = step.targetSelectValue;
          if (target) {
            if (val === target) {
              tooltipBtn.disabled = false;
              nextStep();
            } else {
              tooltipBtn.disabled = true;
            }
          } else {
            tooltipBtn.disabled = false;
            nextStep();
          }
        };

        hotspotBox.appendChild(select);
      } else if (step.actionType === 'date') {
        tooltipBtn.style.display = 'inline-block';
        tooltipBtn.disabled = true;

        var dateInput = document.createElement('input');
        dateInput.type = 'date';
        dateInput.className = 'overlay-input';
        dateInput.style.cssText = 'background:#0f172a;color:#fff;cursor:pointer;font-weight:600;border:2px solid #818cf8;border-radius:6px;width:100%;height:100%;padding:4px;outline:none;color-scheme:dark;';

        dateInput.onclick = function(e) {
          if (e) e.stopPropagation();
          try {
            if (typeof dateInput.showPicker === 'function') {
              dateInput.showPicker();
            }
          } catch(err) {}
        };

        dateInput.onchange = function(e) {
          if (e) e.stopPropagation();
          var val = dateInput.value;
          var target = step.targetDateValue;
          if (val && (!target || val === target)) {
            tooltipBtn.disabled = false;
          } else {
            tooltipBtn.disabled = true;
          }
        };

        hotspotBox.appendChild(dateInput);
      } else if (step.actionType === 'hover') {
        tooltipBtn.style.display = 'none';
        hotspotBox.onmouseenter = function() {
          setTimeout(nextStep, 300);
        };
      } else {
        tooltipBtn.style.display = 'inline-block';
        tooltipBtn.disabled = false;
      }
    }

    overlayCutout.onclick = function() {
      imgWrapper.classList.add('shake');
      setTimeout(function() { imgWrapper.classList.remove('shake'); }, 450);
      var activeInput = hotspotBox.querySelector('input, select');
      if (activeInput) {
        setTimeout(function() { activeInput.focus(); }, 50);
      }
    };

    function nextStep() {
      renderStep(currentStepIndex + 1);
    }

    function restartTutorial() {
      document.getElementById('completionModal').style.display = 'none';
      renderStep(0);
    }

    window.nextStep = nextStep;
    window.restartTutorial = restartTutorial;

    window.addEventListener('resize', function() {
      if (tutorialData.steps && tutorialData.steps[currentStepIndex]) {
        updatePositions(tutorialData.steps[currentStepIndex]);
      }
    });

    renderStep(0);
  </script>
</body>
</html>`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
