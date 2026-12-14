import { Modality, type LiveConnectConfig } from '@google/genai';
import { AGENT_FUNCTION_DECLARATIONS } from './agent-tools';
import { DEFAULT_VOICE, buildSystemInstruction, type PromptOptions } from './agent-prompt';

/**
 * Live models in order of preference. The token route falls through this list
 * when one is unavailable for the key, so a retired preview model can't take
 * the whole agent down.
 */
export const LIVE_MODELS = [
  'gemini-3.1-flash-live-preview',
  'gemini-2.5-flash-native-audio-preview-12-2025',
  'gemini-2.5-flash-native-audio-latest',
] as const;

/** Terms a general ASR mangles and a property call cannot afford to get wrong. */
const SPEECH_VOCABULARY = [
  'BHK', '1BHK', '2BHK', '3BHK', '4BHK', 'lakh', 'crore', 'carpet area', 'super area', 'possession', 'RERA',
  'ready to move', 'under construction', 'new launch', 'site visit', 'booking amount', 'home loan', 'EMI',
  'registry', 'sq ft', 'sq yard', 'Noida', 'Greater Noida', 'Gurgaon', 'Gurugram', 'Dwarka Expressway',
  'Whitefield', 'Koregaon Park', 'Hinjewadi', 'Gachibowli', 'Nallagandla', 'Chembur', 'Byculla', 'Altamount Road',
  'Nungambakkam', 'Panathur', 'Prestige', 'Lodha', 'Godrej', 'DLF', 'Sobha', 'Piramal', 'Brigade', 'Aparna', 'VTP',
];

export interface LiveConfigOptions extends PromptOptions {
  voice?: string;
  resumeHandle?: string;
}

/**
 * The single definition of an Elena session. Built on the server and baked into
 * the ephemeral token, which the Live API treats as authoritative — so the
 * browser can't rewrite the prompt, the tools or the guardrails.
 */
export function buildLiveConfig(opts: LiveConfigOptions = {}): LiveConnectConfig {
  const { resumeHandle, voice = DEFAULT_VOICE, ...promptOpts } = opts;

  // The first code is the ASR's primary hypothesis. With hi-IN first, English
  // speech comes back in Devanagari, which looks like a language switch.
  const languageCodes = promptOpts.openingLanguage === 'english' ? ['en-IN', 'hi-IN'] : ['hi-IN', 'en-IN'];

  return {
    responseModalities: [Modality.AUDIO],
    systemInstruction: buildSystemInstruction(promptOpts),
    speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voice } } },
    // Pinned languages stop the transcriber drifting into unrelated scripts on noise.
    inputAudioTranscription: { languageCodes, customVocabulary: SPEECH_VOCABULARY },
    outputAudioTranscription: { languageCodes },
    tools: [{ functionDeclarations: AGENT_FUNCTION_DECLARATIONS }],
    realtimeInputConfig: {
      automaticActivityDetection: {
        // Long enough to survive a breath mid-budget, short enough to feel immediate.
        silenceDurationMs: 650,
        prefixPaddingMs: 200,
      },
    },
    // Without this a long call hits the context ceiling and the server drops it.
    contextWindowCompression: { slidingWindow: {} },
    sessionResumption: resumeHandle ? { handle: resumeHandle } : {},
    temperature: 0.8,
  };
}
