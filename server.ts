import express from "express";
import path from "path";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Increase JSON payload limit for base64 screenshot arrays
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Endpoint: Health check
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", app: "TutorFlow" });
});

// API Endpoint: Analyze Frames using Gemini Multimodal
app.post("/api/analyze-frames", async (req, res) => {
  try {
    const { images, titleHint } = req.body;

    if (!images || !Array.isArray(images) || images.length === 0) {
      return res.status(400).json({ error: "Nenhuma imagem foi fornecida para análise." });
    }

    const ai = getGeminiClient();

    // Prepare multimodal parts for Gemini
    // images is an array of base64 data URLs (e.g., "data:image/png;base64,...")
    const imageParts = images.map((imgDataUrl: string) => {
      const matches = imgDataUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (matches) {
        return {
          inlineData: {
            mimeType: matches[1],
            data: matches[2],
          },
        };
      }
      return {
        inlineData: {
          mimeType: "image/png",
          data: imgDataUrl.replace(/^data:image\/\w+;base64,/, ""),
        },
      };
    });

    const promptText = `Você é um instrutor de UX e criação de tutoriais interativos.
Análise a sequência de ${images.length} captura(s) de tela extraídas de uma gravação de tela de um sistema/software${titleHint ? ` relacionado a: ${titleHint}` : ""}.

Para CADA imagem na sequência, identifique:
1. Um título curto e direto para a ação (ex: "Clique no botão 'Novo Pedido'", "Preencha o campo Email").
2. Uma descrição clara e amigável orientando o usuário sobre o que fazer nesta tela.
3. As coordenadas do 'hotspot' (a região exata onde ocorre o clique ou a interação principal):
   - x: posição X do canto superior esquerdo em % (0 a 100) da largura da imagem.
   - y: posição Y do canto superior esquerdo em % (0 a 100) da altura da imagem.
   - width: largura da região em % (5 a 30) da largura da imagem.
   - height: altura da região em % (3 a 20) da altura da imagem.
4. O tipo de ação (actionType):
   - "click" se for clicar em botão, link ou menu.
   - "input" se for digitar algo em um campo de texto.
   - "hover" se for passar o mouse por cima.
   - "scroll" se for rolar a página.
   - "observe" se for apenas ler ou analisar a tela sem clicar.
5. Se o actionType for "input", especifique o texto sugere digitar em "targetInputText".

Retorne uma lista estruturada de exatamente ${images.length} passos na mesma ordem das imagens recebidas.`;

    const contents = {
      parts: [
        ...imageParts,
        { text: promptText }
      ]
    };

    // Models to try in order of preference
    const modelsToTry = ["gemini-2.5-flash", "gemini-1.5-flash", "gemini-2.0-flash", "gemini-3.6-flash"];
    let response: any = null;
    let lastError: any = null;

    for (const model of modelsToTry) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          console.log(`[TutorFlow] Executando análise Gemini com modelo '${model}' (tentativa ${attempt})...`);
          response = await ai.models.generateContent({
            model,
            contents,
            config: {
              systemInstruction: "Retorne a resposta estritamente em formato JSON estruturado conforme o esquema.",
              responseMimeType: "application/json",
              responseSchema: {
                type: Type.OBJECT,
                properties: {
                  steps: {
                    type: Type.ARRAY,
                    description: "Lista de passos do tutorial para cada imagem",
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        title: { type: Type.STRING, description: "Título do passo" },
                        description: { type: Type.STRING, description: "Orientação detalhada para o usuário" },
                        hotspot: {
                          type: Type.OBJECT,
                          description: "Região da interação em porcentagem (0-100)",
                          properties: {
                            x: { type: Type.NUMBER, description: "Posição X %" },
                            y: { type: Type.NUMBER, description: "Posição Y %" },
                            width: { type: Type.NUMBER, description: "Largura %" },
                            height: { type: Type.NUMBER, description: "Altura %" },
                          },
                          required: ["x", "y", "width", "height"],
                        },
                        actionType: {
                          type: Type.STRING,
                          description: "click, input, hover, scroll ou observe",
                        },
                        targetInputText: { type: Type.STRING, description: "Texto para digitar se for input" },
                      },
                      required: ["title", "description", "hotspot", "actionType"],
                    },
                  },
                },
                required: ["steps"],
              },
            },
          });
          if (response) break;
        } catch (err: any) {
          lastError = err;
          const errMessage = err?.message || err?.error?.message || (typeof err === 'object' ? JSON.stringify(err) : String(err));
          console.warn(`[TutorFlow] Erro no Gemini (${model}, tentativa ${attempt}):`, errMessage);

          const isQuota = errMessage.includes('429') || errMessage.toLowerCase().includes('quota') || err?.status === 429;
          if (isQuota) {
            console.warn(`[TutorFlow] Quota excedida para ${model}, alternando para o próximo modelo...`);
            break; // Se deu erro de limite de requisições/quota, pula direto para o próximo modelo
          }

          await new Promise((r) => setTimeout(r, 1000));
        }
      }
      if (response) break;
    }

    if (!response) {
      const detail = lastError?.error?.message || lastError?.message || "Serviço temporariamente indisponível";
      throw new Error(`O serviço de IA do Gemini está temporariamente em alta demanda. (${detail}). Tente novamente em alguns instantes ou continue no modo manual.`);
    }

    const jsonText = response.text || "{}";
    const parsed = JSON.parse(jsonText);

    res.json({
      success: true,
      steps: parsed.steps || [],
    });
  } catch (error: any) {
    console.error("Erro na análise do Gemini:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Erro ao processar as imagens com o Gemini AI.",
    });
  }
});

// Vite Integration & Production Static Serving
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[TutorFlow] Servidor rodando na porta ${PORT}`);
  });
}

setupServer();
