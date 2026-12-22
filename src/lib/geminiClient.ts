import { GoogleGenAI } from '@google/genai';

const MAX_INPUT_BYTES = 4 * 1024 * 1024;
const ALLOWED_IMAGE_MIME = new Set(['image/png', 'image/jpeg', 'image/webp']);

let cachedClient: GoogleGenAI | null = null;
let cachedKey = '';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  if (!apiKey) return null;
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        timeout: 60_000,
        headers: { 'User-Agent': 'aistudio-build' },
      },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

export interface ParsedImageDataUrl {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
  byteLength: number;
}

export function parseImageDataUrl(raw: unknown): ParsedImageDataUrl | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;
  const normalizedMime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
  if (!ALLOWED_IMAGE_MIME.has(normalizedMime)) return null;
  const base64Data = match[2].replace(/\s+/g, '');
  if (!base64Data) return null;
  const byteLength = Buffer.byteLength(base64Data, 'base64');
  if (byteLength === 0 || byteLength > MAX_INPUT_BYTES) return null;
  return {
    mimeType: normalizedMime as 'image/png' | 'image/jpeg' | 'image/webp',
    base64Data,
    byteLength,
  };
}

export interface GeminiCutoutResult {
  imageDataUrl: string;
  mimeType: string;
  mode: 'chroma-green';
}

const CHROMA_CUTOUT_PROMPT = [
  'Replace the entire background of this photo with a completely flat, solid, uniform pure neon chroma-key green (#00FF00).',
  'Keep the foreground person/subject 100% identical and untouched: preserve exact face, facial features, skin tone, hair strands, glasses, ears, neck, hands, posture, pose, lighting, and clothing (especially black or dark suits, jackets, turtlenecks, and shirts — do NOT remove or fade any dark clothing).',
  'Separate the subject from the background with razor-clean, natural edges around hair and shoulders.',
  'The background must be ONLY flat uniform #00FF00 green from edge to edge with zero gradients, zero shadows, zero floor, zero studio props, zero text, and zero green glow or reflection on the subject.',
  'Do not crop, zoom, shift, or reframe the subject — keep the exact same framing and aspect ratio as the original photo.',
].join(' ');

type InteractionStep = {
  type?: string;
  content?: Array<{ type?: string; data?: string; mime_type?: string }>;
};

export async function isolateSubjectOnChromaGreen(
  parsed: ParsedImageDataUrl
): Promise<GeminiCutoutResult> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const interaction = await ai.interactions.create({
    model: 'gemini-3.1-flash-lite-image',
    input: [
      {
        type: 'image',
        data: parsed.base64Data,
        mime_type: parsed.mimeType,
      },
      {
        type: 'text',
        text: CHROMA_CUTOUT_PROMPT,
      },
    ],
    response_format: {
      type: 'image',
    },
    store: false,
  });

  let imgData = interaction.output_image?.data;
  let imgMime = interaction.output_image?.mime_type || 'image/png';

  if (!imgData && Array.isArray((interaction as { steps?: InteractionStep[] }).steps)) {
    const steps = (interaction as { steps?: InteractionStep[] }).steps ?? [];
    for (const step of steps) {
      if (step.type === 'model_output' && Array.isArray(step.content)) {
        for (const block of step.content) {
          if (block.type === 'image' && block.data) {
            imgData = block.data;
            imgMime = block.mime_type || 'image/png';
            break;
          }
        }
      }
      if (imgData) break;
    }
  }

  if (!imgData) {
    throw new Error('NO_IMAGE_OUTPUT');
  }

  return {
    imageDataUrl: `data:${imgMime};base64,${imgData}`,
    mimeType: imgMime,
    mode: 'chroma-green',
  };
}
