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

const LEGACY_PIPER_HF_BASE =
  'https://huggingface.co/diffusionstudio/piper-voices/resolve/main/';
const OFFICIAL_PIPER_HF_BASE =
  'https://huggingface.co/rhasspy/piper-voices/resolve/main/';
const PIPER_WASM_CACHE_NAME = 'tm-lingo-piper-wasm-v1';
const PIPER_RUNTIME_URLS = [
  'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.wasm',
  'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize.data',
  'https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort-wasm-simd.wasm',
  'https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/ort-wasm.wasm',
];

let piperFetchInstalled = false;
let activePiperSessionVoiceId: string | null = null;
let opfsSupportPromise: Promise<boolean> | null = null;

/**
 * Checks whether the current browser supports OPFS writable streams used by
 * @mintplex-labs/piper-tts-web (iOS Safari & private tabs do not expose
 * FileSystemFileHandle.prototype.createWritable on the main thread).
 */
export async function isPiperOfflineSupported(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (!opfsSupportPromise) {
    opfsSupportPromise = (async () => {
      try {
        if (
          typeof navigator === 'undefined' ||
          !navigator.storage ||
          typeof navigator.storage.getDirectory !== 'function'
        ) {
          return false;
        }
        const root = await navigator.storage.getDirectory();
        const dir = await root.getDirectoryHandle('piper', { create: true });
        const probe = await dir.getFileHandle('.opfs-probe', { create: true });
        const canWrite = typeof probe.createWritable === 'function';
        try {
          await dir.removeEntry('.opfs-probe');
        } catch {
          // ignore cleanup failure
        }
        return canWrite;
      } catch {
        return false;
      }
    })();
  }
  return opfsSupportPromise;
}

function installPiperFetchRewrite(): void {
  if (typeof window === 'undefined' || piperFetchInstalled) return;
  piperFetchInstalled = true;

  const originalFetch =
    typeof window.fetch === 'function' ? window.fetch.bind(window) : null;
  if (!originalFetch) return;

  const wrappedFetch: typeof window.fetch = async (
    input: RequestInfo | URL,
    init?: RequestInit
  ) => {
    const rawUrl =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : typeof Request !== 'undefined' && input instanceof Request
            ? input.url
            : '';

    // Rewrite legacy HuggingFace mirror URLs and fail loudly on non-2xx so
    // piper-tts-web never saves an HTML error response as a corrupted .onnx file
    if (rawUrl.startsWith(LEGACY_PIPER_HF_BASE)) {
      const rewritten =
        OFFICIAL_PIPER_HF_BASE + rawUrl.slice(LEGACY_PIPER_HF_BASE.length);
      const res =
        typeof Request !== 'undefined' && input instanceof Request
          ? await originalFetch(new Request(rewritten, input), init)
          : await originalFetch(rewritten, init);
      if (!res.ok) {
        throw new Error(`Piper voice download failed (${res.status})`);
      }
      return res;
    }

    // Serve cached Piper WASM & ONNX Runtime binaries offline when available
    if (
      rawUrl &&
      PIPER_RUNTIME_URLS.includes(rawUrl) &&
      'caches' in window
    ) {
      try {
        const cache = await window.caches.open(PIPER_WASM_CACHE_NAME);
        const cached = await cache.match(rawUrl);
        if (cached) return cached;
        const fresh = await originalFetch(input, init);
        if (fresh.ok) {
          cache.put(rawUrl, fresh.clone()).catch(() => undefined);
        }
        return fresh;
      } catch {
        // fall through to normal fetch
      }
    }

    return originalFetch(input, init);
  };

  try {
    const desc = Object.getOwnPropertyDescriptor(window, 'fetch');
    if (desc && !desc.writable) {
      if (!desc.configurable) {
        return;
      }
      Object.defineProperty(window, 'fetch', {
        value: wrappedFetch,
        writable: true,
        configurable: true,
      });
      return;
    }
    window.fetch = wrappedFetch;
  } catch {
    // Gracefully skip patching when a browser extension or sandbox locks window.fetch
  }
}

async function precachePiperRuntimeAssets(): Promise<void> {
  if (typeof window === 'undefined' || !('caches' in window)) return;
  try {
    const cache = await window.caches.open(PIPER_WASM_CACHE_NAME);
    await Promise.all(
      PIPER_RUNTIME_URLS.map(async (url) => {
        const hit = await cache.match(url);
        if (hit) return;
        const res = await fetch(url, { mode: 'cors', credentials: 'omit' });
        if (res.ok) {
          await cache.put(url, res);
        }
      })
    );
  } catch {
    // Non-fatal: SW or online fetch can still supply runtime files
  }
}

async function loadPiperModule() {
  installPiperFetchRewrite();
  return import('@mintplex-labs/piper-tts-web');
}

function resetPiperSingleton(piper: Awaited<ReturnType<typeof loadPiperModule>>): void {
  const sessionCtor = piper.TtsSession as unknown as { _instance?: unknown };
  if (sessionCtor && '_instance' in sessionCtor) {
    sessionCtor._instance = null;
  }
  activePiperSessionVoiceId = null;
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
  const supported = await isPiperOfflineSupported();
  if (!supported) {
    throw new Error(
      'Trình duyệt này chưa hỗ trợ lưu gói giọng Piper WASM (OPFS). Hệ thống vẫn đọc ổn định bằng giọng đám mây và bộ nhớ đệm.'
    );
  }

  const piper = await loadPiperModule();
  await piper.download(piperVoiceId, (progress) => {
    if (progress.total > 0 && onProgress) {
      const pct = Math.min(95, Math.round((progress.loaded / progress.total) * 95));
      onProgress(pct);
    }
  });

  // piper-tts-web@1.0.5 does not await writeBlob() inside download(); poll OPFS briefly to confirm persistence
  let persisted = false;
  for (let attempt = 0; attempt < 15; attempt += 1) {
    if (await isPiperVoiceStored(piperVoiceId)) {
      persisted = true;
      break;
    }
    await new Promise((resolve) => window.setTimeout(resolve, 200));
  }
  if (!persisted) {
    throw new Error(
      'Không thể lưu gói giọng Piper vào bộ nhớ thiết bị. Vui lòng kiểm tra dung lượng trống hoặc thử lại.'
    );
  }

  // Pre-cache Piper WASM & ONNX Runtime binaries so offline playback works without internet
  await precachePiperRuntimeAssets();
  onProgress?.(100);
}

export async function removePiperVoice(piperVoiceId: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const piper = await loadPiperModule();
  if (activePiperSessionVoiceId === piperVoiceId) {
    resetPiperSingleton(piper);
  }
  await piper.remove(piperVoiceId);
}

/**
 * Synthesizes speech in the browser using Piper WASM/ONNX.
 * If `requireDownloaded` is true, only runs if the model is already cached in OPFS
 * (avoiding surprise ~40-65MB downloads during normal playback).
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

    // Workaround for piper-tts-web@1.0.5 broken TtsSession._instance singleton:
    // switching between languages (e.g. EN -> VI) must reset the cached ONNX session.
    if (
      activePiperSessionVoiceId &&
      activePiperSessionVoiceId !== piperVoiceId
    ) {
      resetPiperSingleton(piper);
    }

    activePiperSessionVoiceId = piperVoiceId;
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
    try {
      const piper = await loadPiperModule();
      resetPiperSingleton(piper);
    } catch {
      // ignore cleanup error
    }
    return null;
  }
}
