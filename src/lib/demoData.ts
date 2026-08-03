import { Tutorial } from '../types';

/**
 * Creates sample high-quality canvas screenshots with mock UI elements
 * for instant interactive demo testing of TutorFlow.
 */
export function createDemoTutorial(): Tutorial {
  const width = 1280;
  const height = 720;

  // Create Screen 1: Dashboard Home
  const canvas1 = document.createElement('canvas');
  canvas1.width = width;
  canvas1.height = height;
  const ctx1 = canvas1.getContext('2d')!;

  // Background
  ctx1.fillStyle = '#0f172a';
  ctx1.fillRect(0, 0, width, height);

  // Top Nav
  ctx1.fillStyle = '#1e293b';
  ctx1.fillRect(0, 0, width, 64);
  ctx1.fillStyle = '#38bdf8';
  ctx1.font = 'bold 20px sans-serif';
  ctx1.fillText('⚡ SystemPro ERP', 24, 40);

  // Sidebar
  ctx1.fillStyle = '#1e293b';
  ctx1.fillRect(0, 64, 220, height - 64);

  ctx1.fillStyle = '#94a3b8';
  ctx1.font = '15px sans-serif';
  ctx1.fillText('📊 Visão Geral', 24, 120);
  ctx1.fillText('🛒 Pedidos', 24, 160);
  ctx1.fillText('📦 Produtos', 24, 200);
  ctx1.fillText('👥 Clientes', 24, 240);

  // Main Dashboard Content
  ctx1.fillStyle = '#f8fafc';
  ctx1.font = 'bold 24px sans-serif';
  ctx1.fillText('Painel de Controle', 260, 110);

  // Stats cards
  drawCard(ctx1, 260, 140, 280, 110, '#3b82f6', 'Vendas Hoje', 'R$ 14.850,00');
  drawCard(ctx1, 560, 140, 280, 110, '#10b981', 'Pedidos Ativos', '42 pedidos');
  drawCard(ctx1, 860, 140, 280, 110, '#f59e0b', 'Aguardando Envio', '8 pendentes');

  // "Novo Pedido" Button (Target for Step 1)
  ctx1.fillStyle = '#0284c7';
  roundRect(ctx1, 1020, 80, 160, 44, 8);
  ctx1.fill();
  ctx1.fillStyle = '#ffffff';
  ctx1.font = 'bold 15px sans-serif';
  ctx1.fillText('+ Novo Pedido', 1048, 107);

  const img1 = canvas1.toDataURL('image/png');

  // Screen 2: Modal Novo Pedido - Selection
  const canvas2 = document.createElement('canvas');
  canvas2.width = width;
  canvas2.height = height;
  const ctx2 = canvas2.getContext('2d')!;
  ctx2.drawImage(canvas1, 0, 0);

  // Dark overlay
  ctx2.fillStyle = 'rgba(0,0,0,0.6)';
  ctx2.fillRect(0, 0, width, height);

  // Modal box
  ctx2.fillStyle = '#1e293b';
  roundRect(ctx2, 340, 120, 600, 480, 16);
  ctx2.fill();

  ctx2.fillStyle = '#f8fafc';
  ctx2.font = 'bold 22px sans-serif';
  ctx2.fillText('Criar Novo Pedido de Venda', 380, 170);

  // Form Fields
  ctx2.fillStyle = '#cbd5e1';
  ctx2.font = '14px sans-serif';
  ctx2.fillText('Selecione o Cliente:', 380, 220);

  // Input Field Box (Target for Step 2)
  ctx2.fillStyle = '#0f172a';
  ctx2.strokeStyle = '#38bdf8';
  ctx2.lineWidth = 2;
  roundRect(ctx2, 380, 235, 520, 48, 8);
  ctx2.fill();
  ctx2.stroke();

  ctx2.fillStyle = '#94a3b8';
  ctx2.font = '15px sans-serif';
  ctx2.fillText('Digite o nome do cliente...', 400, 265);

  const img2 = canvas2.toDataURL('image/png');

  // Screen 3: Item Addition
  const canvas3 = document.createElement('canvas');
  canvas3.width = width;
  canvas3.height = height;
  const ctx3 = canvas3.getContext('2d')!;
  ctx3.drawImage(canvas2, 0, 0);

  // Filled client name
  ctx3.fillStyle = '#0f172a';
  roundRect(ctx3, 380, 235, 520, 48, 8);
  ctx3.fill();
  ctx3.fillStyle = '#f8fafc';
  ctx3.font = '15px sans-serif';
  ctx3.fillText('Empresa ABC Tecnologia Ltda', 400, 265);

  // Add Item Button (Target for Step 3)
  ctx3.fillStyle = '#10b981';
  roundRect(ctx3, 380, 320, 200, 44, 8);
  ctx3.fill();
  ctx3.fillStyle = '#ffffff';
  ctx3.font = 'bold 14px sans-serif';
  ctx3.fillText('➕ Adicionar Item', 415, 347);

  // Confirm Order Button (Target for Step 4)
  ctx3.fillStyle = '#6366f1';
  roundRect(ctx3, 700, 520, 200, 48, 8);
  ctx3.fill();
  ctx3.fillStyle = '#ffffff';
  ctx3.font = 'bold 15px sans-serif';
  ctx3.fillText('Finalizar Pedido ➔', 725, 550);

  const img3 = canvas3.toDataURL('image/png');

  return {
    id: `tut_demo_${Date.now()}`,
    title: 'Como Criar um Pedido no SystemPro ERP',
    description: 'Tutorial passo a passo demonstrativo simulando o fluxo de criação de pedido.',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    coverImage: img1,
    steps: [
      {
        id: 'step_1',
        image: img1,
        title: 'Iniciar Novo Pedido',
        description: 'Clique no botão azul "+ Novo Pedido" localizado no canto superior direito do painel de controle.',
        hotspot: { x: 79.5, y: 11.0, width: 12.8, height: 6.2 },
        actionType: 'click',
      },
      {
        id: 'step_2',
        image: img2,
        title: 'Informar o Cliente',
        description: 'Clique no campo de busca e digite o nome da empresa cliente para selecionar.',
        hotspot: { x: 29.6, y: 32.6, width: 40.8, height: 6.8 },
        actionType: 'input',
        targetInputText: 'Empresa ABC Tecnologia',
      },
      {
        id: 'step_3',
        image: img3,
        title: 'Adicionar Produtos',
        description: 'Clique no botão verde "➕ Adicionar Item" para incluir os produtos no carrinho.',
        hotspot: { x: 29.6, y: 44.4, width: 15.8, height: 6.2 },
        actionType: 'click',
      },
      {
        id: 'step_4',
        image: img3,
        title: 'Finalizar e Emitir Pedido',
        description: 'Verifique o resumo do pedido e clique em "Finalizar Pedido" para emitir a nota.',
        hotspot: { x: 54.6, y: 72.2, width: 15.8, height: 6.8 },
        actionType: 'click',
      },
    ],
  };
}

function drawCard(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, title: string, value: string) {
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.fillRect(x, y, 6, h);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '13px sans-serif';
  ctx.fillText(title, x + 20, y + 35);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(value, x + 20, y + 75);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
