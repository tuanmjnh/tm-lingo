import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { reviewStudentWritingWithAI } from '@/server/providers/aiManager';
import { consumeRateLimit, getRequestIp } from '@/server/security/rateLimit';

const writingReviewSchema = z.object({
  promptTitle: z.string().trim().min(2).max(140),
  promptInstruction: z.string().trim().min(4).max(320),
  ageBand: z.string().trim().min(2).max(16),
  targetCefr: z.string().trim().min(2).max(16).default('B1'),
  explanationLocale: z.string().trim().min(2).max(16).default('vi'),
  studentText: z.string().trim().min(8).max(1200),
  targetWords: z.array(z.string().trim().min(1).max(40)).max(8).default([]),
});

function buildSmartFallbackReview(input: z.infer<typeof writingReviewSchema>) {
  const isVi = input.explanationLocale === 'vi';
  const raw = input.studentText.trim();
  const words = raw.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const sentences = raw
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const lower = raw.toLowerCase();
  const usedTargets = input.targetWords.filter((w) =>
    lower.includes(w.toLowerCase())
  );

  // Basic cleanup for polished fallback version
  const normalizedSentences = sentences.map((s) => {
    const cleaned = s.replace(/\bi\b/g, 'I').replace(/\s+/g, ' ').trim();
    if (!cleaned) return '';
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  });
  const correctedText =
    normalizedSentences.filter(Boolean).join('. ') +
    (raw.endsWith('?') || raw.endsWith('!') ? '' : '.');

  let score = 68;
  if (wordCount >= 20) score += 10;
  if (wordCount >= 40) score += 6;
  if (sentences.length >= 2) score += 6;
  if (usedTargets.length >= 1) score += 5;
  if (usedTargets.length >= 2) score += 5;
  score = Math.min(95, score);

  const strengths: string[] = [];
  if (sentences.length >= 2) {
    strengths.push(
      isVi
        ? `Bạn đã diễn đạt rõ ràng thành ${sentences.length} câu hoàn chỉnh (${wordCount} từ).`
        : `Clear multi-sentence structure with ${sentences.length} sentences (${wordCount} words).`
    );
  } else {
    strengths.push(
      isVi
        ? `Bạn đã truyền tải được ý chính ngắn gọn (${wordCount} từ).`
        : `You expressed your core idea clearly (${wordCount} words).`
    );
  }
  if (usedTargets.length > 0) {
    strengths.push(
      isVi
        ? `Vận dụng tốt từ vựng chủ đề: ${usedTargets.join(', ')}.`
        : `Great use of topic vocabulary: ${usedTargets.join(', ')}.`
    );
  }

  const improvements: string[] = [];
  const unused = input.targetWords.filter(
    (w) => !lower.includes(w.toLowerCase())
  );
  if (unused.length > 0) {
    improvements.push(
      isVi
        ? `Thử chèn thêm 1–2 từ chủ đề như “${unused.slice(0, 2).join('”, “')}” để bài giàu ý hơn.`
        : `Try weaving in topic words such as “${unused.slice(0, 2).join('”, “')}” for stronger precision.`
    );
  }
  if (sentences.length < 3) {
    improvements.push(
      isVi
        ? 'Thêm 1 câu ví dụ hoặc lý do bằng “because / for example / however” để mạch văn tự nhiên hơn.'
        : 'Add one supporting reason or example with “because / for example / however” to deepen your paragraph.'
    );
  }
  if (/[.!?]$/.test(raw) === false) {
    improvements.push(
      isVi
        ? 'Nhớ đặt dấu chấm kết thúc câu và viết hoa chữ cái đầu mỗi câu nhé.'
        : 'Remember to capitalize sentence beginnings and close with proper punctuation.'
    );
  }

  const upgradedVocabulary = [
    {
      original: 'very good',
      upgraded: 'remarkable',
      meaningVi: 'đáng chú ý, xuất sắc',
      meaningEn: 'worthy of attention; notably impressive',
    },
    {
      original: 'helps a lot',
      upgraded: 'contributes significantly',
      meaningVi: 'đóng góp đáng kể',
      meaningEn: 'makes a meaningful positive difference',
    },
  ];

  return {
    score,
    cefrEstimate: input.targetCefr,
    correctedText,
    summaryFeedback: isVi
      ? 'Bài viết có ý tưởng tốt và bám sát chủ đề. Hãy xem bản gợi ý bên dưới và lưu thêm từ nâng cấp vào sổ SRS nhé!'
      : 'Solid draft that stays focused on the prompt. Review the polished version and save upgraded expressions to your SRS notebook!',
    strengths,
    improvements,
    upgradedVocabulary,
    providerUsed: 'tm-local-coach',
    modelUsed: 'rule-assisted-v1',
  };
}

export async function POST(request: NextRequest) {
  const ip = getRequestIp(request);
  const rl = consumeRateLimit(`writing-coach:${ip}`, {
    limit: 20,
    windowMs: 10 * 60 * 1000,
  });
  if (!rl.allowed) {
    return NextResponse.json(
      {
        error: 'Too many writing reviews right now. Please wait a moment.',
        retryAfterSeconds: rl.retryAfterSeconds,
      },
      {
        status: 429,
        headers: {
          'Cache-Control': 'private, no-store',
          'Retry-After': String(rl.retryAfterSeconds),
        },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON payload' },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  const parsed = writingReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid writing submission', details: parsed.error.flatten() },
      { status: 400, headers: { 'Cache-Control': 'private, no-store' } }
    );
  }

  try {
    const aiResult = await reviewStudentWritingWithAI(parsed.data);
    return NextResponse.json(aiResult, {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  } catch {
    const fallback = buildSmartFallbackReview(parsed.data);
    return NextResponse.json(fallback, {
      status: 200,
      headers: { 'Cache-Control': 'private, no-store' },
    });
  }
}
