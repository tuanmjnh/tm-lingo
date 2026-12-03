import type {
  CmsLearningPackage,
  ExperienceMode,
  PublicationSnapshotRecord,
  StoryBook,
} from '@/packages/contracts/types';

const PRESCHOOL_EXPERIENCE_MODES: ExperienceMode[] = [
  'guided',
  'flashcards',
  'listening',
  'game',
  'explore',
  'story',
];

/**
 * Pedagogically structured Preschool (Ages 3-5 · Mầm non · Pre-A1) curriculum.
 * Complements Unit 1 (lp-fruits-a1) and Unit 2 (lp-farm-a1) with 6 core early-childhood
 * topics (25 illustrated bilingual EN/VI concepts) and 4 companion picture stories.
 */
export function buildPreschoolPackages(): CmsLearningPackage[] {
  const now = new Date().toISOString();

  return [
    // Unit 3: Rainbow Colors
    {
      id: 'lp-colors-3-5',
      schemaVersion: 1,
      topicId: 'topic.colors-3-5',
      ageBand: ['3-5'],
      learningLevel: 'starter',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: PRESCHOOL_EXPERIENCE_MODES,
      titles: {
        en: 'Rainbow Colors',
        vi: 'Thế Giới Màu Sắc',
      },
      summaries: {
        en: 'Explore bright red, blue, yellow, and green through balloons, flowers, and playful animals.',
        vi: 'Khám phá màu đỏ, xanh dương, vàng và xanh lá qua bóng bay, hoa hướng dương và bạn ếch nhỏ.',
      },
      conceptCount: 4,
      concepts: [
        {
          conceptId: 'color.red',
          schemaVersion: 1,
          assetRef: 'img-color-red',
          localizations: {
            en: {
              term: 'red',
              example: 'I see a bright red balloon.',
              explanation: 'A warm, cheerful color like a strawberry or a red balloon.',
              pronunciationGuide: 'RED',
            },
            vi: {
              term: 'màu đỏ',
              example: 'Bé thấy một quả bóng bay màu đỏ tươi.',
              explanation: 'Màu rực rỡ như quả dâu tây và bóng bay đỏ. Bé thử chỉ một đồ vật màu đỏ quanh mình nhé.',
            },
          },
        },
        {
          conceptId: 'color.blue',
          schemaVersion: 1,
          assetRef: 'img-color-blue',
          localizations: {
            en: {
              term: 'blue',
              example: 'The little whale is blue.',
              explanation: 'A calm, cool color like the daytime sky and ocean water.',
              pronunciationGuide: 'BLOO',
            },
            vi: {
              term: 'màu xanh dương',
              example: 'Bạn cá voi nhỏ có màu xanh dương.',
              explanation: 'Màu mát dịu của bầu trời trong xanh và nước biển êm đềm.',
            },
          },
        },
        {
          conceptId: 'color.yellow',
          schemaVersion: 1,
          assetRef: 'img-color-yellow',
          localizations: {
            en: {
              term: 'yellow',
              example: 'Look at the sunny yellow flower.',
              explanation: 'A bright, happy color like warm sunshine and sunflowers.',
              pronunciationGuide: 'YEL-oh',
            },
            vi: {
              term: 'màu vàng',
              example: 'Nhìn bông hoa màu vàng rực rỡ kìa.',
              explanation: 'Màu tươi sáng như ánh nắng buổi sáng và hoa hướng dương.',
            },
          },
        },
        {
          conceptId: 'color.green',
          schemaVersion: 1,
          assetRef: 'img-color-green',
          localizations: {
            en: {
              term: 'green',
              example: 'The green frog hops on a leaf.',
              explanation: 'A fresh nature color like soft grass, leaves, and little frogs.',
              pronunciationGuide: 'GREEN',
            },
            vi: {
              term: 'màu xanh lá',
              example: 'Chú ếch màu xanh lá nhảy lên chiếc lá.',
              explanation: 'Màu xanh tươi mát của cỏ cây, lá non và chú ếch nhỏ.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-colors-3-5-v1',
      createdAt: now,
      updatedAt: now,
    },

    // Unit 4: Counting Fun 1-5
    {
      id: 'lp-numbers-3-5',
      schemaVersion: 1,
      topicId: 'topic.numbers-3-5',
      ageBand: ['3-5'],
      learningLevel: 'starter',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: PRESCHOOL_EXPERIENCE_MODES,
      titles: {
        en: 'Counting Fun 1–5',
        vi: 'Đếm Số Vui Nhộn 1–5',
      },
      summaries: {
        en: 'Count from one to five with glowing stars and gentle finger-counting cues for little hands.',
        vi: 'Tập đếm từ 1 đến 5 cùng những ngôi sao rực rỡ và trò chơi đếm ngón tay vui nhộn.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'number.one',
          schemaVersion: 1,
          assetRef: 'img-number-one',
          localizations: {
            en: {
              term: 'one',
              example: 'I have one bright star.',
              explanation: 'Count just one! Hold up one little finger.',
              pronunciationGuide: 'WUHN',
            },
            vi: {
              term: 'số một (1)',
              example: 'Bé có một ngôi sao sáng.',
              explanation: 'Bé giơ một ngón tay xinh lên và đếm thật to "one" nhé.',
            },
          },
        },
        {
          conceptId: 'number.two',
          schemaVersion: 1,
          assetRef: 'img-number-two',
          localizations: {
            en: {
              term: 'two',
              example: 'Two happy stars shine together.',
              explanation: 'One and one more make two! Clap your hands two times.',
              pronunciationGuide: 'TOO',
            },
            vi: {
              term: 'số hai (2)',
              example: 'Hai ngôi sao vui vẻ tỏa sáng cùng nhau.',
              explanation: 'Một thêm một là hai! Bé vỗ tay hai cái cùng bố mẹ nhé.',
            },
          },
        },
        {
          conceptId: 'number.three',
          schemaVersion: 1,
          assetRef: 'img-number-three',
          localizations: {
            en: {
              term: 'three',
              example: 'Let us count three yellow stars.',
              explanation: 'One, two, three! Show three fingers in the air.',
              pronunciationGuide: 'THREE',
            },
            vi: {
              term: 'số ba (3)',
              example: 'Cùng đếm ba ngôi sao vàng nhé.',
              explanation: 'Một, hai, ba! Bé đếm 3 ngôi sao trên bức tranh nhé.',
            },
          },
        },
        {
          conceptId: 'number.four',
          schemaVersion: 1,
          assetRef: 'img-number-four',
          localizations: {
            en: {
              term: 'four',
              example: 'Four green stars dance in a row.',
              explanation: 'Count slowly up to four: one, two, three, four.',
              pronunciationGuide: 'FAWR',
            },
            vi: {
              term: 'số bốn (4)',
              example: 'Bốn ngôi sao xanh xếp thành một hàng.',
              explanation: 'Bé đếm chậm theo từng ngôi sao: một, hai, ba, bốn.',
            },
          },
        },
        {
          conceptId: 'number.five',
          schemaVersion: 1,
          assetRef: 'img-number-five',
          localizations: {
            en: {
              term: 'five',
              example: 'High five! Five little blue stars.',
              explanation: 'A whole hand has five fingers! Give a happy high five.',
              pronunciationGuide: 'FAIV',
            },
            vi: {
              term: 'số năm (5)',
              example: 'Đập tay nào! Năm ngôi sao xanh bé xíu.',
              explanation: 'Cả một bàn tay xinh có đủ năm ngón tay! Bé đập tay "high five" nhé.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-numbers-3-5-v1',
      createdAt: now,
      updatedAt: now,
    },

    // Unit 5: My Loving Family
    {
      id: 'lp-family-3-5',
      schemaVersion: 1,
      topicId: 'topic.family-3-5',
      ageBand: ['3-5'],
      learningLevel: 'starter',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: PRESCHOOL_EXPERIENCE_MODES,
      titles: {
        en: 'My Loving Family',
        vi: 'Gia Đình Yêu Thương',
      },
      summaries: {
        en: 'Say hello to mom, dad, baby, and grandma with warm everyday words at home.',
        vi: 'Làm quen các từ gọi thân thương trong nhà: mẹ, bố, em bé và bà.',
      },
      conceptCount: 4,
      concepts: [
        {
          conceptId: 'family.mom',
          schemaVersion: 1,
          assetRef: 'img-family-mom',
          localizations: {
            en: {
              term: 'mom',
              example: 'Mom gives me a warm hug.',
              explanation: 'Your loving mother who cares for you every day.',
              pronunciationGuide: 'MAHM',
            },
            vi: {
              term: 'mẹ',
              example: 'Mẹ ôm bé một cái thật ấm áp.',
              explanation: 'Người mẹ dịu dàng luôn yêu thương và chăm sóc bé mỗi ngày.',
            },
          },
        },
        {
          conceptId: 'family.dad',
          schemaVersion: 1,
          assetRef: 'img-family-dad',
          localizations: {
            en: {
              term: 'dad',
              example: 'Dad reads a funny book with me.',
              explanation: 'Your cheerful father who plays and smiles with you.',
              pronunciationGuide: 'DAD',
            },
            vi: {
              term: 'bố / ba',
              example: 'Bố đọc một cuốn sách vui cùng bé.',
              explanation: 'Người bố vui tính thích chơi đùa và kể chuyện cùng bé.',
            },
          },
        },
        {
          conceptId: 'family.baby',
          schemaVersion: 1,
          assetRef: 'img-family-baby',
          localizations: {
            en: {
              term: 'baby',
              example: 'The little baby laughs out loud.',
              explanation: 'A tiny, cute little child who loves gentle songs.',
              pronunciationGuide: 'BAY-bee',
            },
            vi: {
              term: 'em bé',
              example: 'Em bé nhỏ cười khúc khích thật vui.',
              explanation: 'Em bé nhỏ xíu đáng yêu rất thích nghe hát ru và chơi ú òa.',
            },
          },
        },
        {
          conceptId: 'family.grandma',
          schemaVersion: 1,
          assetRef: 'img-family-grandma',
          localizations: {
            en: {
              term: 'grandma',
              example: 'Grandma tells a sweet bedtime story.',
              explanation: 'Your kind grandmother with warm smiles and gentle stories.',
              pronunciationGuide: 'GRAN-mah',
            },
            vi: {
              term: 'bà (bà nội / bà ngoại)',
              example: 'Bà kể một câu chuyện ngọt ngào trước giờ ngủ.',
              explanation: 'Người bà hiền hậu có nụ cười ấm áp và rất nhiều chuyện hay.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-family-3-5-v1',
      createdAt: now,
      updatedAt: now,
    },

    // Unit 6: My Little Body
    {
      id: 'lp-body-3-5',
      schemaVersion: 1,
      topicId: 'topic.body-3-5',
      ageBand: ['3-5'],
      learningLevel: 'starter',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: PRESCHOOL_EXPERIENCE_MODES,
      titles: {
        en: 'My Little Body',
        vi: 'Cơ Thể Của Bé',
      },
      summaries: {
        en: 'Point, wiggle, and clap while learning eyes, nose, hands, and feet through movement.',
        vi: 'Vừa chỉ, vừa vỗ tay và nhún nhảy để nhớ từ đôi mắt, chiếc mũi, đôi tay và đôi chân.',
      },
      conceptCount: 4,
      concepts: [
        {
          conceptId: 'body.eyes',
          schemaVersion: 1,
          assetRef: 'img-body-eyes',
          localizations: {
            en: {
              term: 'eyes',
              example: 'I see the bright world with my eyes.',
              explanation: 'Blink your two eyes! We use our eyes to look and see.',
              pronunciationGuide: 'AYZ',
            },
            vi: {
              term: 'đôi mắt',
              example: 'Bé nhìn thế giới tươi sáng bằng đôi mắt.',
              explanation: 'Bé chớp chớp đôi mắt xinh nào! Đôi mắt giúp bé nhìn thấy mọi thứ.',
            },
          },
        },
        {
          conceptId: 'body.nose',
          schemaVersion: 1,
          assetRef: 'img-body-nose',
          localizations: {
            en: {
              term: 'nose',
              example: 'Touch your cute little nose.',
              explanation: 'We use our nose to smell sweet flowers and yummy fruit.',
              pronunciationGuide: 'NOHZ',
            },
            vi: {
              term: 'chiếc mũi',
              example: 'Bé chạm nhẹ vào chiếc mũi xinh nhé.',
              explanation: 'Chiếc mũi nhỏ giúp bé ngửi mùi hoa thơm và trái cây chín ngọt.',
            },
          },
        },
        {
          conceptId: 'body.hands',
          schemaVersion: 1,
          assetRef: 'img-body-hands',
          localizations: {
            en: {
              term: 'hands',
              example: 'Clap your hands and wave hello!',
              explanation: 'We use our two hands to wave, draw, and give big hugs.',
              pronunciationGuide: 'HANDZ',
            },
            vi: {
              term: 'đôi bàn tay',
              example: 'Bé vỗ tay và vẫy tay chào nhé!',
              explanation: 'Đôi bàn tay xinh giúp bé vẽ tranh, vỗ tay và ôm người thân.',
            },
          },
        },
        {
          conceptId: 'body.feet',
          schemaVersion: 1,
          assetRef: 'img-body-feet',
          localizations: {
            en: {
              term: 'feet',
              example: 'Tap your little feet on the floor.',
              explanation: 'We use our two feet to walk, jump, and dance happily.',
              pronunciationGuide: 'FEET',
            },
            vi: {
              term: 'đôi bàn chân',
              example: 'Bé dậm nhẹ đôi bàn chân nhỏ xuống sàn nhé.',
              explanation: 'Đôi bàn chân giúp bé bước đi, nhảy nhót và chạy chơi vui vẻ.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-body-3-5-v1',
      createdAt: now,
      updatedAt: now,
    },

    // Unit 7: Sky & Weather
    {
      id: 'lp-weather-3-5',
      schemaVersion: 1,
      topicId: 'topic.weather-3-5',
      ageBand: ['3-5'],
      learningLevel: 'starter',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: PRESCHOOL_EXPERIENCE_MODES,
      titles: {
        en: 'Sky & Weather',
        vi: 'Bầu Trời & Thời Tiết',
      },
      summaries: {
        en: 'Look up at the warm sun, fluffy cloud, gentle rain, and twinkling bedtime star.',
        vi: 'Ngước nhìn lên bầu trời để làm quen ông mặt trời, đám mây, hạt mưa và ngôi sao đêm.',
      },
      conceptCount: 4,
      concepts: [
        {
          conceptId: 'weather.sun',
          schemaVersion: 1,
          assetRef: 'img-weather-sun',
          localizations: {
            en: {
              term: 'sun',
              example: 'The warm sun shines in the sky.',
              explanation: 'The bright golden sun brings warm light every morning.',
              pronunciationGuide: 'SUHN',
            },
            vi: {
              term: 'mặt trời',
              example: 'Ông mặt trời ấm áp tỏa nắng trên bầu trời.',
              explanation: 'Ông mặt trời vàng rực mang ánh nắng ấm áp đến mỗi buổi sáng.',
            },
          },
        },
        {
          conceptId: 'weather.cloud',
          schemaVersion: 1,
          assetRef: 'img-weather-cloud',
          localizations: {
            en: {
              term: 'cloud',
              example: 'A soft white cloud floats slowly by.',
              explanation: 'A fluffy cloud looks like a soft pillow in the blue sky.',
              pronunciationGuide: 'KLOWD',
            },
            vi: {
              term: 'đám mây',
              example: 'Một đám mây trắng xốp trôi chậm rãi ngang trời.',
              explanation: 'Đám mây bồng bềnh mềm mịn như chiếc gối bông trên bầu trời xanh.',
            },
          },
        },
        {
          conceptId: 'weather.rain',
          schemaVersion: 1,
          assetRef: 'img-weather-rain',
          localizations: {
            en: {
              term: 'rain',
              example: 'Pitter-patter! Gentle rain waters the flowers.',
              explanation: 'Tiny water drops that fall from clouds to help plants grow.',
              pronunciationGuide: 'RAYN',
            },
            vi: {
              term: 'cơn mưa',
              example: 'Tí tách! Cơn mưa dịu nhẹ tưới mát cho những bông hoa.',
              explanation: 'Những giọt nước nhỏ rơi từ đám mây xuống giúp cây cối lớn xanh.',
            },
          },
        },
        {
          conceptId: 'weather.star',
          schemaVersion: 1,
          assetRef: 'img-weather-star',
          localizations: {
            en: {
              term: 'star',
              example: 'Twinkle, twinkle, little golden star.',
              explanation: 'A tiny shining light that sparkles in the quiet night sky.',
              pronunciationGuide: 'STAHR',
            },
            vi: {
              term: 'ngôi sao',
              example: 'Lấp lánh, lấp lánh ngôi sao vàng bé nhỏ.',
              explanation: 'Ánh sáng nhỏ lấp lánh trên bầu trời đêm yên bình trước giờ bé ngủ.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-weather-3-5-v1',
      createdAt: now,
      updatedAt: now,
    },

    // Unit 8: Things That Go
    {
      id: 'lp-vehicles-3-5',
      schemaVersion: 1,
      topicId: 'topic.vehicles-3-5',
      ageBand: ['3-5'],
      learningLevel: 'starter',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: PRESCHOOL_EXPERIENCE_MODES,
      titles: {
        en: 'Things That Go',
        vi: 'Phương Tiện Quanh Bé',
      },
      summaries: {
        en: 'Zoom, beep, choo-choo, and sail with a red car, yellow bus, blue train, and little boat.',
        vi: 'Cùng tạo âm thanh vui nhộn với ô tô đỏ, xe buýt vàng, tàu hỏa xanh và thuyền buồm nhỏ.',
      },
      conceptCount: 4,
      concepts: [
        {
          conceptId: 'vehicle.car',
          schemaVersion: 1,
          assetRef: 'img-vehicle-car',
          localizations: {
            en: {
              term: 'car',
              example: 'Beep, beep! The red car rolls down the road.',
              explanation: 'A four-wheel family car that drives smoothly on the street.',
              pronunciationGuide: 'KAHR',
            },
            vi: {
              term: 'xe ô tô',
              example: 'Bíp bíp! Chiếc ô tô đỏ lăn bánh trên con đường.',
              explanation: 'Chiếc xe bốn bánh chở gia đình bé đi dạo phố và về thăm ông bà.',
            },
          },
        },
        {
          conceptId: 'vehicle.bus',
          schemaVersion: 1,
          assetRef: 'img-vehicle-bus',
          localizations: {
            en: {
              term: 'bus',
              example: 'The big yellow bus takes kids to school.',
              explanation: 'A long bus with lots of windows so many friends can ride together.',
              pronunciationGuide: 'BUHS',
            },
            vi: {
              term: 'xe buýt',
              example: 'Chiếc xe buýt vàng to lớn chở các bạn nhỏ đi học.',
              explanation: 'Chiếc xe dài có nhiều ô cửa sổ để thật nhiều bạn nhỏ cùng đi.',
            },
          },
        },
        {
          conceptId: 'vehicle.train',
          schemaVersion: 1,
          assetRef: 'img-vehicle-train',
          localizations: {
            en: {
              term: 'train',
              example: 'Choo-choo! The blue train rides on the track.',
              explanation: 'A cheerful train with carriages pulling along a railway track.',
              pronunciationGuide: 'TRAYN',
            },
            vi: {
              term: 'tàu hỏa',
              example: 'Xình xịch tu tu! Đoàn tàu hỏa xanh chạy trên đường ray.',
              explanation: 'Đoàn tàu có nhiều toa nối đuôi nhau kêu "tu tu xình xịch" thật vui tai.',
            },
          },
        },
        {
          conceptId: 'vehicle.boat',
          schemaVersion: 1,
          assetRef: 'img-vehicle-boat',
          localizations: {
            en: {
              term: 'boat',
              example: 'The little boat sails across the blue water.',
              explanation: 'A sailboat that floats gently on rivers, lakes, and the sea.',
              pronunciationGuide: 'BOHT',
            },
            vi: {
              term: 'con thuyền',
              example: 'Chiếc thuyền nhỏ căng buồm lướt nhẹ trên mặt nước xanh.',
              explanation: 'Chiếc thuyền nổi êm đềm trên sông hồ và biển cả cùng làn gió mát.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-vehicles-3-5-v1',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * 4 Companion Bilingual Picture Stories for Ages 3-5, each tied directly to a
 * Preschool Learning Package so children hear target words in gentle narrative context.
 */
export function buildPreschoolStories(): StoryBook[] {
  const now = new Date().toISOString();

  return [
    {
      id: 'story-rainbow-garden',
      schemaVersion: 1,
      learningPackageId: 'lp-colors-3-5',
      ageBands: ['3-5'],
      coverAssetRef: 'img-preschool-colors',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'The Rainbow Garden',
        vi: 'Khu Vườn Cầu Vồng',
      },
      summaries: {
        en: 'Walk through a cheerful garden to spot red, blue, yellow, and green treasures.',
        vi: 'Cùng dạo bước trong khu vườn rực rỡ để tìm màu đỏ, xanh dương, vàng và xanh lá.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'rainbow-seg-01',
          order: 1,
          assetRef: 'img-preschool-colors',
          textByLocale: {
            en: 'Welcome to the rainbow garden! Look at all the pretty colors around us.',
            vi: 'Chào mừng bé đến khu vườn cầu vồng! Nhìn xem xung quanh có thật nhiều màu sắc đẹp.',
          },
          explanationByLocale: {
            vi: 'Mở đầu câu chuyện: cùng bé quan sát bức tranh cầu vồng rực rỡ.',
            en: 'Story opening: look closely at the bright rainbow garden together.',
          },
        },
        {
          id: 'rainbow-seg-02',
          order: 2,
          assetRef: 'img-color-red',
          conceptRef: 'color.red',
          textByLocale: {
            en: 'Pop! A bright red balloon floats above a sweet red strawberry.',
            vi: 'Bốp! Một quả bóng bay màu đỏ tươi bay phía trên quả dâu tây đỏ ngọt.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "red" là màu đỏ. Bé nhắc lại từ "red" thật rõ nhé.',
            en: 'Key word: "red" — bright like a balloon and strawberry.',
          },
        },
        {
          id: 'rainbow-seg-03',
          order: 3,
          assetRef: 'img-color-blue',
          conceptRef: 'color.blue',
          textByLocale: {
            en: 'Splash in the little pond! A smiling blue whale waves hello.',
            vi: 'Tõm dưới làn nước mát! Một bạn cá voi màu xanh dương đang vẫy chào.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "blue" là màu xanh dương dịu mát.',
            en: 'Key word: "blue" — cool and cheerful like water and sky.',
          },
        },
        {
          id: 'rainbow-seg-04',
          order: 4,
          assetRef: 'img-color-yellow',
          conceptRef: 'color.yellow',
          textByLocale: {
            en: 'Look over here! A sunny yellow flower opens wide to say good morning.',
            vi: 'Nhìn sang đây kìa! Bông hoa màu vàng tươi xòe cánh chào buổi sáng.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "yellow" là màu vàng rực rỡ như hoa hướng dương.',
            en: 'Key word: "yellow" — warm and bright like sunshine.',
          },
        },
        {
          id: 'rainbow-seg-05',
          order: 5,
          assetRef: 'img-color-green',
          conceptRef: 'color.green',
          textByLocale: {
            en: 'Boing, boing! A tiny green frog hops onto a soft green leaf. What a colorful day!',
            vi: 'Nhảy bật lên nào! Chú ếch màu xanh lá nhảy lên chiếc lá êm. Một ngày thật nhiều màu sắc!',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "green" là màu xanh lá cây. Bé giỏi quá, đã nhận ra đủ 4 màu rồi!',
            en: 'Key word: "green" — fresh like leaves and little frogs.',
          },
        },
      ],
    },

    {
      id: 'story-counting-picnic',
      schemaVersion: 1,
      learningPackageId: 'lp-numbers-3-5',
      ageBands: ['3-5'],
      coverAssetRef: 'img-preschool-numbers',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'The Counting Picnic',
        vi: 'Buổi Dã Ngoại Đếm Số',
      },
      summaries: {
        en: 'Count from one to five with stars and picnic treats on a sunny green meadow.',
        vi: 'Cùng đếm từ 1 đến 5 với những ngôi sao rực rỡ trong buổi dã ngoại trên thảm cỏ xanh.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'picnic-seg-01',
          order: 1,
          assetRef: 'img-preschool-numbers',
          textByLocale: {
            en: 'It is picnic time on the sunny meadow! Let us count our magic stars together.',
            vi: 'Đến giờ đi dã ngoại trên thảm cỏ nắng rồi! Cùng đếm những ngôi sao kỳ diệu nhé.',
          },
          explanationByLocale: {
            vi: 'Bé sẵn sàng giơ bàn tay nhỏ lên để đếm từ 1 đến 5 cùng câu chuyện nhé.',
            en: 'Get ready to hold up your fingers and count from one to five.',
          },
        },
        {
          id: 'picnic-seg-02',
          order: 2,
          assetRef: 'img-number-one',
          conceptRef: 'number.one',
          textByLocale: {
            en: 'First, we find one red star sitting on the picnic blanket. One!',
            vi: 'Đầu tiên, bé tìm thấy một ngôi sao đỏ nằm trên chiếc khăn dã ngoại. Số một!',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "one" nghĩa là số một (1).',
            en: 'Key word: "one" — hold up one finger.',
          },
        },
        {
          id: 'picnic-seg-03',
          order: 3,
          assetRef: 'img-number-two',
          conceptRef: 'number.two',
          textByLocale: {
            en: 'Next, two orange stars peek out from the basket. One, two!',
            vi: 'Tiếp theo, hai ngôi sao cam ló ra từ chiếc giỏ xinh. Một, hai!',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "two" nghĩa là số hai (2).',
            en: 'Key word: "two" — count two stars together.',
          },
        },
        {
          id: 'picnic-seg-04',
          order: 4,
          assetRef: 'img-number-three',
          conceptRef: 'number.three',
          textByLocale: {
            en: 'Look up! Three yellow stars float like butterflies. One, two, three!',
            vi: 'Nhìn lên kìa! Ba ngôi sao vàng bay nhẹ như cánh bướm. Một, hai, ba!',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "three" nghĩa là số ba (3).',
            en: 'Key word: "three" — count one, two, three.',
          },
        },
        {
          id: 'picnic-seg-05',
          order: 5,
          assetRef: 'img-number-four',
          conceptRef: 'number.four',
          textByLocale: {
            en: 'Four green stars hop across the soft grass. One, two, three, four!',
            vi: 'Bốn ngôi sao xanh nhảy lon ton trên bãi cỏ mềm. Một, hai, ba, bốn!',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "four" nghĩa là số bốn (4).',
            en: 'Key word: "four" — count slowly up to four.',
          },
        },
        {
          id: 'picnic-seg-06',
          order: 6,
          assetRef: 'img-number-five',
          conceptRef: 'number.five',
          textByLocale: {
            en: 'Hooray! Five blue stars sparkle in the sky. Give a big high five!',
            vi: 'Hoan hô! Năm ngôi sao xanh lấp lánh trên bầu trời. Đập tay high five thật to nào!',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "five" nghĩa là số năm (5). Bé đã đếm trọn vẹn 1–2–3–4–5 rồi!',
            en: 'Key word: "five" — a full hand of five fingers!',
          },
        },
      ],
    },

    {
      id: 'story-family-morning',
      schemaVersion: 1,
      learningPackageId: 'lp-family-3-5',
      ageBands: ['3-5'],
      coverAssetRef: 'img-preschool-family',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'Morning with My Family',
        vi: 'Buổi Sáng Bên Gia Đình',
      },
      summaries: {
        en: 'Share warm hugs and cheerful morning greetings with mom, dad, baby, and grandma.',
        vi: 'Chia sẻ cái ôm ấm áp và lời chào buổi sáng thân thương cùng mẹ, bố, em bé và bà.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'family-seg-01',
          order: 1,
          assetRef: 'img-preschool-family',
          textByLocale: {
            en: 'Good morning, sunny home! Everyone in my family is smiling today.',
            vi: 'Chào buổi sáng ngôi nhà ấm áp! Mọi người trong gia đình bé đều đang mỉm cười.',
          },
          explanationByLocale: {
            vi: 'Cùng bé chào buổi sáng những người thân yêu trong gia đình nhé.',
            en: 'Start the cozy morning by greeting the whole family.',
          },
        },
        {
          id: 'family-seg-02',
          order: 2,
          assetRef: 'img-family-mom',
          conceptRef: 'family.mom',
          textByLocale: {
            en: 'Good morning, Mom! Thank you for a big, warm hug.',
            vi: 'Chào buổi sáng mẹ yêu! Cảm ơn mẹ vì cái ôm thật ấm áp.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "mom" nghĩa là mẹ. Bé nói "I love Mom" thật ngọt ngào nhé.',
            en: 'Key word: "mom" — loving and warm every morning.',
          },
        },
        {
          id: 'family-seg-03',
          order: 3,
          assetRef: 'img-family-dad',
          conceptRef: 'family.dad',
          textByLocale: {
            en: 'Good morning, Dad! Let us read our favorite picture book.',
            vi: 'Chào buổi sáng bố yêu! Bố con mình cùng đọc cuốn sách tranh nhé.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "dad" nghĩa là bố / ba.',
            en: 'Key word: "dad" — cheerful and ready to play.',
          },
        },
        {
          id: 'family-seg-04',
          order: 4,
          assetRef: 'img-family-baby',
          conceptRef: 'family.baby',
          textByLocale: {
            en: 'Peek-a-boo, little baby! The happy baby claps and giggles.',
            vi: 'Ú òa em bé nhỏ! Em bé vui vẻ vỗ tay và cười khúc khích.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "baby" nghĩa là em bé nhỏ.',
            en: 'Key word: "baby" — playful and full of giggles.',
          },
        },
        {
          id: 'family-seg-05',
          order: 5,
          assetRef: 'img-family-grandma',
          conceptRef: 'family.grandma',
          textByLocale: {
            en: 'Hello, Grandma! Grandma waves and brings sweet fruit for everyone.',
            vi: 'Con chào bà ạ! Bà vẫy tay cười hiền và mang trái cây ngọt cho cả nhà.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "grandma" nghĩa là bà. Cả nhà quây quần thật hạnh phúc!',
            en: 'Key word: "grandma" — kind and full of warm love.',
          },
        },
      ],
    },

    {
      id: 'story-sky-adventure',
      schemaVersion: 1,
      learningPackageId: 'lp-weather-3-5',
      ageBands: ['3-5'],
      coverAssetRef: 'img-preschool-weather',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'Hello Sky!',
        vi: 'Chào Bầu Trời Nhé!',
      },
      summaries: {
        en: 'Follow the sky from golden sunrise and fluffy clouds to gentle rain and a sleepy bedtime star.',
        vi: 'Theo chân bầu trời từ ánh nắng ban mai, mây trắng, cơn mưa dịu nhẹ đến ngôi sao chúc ngủ ngon.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'sky-seg-01',
          order: 1,
          assetRef: 'img-preschool-weather',
          textByLocale: {
            en: 'Look out the window! The big sky changes gently all day long.',
            vi: 'Bé nhìn ra ô cửa sổ kìa! Bầu trời rộng lớn nhẹ nhàng đổi thay suốt cả ngày.',
          },
          explanationByLocale: {
            vi: 'Cùng bé khám phá bầu trời từ buổi sáng đến buổi tối nhé.',
            en: 'Look outside and notice how the sky changes from morning to night.',
          },
        },
        {
          id: 'sky-seg-02',
          order: 2,
          assetRef: 'img-weather-sun',
          conceptRef: 'weather.sun',
          textByLocale: {
            en: 'Wake up! The golden sun smiles warmly over the hills.',
            vi: 'Thức dậy nào! Ông mặt trời vàng rực mỉm cười ấm áp trên ngọn đồi.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "sun" nghĩa là mặt trời.',
            en: 'Key word: "sun" — bright and warm in the morning.',
          },
        },
        {
          id: 'sky-seg-03',
          order: 3,
          assetRef: 'img-weather-cloud',
          conceptRef: 'weather.cloud',
          textByLocale: {
            en: 'Drift, drift! A soft white cloud floats like a cozy sheep.',
            vi: 'Trôi nhẹ, trôi nhẹ! Một đám mây trắng xốp lững lờ như chú cừu bông.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "cloud" nghĩa là đám mây.',
            en: 'Key word: "cloud" — fluffy and soft in the blue sky.',
          },
        },
        {
          id: 'sky-seg-04',
          order: 4,
          assetRef: 'img-weather-rain',
          conceptRef: 'weather.rain',
          textByLocale: {
            en: 'Drip, drop! Gentle rain falls down so little flowers can drink.',
            vi: 'Tí tách, tí tách! Cơn mưa dịu nhẹ rơi xuống cho những bông hoa nhỏ uống nước.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "rain" nghĩa là cơn mưa.',
            en: 'Key word: "rain" — gentle water drops for the garden.',
          },
        },
        {
          id: 'sky-seg-05',
          order: 5,
          assetRef: 'img-weather-star',
          conceptRef: 'weather.star',
          textByLocale: {
            en: 'Good night, little star! One golden star twinkles while we rest.',
            vi: 'Chúc ngủ ngon ngôi sao nhỏ! Một ngôi sao vàng lấp lánh khi bé vào giấc ngủ êm.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "star" nghĩa là ngôi sao. Chúc bé có thật nhiều giấc mơ đẹp!',
            en: 'Key word: "star" — sparkling softly at bedtime.',
          },
        },
      ],
    },
  ];
}

export function buildPreschoolSnapshots(
  packages: CmsLearningPackage[],
  stories: StoryBook[]
): PublicationSnapshotRecord[] {
  const pkgSnapshots: PublicationSnapshotRecord[] = packages.map((pkg) => ({
    snapshotId: pkg.publishedSnapshotId || `snap-pkg-${pkg.id}-v1`,
    entityType: 'package',
    entityId: pkg.id,
    version: 1,
    publishedBy: 'TM-Lingo Seed',
    publishedAt: pkg.updatedAt,
    payload: pkg,
  }));

  const storySnapshots: PublicationSnapshotRecord[] = stories.map((story) => ({
    snapshotId: `snap-story-${story.id}-v1`,
    entityType: 'story',
    entityId: story.id,
    version: 1,
    publishedBy: 'TM-Lingo Seed',
    publishedAt: story.updatedAt || new Date().toISOString(),
    payload: story,
  }));

  return [...pkgSnapshots, ...storySnapshots];
}
