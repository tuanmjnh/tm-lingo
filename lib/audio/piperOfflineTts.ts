'use client';

export interface PiperOfflineVoiceInfo {
  piperVoiceId: string;
  locale: string;
  labelVi: string;
  labelEn: string;
  gender: 'female' | 'male';
}

export const PIPER_OFFLINE_VOICES: PiperOfflineVoiceInfo[] = [
  {
    piperVoiceId: 'vi_VN-vais1000-medium',
    locale: 'vi',
    labelVi: 'Mai Offline (Piper · Nữ miền Bắc)',
    labelEn: 'Mai Offline (Piper · Vietnamese Female)',
    gender: 'female',
  },
  {
    piperVoiceId: 'vi_VN-25hours_single-low',
    locale: 'vi',
    labelVi: 'Việt Offline Nhẹ (Piper · Tiết kiệm dung lượng)',
    labelEn: 'Vietnamese Compact (Piper · Lightweight)',
    gender: 'female',
  },
  {
    piperVoiceId: 'en_US-amy-medium',
    locale: 'en',
    labelVi: 'Amy Offline (Piper · Anh-Mỹ Nữ)',
    labelEn: 'Amy Offline (Piper · US Female)',
    gender: 'female',
  },
  {
    piperVoiceId: 'en_US-ryan-medium',
    locale: 'en',
    labelVi: 'Ryan Offline (Piper · Anh-Mỹ Nam)',
    labelEn: 'Ryan Offline (Piper · US Male)',
    gender: 'male',
  },
  {
    piperVoiceId: 'en_GB-alba-medium',
    locale: 'en',
    labelVi: 'Alba Offline (Piper · Anh-Anh Nữ)',
    labelEn: 'Alba Offline (Piper · UK Female)',
    gender: 'female',
  },
  {
    piperVoiceId: 'fr_FR-siwis-medium',
    locale: 'fr',
    labelVi: 'Siwis Offline (Piper · Tiếng Pháp)',
    labelEn: 'Siwis Offline (Piper · French)',
    gender: 'female',
  },
  {
    piperVoiceId: 'es_ES-davefx-medium',
    locale: 'es',
    labelVi: 'Davefx Offline (Piper · Tiếng Tây Ban Nha)',
    labelEn: 'Davefx Offline (Piper · Spanish)',
    gender: 'male',
  },
  {
    piperVoiceId: 'zh_CN-huayan-medium',
    locale: 'zh',
    labelVi: 'Huayan Offline (Piper · Tiếng Trung)',
    labelEn: 'Huayan Offline (Piper · Chinese)',
    gender: 'female',
  },
];

function normalizeBase(locale: string): string {
  return (locale || 'en').trim().toLowerCase().split(/[-_]/)[0] || 'en';
}

export function resolvePiperVoiceId(
  locale: string,
  accent?: string,
  voiceId?: string
): string | null {
  const base = normalizeBase(locale);
  const vId = (voiceId || '').toLowerCase();
  const acc = (accent || '').toLowerCase();

  if (base === 'vi') {
    return 'vi_VN-vais1000-medium';
  }
  if (base === 'en') {
    if (acc === 'en-gb') return 'en_GB-alba-medium';
    if (
      vId.includes('playful') ||
      vId.includes('puck') ||
      vId.includes('charon') ||
      vId.includes('fenrir') ||
      vId.includes('ryan')
    ) {
      return 'en_US-ryan-medium';
    }
    return 'en_US-amy-medium';
  }
  if (base === 'fr') return 'fr_FR-siwis-medium';
  if (base === 'es') return 'es_ES-davefx-medium';
  if (base === 'zh') return 'zh_CN-huayan-medium';
  return null;
}

async function loadPiperModule() {
  return import('@mintplex-labs/piper-tts-web');
}

export async function getStoredPiperVoices(): Promise<string[]> {
  if (typeof window === 'undefined') return [];
  try {
    const piper = await loadPiperModule();
    return await piper.stored();
  } catch {
    return [];
  }
}

export async function isPiperVoiceStored(piperVoiceId: string): Promise<boolean> {
  const list = await getStoredPiperVoices();
  return list.includes(piperVoiceId);
}

export async function downloadPiperVoice(
  piperVoiceId: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  if (typeof window === 'undefined') return;
  const piper = await loadPiperModule();
  await piper.download(piperVoiceId, (progress) => {
    if (progress.total > 0 && onProgress) {
      const pct = Math.min(100, Math.round((progress.loaded / progress.total) * 100));
      onProgress(pct);
    }
  });
}

export async function removePiperVoice(piperVoiceId: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const piper = await loadPiperModule();
  await piper.remove(piperVoiceId);
}

/**
 * Synthesizes speech in the browser using Piper WASM/ONNX.
 * If `requireDownloaded` is true, only runs if the model is already cached in OPFS
 * (avoiding surprise ~40MB downloads during normal playback).
 */
export async function synthesizeOfflinePiper(options: {
  text: string;
  locale: string;
  accent?: string;
  voiceId?: string;
  requireDownloaded?: boolean;
}): Promise<{ url: string; piperVoiceId: string } | null> {
  if (typeof window === 'undefined') return null;
  const cleanText = options.text.trim();
  if (!cleanText) return null;

  const piperVoiceId = resolvePiperVoiceId(
    options.locale,
    options.accent,
    options.voiceId
  );
  if (!piperVoiceId) return null;

  try {
    if (options.requireDownloaded) {
      const downloaded = await isPiperVoiceStored(piperVoiceId);
      if (!downloaded) return null;
    }

    const piper = await loadPiperModule();
    const wavBlob = await piper.predict({
      text: cleanText,
      voiceId: piperVoiceId,
    });
    if (!wavBlob || wavBlob.size < 64) return null;

    return {
      url: URL.createObjectURL(wavBlob),
      piperVoiceId,
    };
  } catch (err) {
    console.warn('[Piper Offline TTS] synthesis failed:', err);
    return null;
  }
}
