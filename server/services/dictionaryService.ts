import type {
  CmsLearningPackage,
  DictionaryLookupResult,
} from '@/packages/contracts/types';
import { listCmsPackages } from '@/server/data/cmsRepository';
import { lookupContextualWordWithAI } from '@/server/providers/aiManager';

interface BuiltinWordEntry {
  word: string;
  lemma?: string;
  partOfSpeech: string;
  phonetic?: string;
  meaningVi: string;
  meaningEn: string;
  example?: string;
  assetRef?: string;
}

/**
 * Curated bilingual starter dictionary for common children's & K-12 story words.
 * Serves instant, zero-latency results even when no AI provider is configured.
 */
const BUILTIN_DICTIONARY: Record<string, BuiltinWordEntry> = {
  apple: {
    word: 'Apple',
    partOfSpeech: 'noun',
    phonetic: '/ˈæp.əl/',
    meaningVi: 'Quả táo — giòn, ngọt và giàu chất xơ',
    meaningEn: 'A crisp, sweet round fruit',
    example: 'I eat a fresh red apple every morning.',
    assetRef: 'img-apple',
  },
  banana: {
    word: 'Banana',
    partOfSpeech: 'noun',
    phonetic: '/bəˈnɑː.nə/',
    meaningVi: 'Quả chuối — mềm ngọt, màu vàng tươi',
    meaningEn: 'A soft, sweet yellow curved fruit',
    example: 'The monkey loves a ripe yellow banana.',
    assetRef: 'img-banana',
  },
  orange: {
    word: 'Orange',
    partOfSpeech: 'noun / adj',
    phonetic: '/ˈɒr.ɪndʒ/',
    meaningVi: 'Quả cam mọng nước; hoặc màu cam',
    meaningEn: 'A juicy citrus fruit, or the color orange',
    example: 'Fresh orange juice tastes sweet and bright.',
    assetRef: 'img-orange',
  },
  grape: {
    word: 'Grape',
    partOfSpeech: 'noun',
    phonetic: '/ɡreɪp/',
    meaningVi: 'Quả nho — nhỏ tròn màu tím hoặc xanh, mọc thành chùm ngọt mọng',
    meaningEn: 'A small, round, sweet purple or green fruit that grows in bunches',
    example: 'I love sharing sweet purple grapes at snack time.',
    assetRef: 'img-grape',
  },
  cat: {
    word: 'Cat',
    partOfSpeech: 'noun',
    phonetic: '/kæt/',
    meaningVi: 'Con mèo — thú cưng lông mềm kêu meo meo',
    meaningEn: 'A small furry pet that purrs and meows',
    example: 'The gentle cat sleeps by the sunny window.',
    assetRef: 'img-cat',
  },
  kitten: {
    word: 'Kitten',
    partOfSpeech: 'noun',
    phonetic: '/ˈkɪt.ən/',
    meaningVi: 'Mèo con nhỏ nhắn, đáng yêu',
    meaningEn: 'A young baby cat',
    example: 'The playful kitten chases a ball of yarn.',
    assetRef: 'img-cat',
  },
  dog: {
    word: 'Dog',
    partOfSpeech: 'noun',
    phonetic: '/dɒɡ/',
    meaningVi: 'Con chó — người bạn trung thành và thân thiện',
    meaningEn: 'A loyal, friendly pet that barks and wags its tail',
    example: 'Our dog runs happily across the green grass.',
    assetRef: 'img-dog',
  },
  puppy: {
    word: 'Puppy',
    partOfSpeech: 'noun',
    phonetic: '/ˈpʌp.i/',
    meaningVi: 'Cún con tinh nghịch',
    meaningEn: 'A young baby dog',
    example: 'The golden puppy loves to fetch the ball.',
    assetRef: 'img-dog',
  },
  duck: {
    word: 'Duck',
    partOfSpeech: 'noun',
    phonetic: '/dʌk/',
    meaningVi: 'Con vịt — thích bơi lội dưới ao và kêu cạp cạp',
    meaningEn: 'A water bird that swims and quacks',
    example: 'A yellow duck swims calmly on the pond.',
    assetRef: 'img-duck',
  },
  duckling: {
    word: 'Duckling',
    partOfSpeech: 'noun',
    phonetic: '/ˈdʌk.lɪŋ/',
    meaningVi: 'Vịt con mới nở lông vàng mịn',
    meaningEn: 'A baby duck',
    example: 'Three little ducklings follow their mother.',
    assetRef: 'img-duck',
  },
  cow: {
    word: 'Cow',
    partOfSpeech: 'noun',
    phonetic: '/kaʊ/',
    meaningVi: 'Con bò sữa — bạn thú hiền lành trên đồng cỏ kêu ùm bò và cho sữa tươi',
    meaningEn: 'A gentle farm animal that says moo and gives fresh milk',
    example: 'The spotted cow grazes happily in the sunny meadow.',
    assetRef: 'img-cow',
  },
  farm: {
    word: 'Farm',
    partOfSpeech: 'noun',
    phonetic: '/fɑːm/',
    meaningVi: 'Nông trại — nơi trồng cây và nuôi các bạn thú',
    meaningEn: 'Land where crops are grown and animals live',
    example: 'We visited a sunny farm in the countryside.',
    assetRef: 'img-story-sunny-farm',
  },
  market: {
    word: 'Market',
    partOfSpeech: 'noun',
    phonetic: '/ˈmɑː.kɪt/',
    meaningVi: 'Khu chợ — nơi mua bán rau củ, trái cây tươi',
    meaningEn: 'A lively place where fresh fruit and goods are sold',
    example: 'Mom buys sweet mangoes at the morning market.',
    assetRef: 'img-story-fruit-market',
  },
  morning: {
    word: 'Morning',
    partOfSpeech: 'noun',
    phonetic: '/ˈmɔː.nɪŋ/',
    meaningVi: 'Buổi sáng — khi mặt trời mới mọc',
    meaningEn: 'The early part of the day after sunrise',
    example: 'Good morning! The birds are singing outside.',
  },
  sunny: {
    word: 'Sunny',
    partOfSpeech: 'adjective',
    phonetic: '/ˈsʌn.i/',
    meaningVi: 'Đầy nắng, nắng đẹp ấm áp',
    meaningEn: 'Bright with warm sunshine',
    example: 'It is a sunny day for a picnic in the park.',
  },
  sun: {
    word: 'Sun',
    partOfSpeech: 'noun',
    phonetic: '/sʌn/',
    meaningVi: 'Mặt trời — nguồn ánh sáng và hơi ấm cho Trái Đất',
    meaningEn: 'The bright star that gives Earth light and warmth',
    example: 'The warm sun rises behind the hills.',
  },
  moon: {
    word: 'Moon',
    partOfSpeech: 'noun',
    phonetic: '/muːn/',
    meaningVi: 'Mặt trăng — tỏa sáng dịu nhẹ trên bầu trời đêm',
    meaningEn: 'The bright round light we see in the night sky',
    example: 'The silver moon glows softly above the trees.',
  },
  star: {
    word: 'Star',
    partOfSpeech: 'noun',
    phonetic: '/stɑːr/',
    meaningVi: 'Ngôi sao lấp lánh trên bầu trời đêm',
    meaningEn: 'A tiny twinkling point of light in the night sky',
    example: 'Count the bright stars before bedtime.',
  },
  friend: {
    word: 'Friend',
    partOfSpeech: 'noun',
    phonetic: '/frend/',
    meaningVi: 'Người bạn thân thiết cùng chơi và chia sẻ',
    meaningEn: 'Someone you like, trust, and enjoy spending time with',
    example: 'Sharing a story with a friend is wonderful.',
  },
  family: {
    word: 'Family',
    partOfSpeech: 'noun',
    phonetic: '/ˈfæm.əl.i/',
    meaningVi: 'Gia đình — bố mẹ, ông bà và các con',
    meaningEn: 'Parents, children, and relatives who love each other',
    example: 'Our family reads together every evening.',
  },
  garden: {
    word: 'Garden',
    partOfSpeech: 'noun',
    phonetic: '/ˈɡɑː.dən/',
    meaningVi: 'Khu vườn đầy hoa và cây xanh',
    meaningEn: 'A yard or space where flowers and plants grow',
    example: 'Butterflies dance across the flower garden.',
  },
  forest: {
    word: 'Forest',
    partOfSpeech: 'noun',
    phonetic: '/ˈfɒr.ɪst/',
    meaningVi: 'Khu rừng rộng lớn với rất nhiều cây cao',
    meaningEn: 'A large area filled with tall trees and wildlife',
    example: 'The little fox walked quietly through the forest.',
  },
  river: {
    word: 'River',
    partOfSpeech: 'noun',
    phonetic: '/ˈrɪv.ər/',
    meaningVi: 'Dòng sông nước chảy êm đềm',
    meaningEn: 'A long flowing stream of fresh water',
    example: 'Boats float gently down the wide river.',
  },
  pond: {
    word: 'Pond',
    partOfSpeech: 'noun',
    phonetic: '/pɒnd/',
    meaningVi: 'Ao nước nhỏ nơi vịt và cá sinh sống',
    meaningEn: 'A small, calm body of water',
    example: 'Frogs jump onto lily pads in the pond.',
  },
  bird: {
    word: 'Bird',
    partOfSpeech: 'noun',
    phonetic: '/bɜːd/',
    meaningVi: 'Chú chim có đôi cánh bay lượn và hót líu lo',
    meaningEn: 'An animal with feathers and wings that can fly',
    example: 'A blue bird sings on the garden branch.',
  },
  fox: {
    word: 'Fox',
    partOfSpeech: 'noun',
    phonetic: '/fɒks/',
    meaningVi: 'Chú cáo nhanh nhẹn và thông minh',
    meaningEn: 'A clever wild animal with a bushy tail',
    example: 'The clever fox listened carefully to the wind.',
  },
  rabbit: {
    word: 'Rabbit',
    partOfSpeech: 'noun',
    phonetic: '/ˈræb.ɪt/',
    meaningVi: 'Chú thỏ tai dài thích ăn cà rốt',
    meaningEn: 'A soft furry animal with long ears that hops',
    example: 'The white rabbit hopped over the meadow.',
  },
  bear: {
    word: 'Bear',
    partOfSpeech: 'noun',
    phonetic: '/beər/',
    meaningVi: 'Chú gấu to lớn, lông dày',
    meaningEn: 'A large furry forest animal',
    example: 'Little Bear found sweet berries near the stream.',
  },
  lion: {
    word: 'Lion',
    partOfSpeech: 'noun',
    phonetic: '/ˈlaɪ.ən/',
    meaningVi: 'Sư tử — chúa tể dũng mãnh của thảo nguyên',
    meaningEn: 'A strong big cat known as the king of the savanna',
    example: 'Even a mighty lion can be helped by a tiny mouse.',
  },
  mouse: {
    word: 'Mouse',
    partOfSpeech: 'noun',
    phonetic: '/maʊs/',
    meaningVi: 'Chú chuột nhỏ nhanh nhẹn',
    meaningEn: 'A tiny furry animal with a long thin tail',
    example: 'The brave little mouse kept its promise.',
  },
  turtle: {
    word: 'Turtle',
    partOfSpeech: 'noun',
    phonetic: '/ˈtɜː.təl/',
    meaningVi: 'Chú rùa mang mai cứng, đi chậm mà chắc',
    meaningEn: 'A gentle reptile with a hard protective shell',
    example: 'The steady turtle never gave up during the race.',
  },
  tortoise: {
    word: 'Tortoise',
    partOfSpeech: 'noun',
    phonetic: '/ˈtɔː.təs/',
    meaningVi: 'Rùa cạn — kiên trì, chậm rãi nhưng bền bỉ',
    meaningEn: 'A slow-moving land turtle with a dome-shaped shell',
    example: 'Slow and steady helped the tortoise win the race.',
  },
  hare: {
    word: 'Hare',
    partOfSpeech: 'noun',
    phonetic: '/heər/',
    meaningVi: 'Thỏ rừng chạy rất nhanh',
    meaningEn: 'A fast wild relative of the rabbit with long legs',
    example: 'The fast hare took a nap before the finish line.',
  },
  happy: {
    word: 'Happy',
    partOfSpeech: 'adjective',
    phonetic: '/ˈhæp.i/',
    meaningVi: 'Vui vẻ, hạnh phúc',
    meaningEn: 'Feeling joyful, cheerful, and glad',
    example: 'Everyone felt happy after finishing the puzzle.',
  },
  kind: {
    word: 'Kind',
    partOfSpeech: 'adjective',
    phonetic: '/kaɪnd/',
    meaningVi: 'Tốt bụng, dịu dàng và biết quan tâm người khác',
    meaningEn: 'Caring, gentle, and helpful toward others',
    example: 'A kind word can brighten someone’s whole day.',
  },
  brave: {
    word: 'Brave',
    partOfSpeech: 'adjective',
    phonetic: '/breɪv/',
    meaningVi: 'Dũng cảm, dám thử điều mới dù hơi lo lắng',
    meaningEn: 'Showing courage even when something feels difficult',
    example: 'She was brave and tried reading aloud in class.',
  },
  curious: {
    word: 'Curious',
    partOfSpeech: 'adjective',
    phonetic: '/ˈkjʊə.ri.əs/',
    meaningVi: 'Tò mò, thích đặt câu hỏi và khám phá',
    meaningEn: 'Eager to learn and discover new things',
    example: 'Curious minds ask great questions every day.',
  },
  gentle: {
    word: 'Gentle',
    partOfSpeech: 'adjective',
    phonetic: '/ˈdʒen.təl/',
    meaningVi: 'Nhẹ nhàng, êm ái và hiền hòa',
    meaningEn: 'Soft, calm, and careful',
    example: 'A gentle breeze moved the green leaves.',
  },
  sweet: {
    word: 'Sweet',
    partOfSpeech: 'adjective',
    phonetic: '/swiːt/',
    meaningVi: 'Ngọt ngào (vị ngọt hoặc dễ thương)',
    meaningEn: 'Having a sugary taste, or very kind and pleasant',
    example: 'Ripe summer peaches taste wonderfully sweet.',
  },
  fresh: {
    word: 'Fresh',
    partOfSpeech: 'adjective',
    phonetic: '/freʃ/',
    meaningVi: 'Tươi mới, trong lành',
    meaningEn: 'Newly picked, clean, or cool and refreshing',
    example: 'We picked fresh strawberries from the basket.',
  },
  basket: {
    word: 'Basket',
    partOfSpeech: 'noun',
    phonetic: '/ˈbɑː.skɪt/',
    meaningVi: 'Chiếc giỏ đan dùng để đựng trái cây hoặc đồ vật',
    meaningEn: 'A woven container used to carry fruit or items',
    example: 'Grandma filled her basket with apples and pears.',
  },
  story: {
    word: 'Story',
    partOfSpeech: 'noun',
    phonetic: '/ˈstɔː.ri/',
    meaningVi: 'Câu chuyện kể giàu trí tưởng tượng',
    meaningEn: 'A tale about characters and adventures',
    example: 'Let us read one more bedtime story tonight.',
  },
  book: {
    word: 'Book',
    partOfSpeech: 'noun',
    phonetic: '/bʊk/',
    meaningVi: 'Quyển sách mở ra nhiều thế giới thú vị',
    meaningEn: 'Printed pages bound together to read and learn',
    example: 'This picture book has colorful drawings on every page.',
  },
  water: {
    word: 'Water',
    partOfSpeech: 'noun',
    phonetic: '/ˈwɔː.tər/',
    meaningVi: 'Nước mát trong lành cần cho mọi sự sống',
    meaningEn: 'Clear liquid essential for drinking and nature',
    example: 'Remember to drink plenty of clean water.',
  },
  tree: {
    word: 'Tree',
    partOfSpeech: 'noun',
    phonetic: '/triː/',
    meaningVi: 'Cây xanh cho bóng mát và quả ngọt',
    meaningEn: 'A tall plant with a wooden trunk, branches, and leaves',
    example: 'We rested under the shade of a big oak tree.',
  },
  flower: {
    word: 'Flower',
    partOfSpeech: 'noun',
    phonetic: '/ˈflaʊ.ər/',
    meaningVi: 'Bông hoa nở rực rỡ nhiều màu sắc',
    meaningEn: 'The colorful blooming part of a plant',
    example: 'A bright yellow flower opened in the morning sun.',
  },
  cloud: {
    word: 'Cloud',
    partOfSpeech: 'noun',
    phonetic: '/klaʊd/',
    meaningVi: 'Đám mây trắng bồng bềnh trên bầu trời',
    meaningEn: 'A soft fluffy shape floating high in the sky',
    example: 'That fluffy white cloud looks like a sleeping sheep.',
  },
  rain: {
    word: 'Rain',
    partOfSpeech: 'noun / verb',
    phonetic: '/reɪn/',
    meaningVi: 'Cơn mưa rơi giúp cây cối xanh tươi',
    meaningEn: 'Drops of water falling from clouds',
    example: 'After the warm rain, a rainbow appeared.',
  },
  rainbow: {
    word: 'Rainbow',
    partOfSpeech: 'noun',
    phonetic: '/ˈreɪn.bəʊ/',
    meaningVi: 'Cầu vồng bảy sắc sau cơn mưa',
    meaningEn: 'A colorful arch in the sky after rain and sun',
    example: 'Look! A bright rainbow stretches over the hills.',
  },
  share: {
    word: 'Share',
    partOfSpeech: 'verb',
    phonetic: '/ʃeər/',
    meaningVi: 'Chia sẻ cùng bạn bè và người thân',
    meaningEn: 'To give part of what you have to others',
    example: 'It feels great to share snacks with friends.',
  },
  play: {
    word: 'Play',
    partOfSpeech: 'verb',
    phonetic: '/pleɪ/',
    meaningVi: 'Vui chơi, tham gia trò chơi',
    meaningEn: 'To have fun doing a game or activity',
    example: 'The puppies play together on the lawn.',
  },
  swim: {
    word: 'Swim',
    partOfSpeech: 'verb',
    phonetic: '/swɪm/',
    meaningVi: 'Bơi lội trong nước',
    meaningEn: 'To move smoothly through water',
    example: 'Little ducks learn to swim very quickly.',
  },
  listen: {
    word: 'Listen',
    partOfSpeech: 'verb',
    phonetic: '/ˈlɪs.ən/',
    meaningVi: 'Lắng nghe chăm chú',
    meaningEn: 'To pay close attention to sounds or words',
    example: 'Listen carefully to the melody of the birds.',
  },
  sleep: {
    word: 'Sleep',
    partOfSpeech: 'verb / noun',
    phonetic: '/sliːp/',
    meaningVi: 'Ngủ ngon để cơ thể nghỉ ngơi',
    meaningEn: 'To rest with eyes closed at night',
    example: 'Good night and sleep peacefully under the stars.',
  },
  dream: {
    word: 'Dream',
    partOfSpeech: 'noun / verb',
    phonetic: '/driːm/',
    meaningVi: 'Giấc mơ đẹp hoặc ước mơ lớn',
    meaningEn: 'Pictures in your mind during sleep, or a big wish',
    example: 'Sweet dreams of flying over rainbow clouds.',
  },
  táo: {
    word: 'Táo',
    partOfSpeech: 'danh từ',
    meaningVi: 'Apple — Quả táo giòn ngọt giàu dinh dưỡng',
    meaningEn: 'Apple — a sweet, crunchy red or green fruit',
    example: 'Bé thích ăn một quả táo đỏ giòn.',
    assetRef: 'img-apple',
  },
  chuối: {
    word: 'Chuối',
    partOfSpeech: 'danh từ',
    meaningVi: 'Banana — Quả chuối vàng mềm ngọt',
    meaningEn: 'Banana — a soft, sweet yellow fruit',
    example: 'Nải chuối chín vàng thơm lừng trên bàn.',
    assetRef: 'img-banana',
  },
  cam: {
    word: 'Cam',
    partOfSpeech: 'danh từ',
    meaningVi: 'Orange — Quả cam mọng nước giàu vitamin C',
    meaningEn: 'Orange — a juicy citrus fruit rich in vitamin C',
    example: 'Một ly nước cam tươi rất mát lành.',
    assetRef: 'img-orange',
  },
  mèo: {
    word: 'Mèo',
    partOfSpeech: 'danh từ',
    meaningVi: 'Cat — Bạn mèo con lông mềm kêu meo meo',
    meaningEn: 'Cat — a gentle furry kitten',
    example: 'Chú mèo nhỏ đang sưởi nắng ngoài hiên.',
    assetRef: 'img-cat',
  },
  chó: {
    word: 'Chó',
    partOfSpeech: 'danh từ',
    meaningVi: 'Dog — Bạn cún tinh nghịch và thân thiện',
    meaningEn: 'Dog — a friendly playful puppy',
    example: 'Chú chó con vẫy đuôi đón bé đi học về.',
    assetRef: 'img-dog',
  },
  cún: {
    word: 'Cún',
    partOfSpeech: 'danh từ',
    meaningVi: 'Puppy — Chú chó con đáng yêu',
    meaningEn: 'Puppy — an adorable baby dog',
    example: 'Bạn cún chạy tung tăng ngoài sân cỏ.',
    assetRef: 'img-dog',
  },
  vịt: {
    word: 'Vịt',
    partOfSpeech: 'danh từ',
    meaningVi: 'Duck — Chú vịt vàng thích bơi dưới ao',
    meaningEn: 'Duck — a cheerful yellow duckling',
    example: 'Đàn vịt con bơi thẳng hàng trên mặt hồ.',
    assetRef: 'img-duck',
  },
  rùa: {
    word: 'Rùa',
    partOfSpeech: 'danh từ',
    meaningVi: 'Turtle / Tortoise — Chú rùa kiên trì, bền bỉ',
    meaningEn: 'Turtle / Tortoise — a steady, patient reptile',
    example: 'Chú rùa kiên nhẫn bước từng bước tới đích.',
  },
  thỏ: {
    word: 'Thỏ',
    partOfSpeech: 'danh từ',
    meaningVi: 'Rabbit / Hare — Bạn thỏ tai dài chạy nhanh',
    meaningEn: 'Rabbit / Hare — a quick fluffy animal with long ears',
    example: 'Bạn thỏ trắng nhảy qua bãi cỏ xanh.',
  },
};

function cleanToken(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

function generateLookupCandidates(normalized: string): string[] {
  const candidates = new Set<string>([normalized]);
  if (normalized.length > 3 && normalized.endsWith('ies')) {
    candidates.add(`${normalized.slice(0, -3)}y`);
  }
  if (normalized.length > 3 && normalized.endsWith('es')) {
    candidates.add(normalized.slice(0, -2));
  }
  if (normalized.length > 2 && normalized.endsWith('s')) {
    candidates.add(normalized.slice(0, -1));
  }
  if (normalized.length > 4 && normalized.endsWith('ing')) {
    candidates.add(normalized.slice(0, -3));
    candidates.add(`${normalized.slice(0, -3)}e`);
  }
  if (normalized.length > 3 && normalized.endsWith('ed')) {
    candidates.add(normalized.slice(0, -2));
    candidates.add(normalized.slice(0, -1));
  }
  return Array.from(candidates);
}

interface CacheSlot {
  entry: DictionaryLookupResult;
  expiresAt: number;
}

const lookupCache = new Map<string, CacheSlot>();
const MAX_CACHE_ENTRIES = 2000;
const CACHE_TTL_MS = 6 * 60 * 60 * 1000;

function getFromCache(key: string): DictionaryLookupResult | null {
  const hit = lookupCache.get(key);
  if (!hit) return null;
  if (hit.expiresAt <= Date.now()) {
    lookupCache.delete(key);
    return null;
  }
  return hit.entry;
}

function setInCache(key: string, entry: DictionaryLookupResult): void {
  if (lookupCache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = lookupCache.keys().next().value;
    if (firstKey) lookupCache.delete(firstKey);
  }
  lookupCache.set(key, {
    entry,
    expiresAt: Date.now() + CACHE_TTL_MS,
  });
}

function findInCmsPackages(
  candidates: string[],
  displayWord: string,
  normalized: string,
  packages: CmsLearningPackage[]
): DictionaryLookupResult | null {
  for (const pkg of packages) {
    for (const concept of pkg.concepts ?? []) {
      const locs = concept.localizations ?? {};
      const enLoc = locs.en;
      const viLoc = locs.vi;
      for (const [, loc] of Object.entries(locs)) {
        const termNorm = cleanToken(loc.term ?? '');
        if (!termNorm) continue;
        // Match full term or single-word token inside a short phrase (e.g. "red apple" matches "apple")
        const termTokens = termNorm.split(/\s+/);
        const matched = candidates.some(
          (cand) => cand === termNorm || (termTokens.length <= 2 && termTokens.includes(cand))
        );
        if (!matched) continue;

        const meaningVi =
          viLoc?.explanation ||
          (viLoc?.term && enLoc?.term
            ? `${viLoc.term} (${enLoc.term})`
            : viLoc?.term) ||
          enLoc?.explanation ||
          loc.term;
        const meaningEn =
          enLoc?.explanation ||
          (enLoc?.term && viLoc?.term
            ? `${enLoc.term} — ${viLoc.term}`
            : enLoc?.term) ||
          loc.term;

        return {
          word: displayWord,
          normalized,
          lemma: enLoc?.term || loc.term,
          partOfSpeech: 'vocab',
          phonetic: enLoc?.pronunciationGuide || loc.pronunciationGuide,
          meaningVi,
          meaningEn,
          example: enLoc?.example || viLoc?.example || loc.example,
          assetRef: concept.assetRef || undefined,
          source: 'cms',
        };
      }
    }
  }
  return null;
}

function findInBuiltinDictionary(
  candidates: string[],
  displayWord: string,
  normalized: string
): DictionaryLookupResult | null {
  for (const cand of candidates) {
    const hit = BUILTIN_DICTIONARY[cand];
    if (hit) {
      return {
        word: displayWord || hit.word,
        normalized,
        lemma: hit.lemma ?? hit.word,
        partOfSpeech: hit.partOfSpeech,
        phonetic: hit.phonetic,
        meaningVi: hit.meaningVi,
        meaningEn: hit.meaningEn,
        example: hit.example,
        assetRef: hit.assetRef,
        source: 'builtin',
      };
    }
  }
  return null;
}

export async function lookupStoryWord(input: {
  word: string;
  sentence?: string;
  sourceLocale: string;
  targetLocale: string;
  ageBand?: string;
}): Promise<DictionaryLookupResult> {
  const displayWord = input.word.trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').slice(0, 60);
  const normalized = cleanToken(displayWord);
  if (!normalized) {
    return {
      word: displayWord || input.word.slice(0, 60),
      normalized: '',
      meaningVi: 'Chạm vào một từ trong câu để nghe phát âm chậm và xem nghĩa.',
      meaningEn: 'Tap a word in the story to hear its pronunciation and meaning.',
      source: 'fallback',
    };
  }

  const cacheKey = `${normalized}:${input.sourceLocale}:${input.targetLocale}:${input.ageBand ?? ''}`;
  const cached = getFromCache(cacheKey);
  if (cached) {
    return { ...cached, word: displayWord || cached.word };
  }

  const candidates = generateLookupCandidates(normalized);

  // 1. Check live published CMS vocabulary packages first (includes artwork & curriculum guides)
  try {
    const packages = await listCmsPackages({ publishedOnly: true });
    const cmsHit = findInCmsPackages(candidates, displayWord, normalized, packages);
    if (cmsHit) {
      setInCache(cacheKey, cmsHit);
      return cmsHit;
    }
  } catch {
    // non-blocking — continue to built-in / AI lookup
  }

  // 2. Check built-in bilingual kid-friendly dictionary
  const builtinHit = findInBuiltinDictionary(candidates, displayWord, normalized);
  if (builtinHit) {
    setInCache(cacheKey, builtinHit);
    return builtinHit;
  }

  // 3. Contextual AI lookup via configured TM-Lingo AI provider (or GEMINI_API_KEY fallback)
  try {
    const aiResult = await lookupContextualWordWithAI({
      word: displayWord,
      sentence: input.sentence?.slice(0, 400),
      sourceLocale: input.sourceLocale,
      targetLocale: input.targetLocale,
      ageBand: input.ageBand,
    });
    const entry: DictionaryLookupResult = {
      word: displayWord,
      normalized,
      lemma: aiResult.lemma || displayWord,
      partOfSpeech: aiResult.partOfSpeech,
      phonetic: aiResult.phonetic,
      meaningVi: aiResult.meaningVi,
      meaningEn: aiResult.meaningEn,
      example: aiResult.example,
      source: 'ai',
    };
    setInCache(cacheKey, entry);
    return entry;
  } catch {
    // Graceful fallback when AI is unconfigured or unreachable
    return {
      word: displayWord,
      normalized,
      meaningVi:
        'Chạm "Nghe chậm" để luyện đọc từ này, hoặc bấm "Lưu ôn tập" để ghi nhớ vào bộ từ khó.',
      meaningEn:
        'Tap "Listen slowly" to practice pronouncing this word, or save it to your review deck.',
      source: 'fallback',
    };
  }
}
