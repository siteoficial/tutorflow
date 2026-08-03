/**
 * Utility to extract screenshot frames from a video file (MP4/WebM)
 * using HTML5 Canvas and video frame comparison.
 */

export interface FrameExtractionProgress {
  currentFrame: number;
  totalFramesExpected: number;
  progress: number; // 0 to 100
  message: string;
}

export async function extractFramesFromVideo(
  videoFile: File,
  maxFrames: number = 15,
  onProgress?: (info: FrameExtractionProgress) => void
): Promise<string[]> {
  return new Promise((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    const url = URL.createObjectURL(videoFile);
    video.src = url;

    video.onloadedmetadata = async () => {
      try {
        const duration = video.duration;
        if (!duration || isNaN(duration)) {
          URL.revokeObjectURL(url);
          return reject(new Error("Não foi possível determinar a duração do vídeo."));
        }

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          return reject(new Error("Falha ao inicializar o contexto 2D do Canvas."));
        }

        // Set max canvas resolution for optimal Gemini processing
        const maxWidth = 1280;
        const scale = Math.min(1, maxWidth / video.videoWidth);
        canvas.width = Math.round(video.videoWidth * scale) || 1280;
        canvas.height = Math.round(video.videoHeight * scale) || 720;

        const capturedFrames: string[] = [];
        let previousImageData: ImageData | null = null;

        // Calculate sample timestamps across duration
        const stepTime = Math.max(0.8, duration / (maxFrames * 1.5));
        let currentTime = 0.2; // Start slightly past 0

        while (currentTime < duration && capturedFrames.length < maxFrames) {
          await seekToTime(video, currentTime);

          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const currentImageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

          let isSignificantChange = true;

          if (previousImageData) {
            const diff = calculateFrameDifference(previousImageData, currentImageData);
            // Ignore minor flickering, capture only when screen changes noticeably (> 8% change)
            isSignificantChange = diff > 0.08;
          }

          if (isSignificantChange || capturedFrames.length === 0) {
            const dataUrl = canvas.toDataURL("image/png", 0.85);
            capturedFrames.push(dataUrl);
            previousImageData = currentImageData;

            if (onProgress) {
              onProgress({
                currentFrame: capturedFrames.length,
                totalFramesExpected: maxFrames,
                progress: Math.min(95, Math.round((currentTime / duration) * 100)),
                message: `Capturando frame ${capturedFrames.length}...`,
              });
            }
          }

          currentTime += stepTime;
        }

        // Ensure at least 1 frame was captured
        if (capturedFrames.length === 0) {
          await seekToTime(video, 0.5);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          capturedFrames.push(canvas.toDataURL("image/png", 0.85));
        }

        URL.revokeObjectURL(url);
        resolve(capturedFrames);
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Erro ao carregar o arquivo de vídeo. Verifique se o formato é suportado."));
    };
  });
}

function seekToTime(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise((resolve) => {
    const onSeeked = () => {
      video.removeEventListener("seeked", onSeeked);
      resolve();
    };
    video.addEventListener("seeked", onSeeked);
    video.currentTime = time;
  });
}

/**
 * Calculates normalized RGB pixel difference ratio between two frames.
 */
function calculateFrameDifference(a: ImageData, b: ImageData): number {
  const dataA = a.data;
  const dataB = b.data;
  const length = dataA.length;
  let totalDiff = 0;
  // Sample every 16th pixel for high speed performance
  const step = 16 * 4;

  let samples = 0;
  for (let i = 0; i < length; i += step) {
    const diffR = Math.abs(dataA[i] - dataB[i]);
    const diffG = Math.abs(dataA[i + 1] - dataB[i + 1]);
    const diffB = Math.abs(dataA[i + 2] - dataB[i + 2]);
    totalDiff += (diffR + diffG + diffB) / (3 * 255);
    samples++;
  }

  return samples > 0 ? totalDiff / samples : 0;
}
