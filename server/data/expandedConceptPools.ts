import type {
  CmsLearningPackage,
  VocabularyConcept,
} from '@/packages/contracts/types';

function makeConcept(
  conceptId: string,
  assetRef: string,
  en: { term: string; example: string; explanation: string; pronunciationGuide: string },
  vi: { term: string; example: string; explanation: string }
): VocabularyConcept {
  return {
    conceptId,
    schemaVersion: 1,
    assetRef,
    localizations: { en, vi },
  };
}

/**
 * Rich bilingual vocabulary expansion pools across all 20 TM-Lingo learning packages
 * (ages 3-5 through 15-18). Each lesson dynamically samples a fresh random group of
 * 4-5 words per session so learners enjoy non-repetitive, high-variety practice.
 */
export const EXPANDED_CONCEPT_POOLS: Record<string, VocabularyConcept[]> = {
  // ---- PRESCHOOL 3-5 ----
  'lp-fruits-a1': [
    makeConcept(
      'fruit.strawberry',
      'img-strawberry',
      {
        term: 'strawberry',
        example: 'This sweet red strawberry smells delicious.',
        explanation: 'A bright red berry covered in tiny golden seeds.',
        pronunciationGuide: 'STRAW-ber-ee',
      },
      {
        term: 'quả dâu tây',
        example: 'Quả dâu tây đỏ mọng này thật thơm ngon.',
        explanation: 'Quả dâu màu đỏ tươi, có nhiều hạt nhỏ li ti bên ngoài.',
      }
    ),
    makeConcept(
      'fruit.watermelon',
      'img-watermelon',
      {
        term: 'watermelon',
        example: 'We eat cool watermelon on a sunny afternoon.',
        explanation: 'A big green fruit that is juicy and red inside.',
        pronunciationGuide: 'WAW-ter-mel-uhn',
      },
      {
        term: 'quả dưa hấu',
        example: 'Chúng mình ăn dưa hấu mát lạnh vào buổi chiều nắng.',
        explanation: 'Quả to vỏ xanh, ruột đỏ ngọt mát và nhiều nước.',
      }
    ),
    makeConcept(
      'fruit.mango',
      'img-mango',
      {
        term: 'mango',
        example: 'The ripe yellow mango tastes very sweet.',
        explanation: 'A soft, golden tropical fruit with a rich aroma.',
        pronunciationGuide: 'MANG-goh',
      },
      {
        term: 'quả xoài',
        example: 'Quả xoài chín vàng có vị thật ngọt.',
        explanation: 'Trái cây nhiệt đới vỏ vàng cam, ruột mềm thơm lừng.',
      }
    ),
    makeConcept(
      'fruit.pineapple',
      'img-pineapple',
      {
        term: 'pineapple',
        example: 'A golden pineapple wears a spiky green crown.',
        explanation: 'A tropical yellow fruit with a leafy green top.',
        pronunciationGuide: 'PYN-ap-uhl',
      },
      {
        term: 'quả dứa / quả thơm',
        example: 'Quả dứa vàng đội chiếc vương miện lá xanh xinh xắn.',
        explanation: 'Quả có vỏ mắt vàng và chùm lá xanh ở phía trên.',
      }
    ),
    makeConcept(
      'fruit.peach',
      'img-peach',
      {
        term: 'peach',
        example: 'The soft pink peach feels fuzzy in my hand.',
        explanation: 'A round, juicy fruit with soft velvety skin.',
        pronunciationGuide: 'PEECH',
      },
      {
        term: 'quả đào',
        example: 'Quả đào hồng mềm mịn khi bé cầm trên tay.',
        explanation: 'Quả tròn màu hồng cam, vỏ mịn và thơm ngọt.',
      }
    ),
    makeConcept(
      'fruit.pear',
      'img-pear',
      {
        term: 'pear',
        example: 'I take a crunchy bite of a green pear.',
        explanation: 'A sweet bell-shaped fruit that is crisp and juicy.',
        pronunciationGuide: 'PAIR',
      },
      {
        term: 'quả lê',
        example: 'Con cắn một miếng quả lê xanh giòn mát.',
        explanation: 'Quả hình chuông, vị thanh ngọt và rất nhiều nước.',
      }
    ),
    makeConcept(
      'fruit.cherry',
      'img-cherry',
      {
        term: 'cherry',
        example: 'Two shiny red cherries hang together on stems.',
        explanation: 'A tiny round red fruit with a sweet-tart flavor.',
        pronunciationGuide: 'CHER-ee',
      },
      {
        term: 'quả anh đào',
        example: 'Hai quả anh đào đỏ bóng treo cạnh nhau trên cành.',
        explanation: 'Quả nhỏ tròn màu đỏ thẫm, thường mọc thành đôi.',
      }
    ),
    makeConcept(
      'fruit.kiwi',
      'img-kiwi',
      {
        term: 'kiwi',
        example: 'Inside the brown kiwi is bright green fruit.',
        explanation: 'A small fuzzy brown fruit with bright green slices inside.',
        pronunciationGuide: 'KEE-wee',
      },
      {
        term: 'quả kiwi',
        example: 'Bên trong lớp vỏ nâu của quả kiwi là phần ruột xanh tươi.',
        explanation: 'Quả nhỏ vỏ nâu mịn, bên trong màu xanh lá có hạt đen.',
      }
    ),
  ],

  'lp-farm-a1': [
    makeConcept(
      'farm.rabbit',
      'img-rabbit',
      {
        term: 'rabbit',
        example: 'The fluffy white rabbit hops on the green grass.',
        explanation: 'A gentle animal with long soft ears and a cotton tail.',
        pronunciationGuide: 'RAB-it',
      },
      {
        term: 'con thỏ',
        example: 'Bạn thỏ trắng bông nhảy lon ton trên bãi cỏ xanh.',
        explanation: 'Bạn thú hiền lành có đôi tai dài và chiếc đuôi bông.',
      }
    ),
    makeConcept(
      'farm.elephant',
      'img-elephant',
      {
        term: 'elephant',
        example: 'The friendly baby elephant waves its long trunk.',
        explanation: 'A big, gentle gray animal with huge ears and a long trunk.',
        pronunciationGuide: 'EL-uh-fuhnt',
      },
      {
        term: 'con voi',
        example: 'Bạn voi con thân thiện vẫy chiếc vòi dài chào bé.',
        explanation: 'Loài vật to lớn, hiền lành có đôi tai rộng và chiếc vòi dài.',
      }
    ),
    makeConcept(
      'farm.lion',
      'img-lion',
      {
        term: 'lion',
        example: 'The little lion cub has a fluffy golden mane.',
        explanation: 'A brave big cat with a warm golden mane around its face.',
        pronunciationGuide: 'LY-uhn',
      },
      {
        term: 'con sư tử',
        example: 'Chú sư tử con có bờm lông vàng mềm thật oai phong.',
        explanation: 'Loài thú dũng mãnh với chiếc bờm vàng xù quanh đầu.',
      }
    ),
    makeConcept(
      'farm.pig',
      'img-pig',
      {
        term: 'pig',
        example: 'The happy pink pig says oink in the yard.',
        explanation: 'A friendly pink farm animal with a round little snout.',
        pronunciationGuide: 'PIG',
      },
      {
        term: 'con heo / con lợn',
        example: 'Chú heo hồng vui vẻ kêu ủn ỉn trong sân nông trại.',
        explanation: 'Bạn thú nông trại màu hồng đáng yêu với chiếc mũi tròn.',
      }
    ),
    makeConcept(
      'farm.sheep',
      'img-sheep',
      {
        term: 'sheep',
        example: 'The fluffy white sheep says baa on the hill.',
        explanation: 'A calm farm animal covered in warm, soft white wool.',
        pronunciationGuide: 'SHEEP',
      },
      {
        term: 'con cừu',
        example: 'Bạn cừu trắng muốt kêu be be trên ngọn đồi xanh.',
        explanation: 'Loài vật hiền lành có bộ lông xù trắng mềm ấm áp.',
      }
    ),
    makeConcept(
      'farm.chicken',
      'img-chicken',
      {
        term: 'chicken',
        example: 'The busy chicken pecks seeds in the morning sun.',
        explanation: 'A cheerful farm bird that lays fresh eggs.',
        pronunciationGuide: 'CHIK-uhn',
      },
      {
        term: 'con gà',
        example: 'Bạn gà chăm chỉ mổ thóc dưới nắng sớm mai.',
        explanation: 'Loài chim quen thuộc ở nông trại hay gáy sáng và đẻ trứng.',
      }
    ),
    makeConcept(
      'farm.horse',
      'img-horse',
      {
        term: 'horse',
        example: 'The strong brown horse gallops across the meadow.',
        explanation: 'A fast, graceful farm animal that loves running.',
        pronunciationGuide: 'HAWRS',
      },
      {
        term: 'con ngựa',
        example: 'Chú ngựa nâu khỏe khoắn phi nước đại trên đồng cỏ.',
        explanation: 'Loài vật chạy rất nhanh, thân thiện và có bờm dài.',
      }
    ),
    makeConcept(
      'farm.monkey',
      'img-monkey',
      {
        term: 'monkey',
        example: 'The playful monkey swings happily on a tree branch.',
        explanation: 'A clever, lively animal with a long tail that loves bananas.',
        pronunciationGuide: 'MUNG-kee',
      },
      {
        term: 'con khỉ',
        example: 'Chú khỉ tinh nghịch đu cành cây thật vui vẻ.',
        explanation: 'Bạn thú lanh lợi thích leo trèo và ăn chuối chín.',
      }
    ),
  ],

  'lp-colors-3-5': [
    makeConcept(
      'color.orange',
      'img-color-orange',
      {
        term: 'orange',
        example: 'The sunset sky turns bright orange.',
        explanation: 'A warm, cheerful color like ripe oranges and pumpkins.',
        pronunciationGuide: 'OR-inj',
      },
      {
        term: 'màu cam',
        example: 'Bầu trời hoàng hôn chuyển sang màu cam rực rỡ.',
        explanation: 'Màu ấm áp như quả cam chín và bí ngô.',
      }
    ),
    makeConcept(
      'color.purple',
      'img-color-purple',
      {
        term: 'purple',
        example: 'I drew a cute purple flower.',
        explanation: 'A rich royal color like sweet grapes and lavender.',
        pronunciationGuide: 'PUR-puhl',
      },
      {
        term: 'màu tím',
        example: 'Bé vẽ một bông hoa màu tím xinh xắn.',
        explanation: 'Màu dịu mắt như chùm nho chín và hoa oải hương.',
      }
    ),
    makeConcept(
      'color.pink',
      'img-color-pink',
      {
        term: 'pink',
        example: 'Look at the soft pink cherry blossom.',
        explanation: 'A gentle, bright color like lotus petals and cotton candy.',
        pronunciationGuide: 'PINGK',
      },
      {
        term: 'màu hồng',
        example: 'Nhìn cánh hoa anh đào màu hồng dịu dàng kìa.',
        explanation: 'Màu ngọt ngào như hoa sen và kẹo bông gòn.',
      }
    ),
    makeConcept(
      'color.brown',
      'img-color-brown',
      {
        term: 'brown',
        example: 'The cozy teddy bear is soft brown.',
        explanation: 'An earthy, warm color like tree trunks and chocolate.',
        pronunciationGuide: 'BROWN',
      },
      {
        term: 'màu nâu',
        example: 'Chú gấu bông ấm áp có bộ lông màu nâu.',
        explanation: 'Màu trầm ấm của thân cây gỗ và sô-cô-la.',
      }
    ),
    makeConcept(
      'color.white',
      'img-color-white',
      {
        term: 'white',
        example: 'Fluffy white clouds float across the sky.',
        explanation: 'A clean, bright color like fresh snow and milk.',
        pronunciationGuide: 'WYT',
      },
      {
        term: 'màu trắng',
        example: 'Những đám mây trắng bông trôi nhẹ trên bầu trời.',
        explanation: 'Màu tinh khôi như bông tuyết và ly sữa tươi.',
      }
    ),
    makeConcept(
      'color.black',
      'img-color-black',
      {
        term: 'black',
        example: 'Twinkling stars shine in the black night sky.',
        explanation: 'A deep dark color like midnight sky and panda ears.',
        pronunciationGuide: 'BLAK',
      },
      {
        term: 'màu đen',
        example: 'Những ngôi sao lấp lánh trên bầu trời đêm màu đen.',
        explanation: 'Màu tối sẫm như bầu trời đêm và đôi tai gấu trúc.',
      }
    ),
  ],

  'lp-numbers-3-5': [
    makeConcept(
      'number.six',
      'img-number-six',
      {
        term: 'six',
        example: 'Let us count six purple stars together.',
        explanation: 'The number 6 — one more than five.',
        pronunciationGuide: 'SIKS',
      },
      {
        term: 'số sáu (6)',
        example: 'Chúng mình cùng đếm sáu ngôi sao tím nhé.',
        explanation: 'Số 6 — nhiều hơn năm một đơn vị.',
      }
    ),
    makeConcept(
      'number.seven',
      'img-number-seven',
      {
        term: 'seven',
        example: 'A bright rainbow has seven colors.',
        explanation: 'The number 7 — like the seven days in a week.',
        pronunciationGuide: 'SEV-uhn',
      },
      {
        term: 'số bảy (7)',
        example: 'Cầu vồng rực rỡ có bảy sắc màu.',
        explanation: 'Số 7 — giống như bảy ngày trong một tuần.',
      }
    ),
    makeConcept(
      'number.eight',
      'img-number-eight',
      {
        term: 'eight',
        example: 'An octopus swims with eight wiggly arms.',
        explanation: 'The number 8 — four plus four makes eight.',
        pronunciationGuide: 'AYT',
      },
      {
        term: 'số tám (8)',
        example: 'Bạn bạch tuộc bơi cùng tám chiếc xúc tu.',
        explanation: 'Số 8 — bốn cộng bốn bằng tám.',
      }
    ),
    makeConcept(
      'number.nine',
      'img-number-nine',
      {
        term: 'nine',
        example: 'I see nine shining stars above the roof.',
        explanation: 'The number 9 — right before ten.',
        pronunciationGuide: 'NYN',
      },
      {
        term: 'số chín (9)',
        example: 'Bé thấy chín ngôi sao sáng trên mái nhà.',
        explanation: 'Số 9 — đứng ngay trước số mười.',
      }
    ),
    makeConcept(
      'number.ten',
      'img-number-ten',
      {
        term: 'ten',
        example: 'Hold up both hands to count ten little fingers!',
        explanation: 'The number 10 — all the fingers on both hands.',
        pronunciationGuide: 'TEN',
      },
      {
        term: 'số mười (10)',
        example: 'Giơ cả hai bàn tay lên để đếm đủ mười ngón tay xinh nhé!',
        explanation: 'Số 10 — bằng tổng số ngón trên cả hai bàn tay.',
      }
    ),
  ],

  'lp-family-3-5': [
    makeConcept(
      'family.grandpa',
      'img-family-grandpa',
      {
        term: 'grandpa',
        example: 'Grandpa tells wonderful stories in the evening.',
        explanation: 'Your mother’s or father’s loving father.',
        pronunciationGuide: 'GRAND-pah',
      },
      {
        term: 'ông (nội/ngoại)',
        example: 'Ông kể cho bé nghe những câu chuyện thật hay vào buổi tối.',
        explanation: 'Người ông hiền hậu luôn yêu thương cháu.',
      }
    ),
    makeConcept(
      'family.sister',
      'img-family-sister',
      {
        term: 'sister',
        example: 'My sister helps me build a tall block tower.',
        explanation: 'A girl who shares the same parents as you.',
        pronunciationGuide: 'SIS-ter',
      },
      {
        term: 'chị gái / em gái',
        example: 'Chị gái giúp bé xếp một tòa tháp thật cao.',
        explanation: 'Chị gái hoặc em gái thân thiết trong gia đình.',
      }
    ),
    makeConcept(
      'family.brother',
      'img-family-brother',
      {
        term: 'brother',
        example: 'My brother plays ball with me in the park.',
        explanation: 'A boy who shares the same parents as you.',
        pronunciationGuide: 'BRUTH-er',
      },
      {
        term: 'anh trai / em trai',
        example: 'Anh trai chơi đá bóng cùng bé ngoài công viên.',
        explanation: 'Anh trai hoặc em trai thân thiết trong nhà.',
      }
    ),
    makeConcept(
      'family.aunt',
      'img-family-aunt',
      {
        term: 'aunt',
        example: 'My kind aunt brings fresh fruit when she visits.',
        explanation: 'The sister of your mom or dad.',
        pronunciationGuide: 'ANT',
      },
      {
        term: 'cô / dì',
        example: 'Cô luôn mang trái cây tươi ngon mỗi khi sang thăm nhà.',
        explanation: 'Chị hoặc em gái của bố hoặc mẹ.',
      }
    ),
  ],

  'lp-body-3-5': [
    makeConcept(
      'body.ears',
      'img-body-ears',
      {
        term: 'ears',
        example: 'I listen to birds singing with my two ears.',
        explanation: 'The parts on the sides of your head that help you hear.',
        pronunciationGuide: 'EERZ',
      },
      {
        term: 'đôi tai',
        example: 'Bé lắng nghe tiếng chim hót bằng đôi tai nhỏ.',
        explanation: 'Bộ phận hai bên đầu giúp bé nghe âm thanh và giọng nói.',
      }
    ),
    makeConcept(
      'body.mouth',
      'img-body-mouth',
      {
        term: 'mouth',
        example: 'I smile wide and sing with my mouth.',
        explanation: 'The part of your face used for smiling, speaking, and eating.',
        pronunciationGuide: 'MOWTH',
      },
      {
        term: 'cái miệng',
        example: 'Bé cười thật tươi và hát vang bằng chiếc miệng xinh.',
        explanation: 'Bộ phận trên khuôn mặt dùng để nói, hát, cười và ăn.',
      }
    ),
    makeConcept(
      'body.hair',
      'img-body-hair',
      {
        term: 'hair',
        example: 'I brush my soft hair every morning.',
        explanation: 'The soft strands that grow on top of your head.',
        pronunciationGuide: 'HAIR',
      },
      {
        term: 'mái tóc',
        example: 'Mỗi sáng bé chải mái tóc thật gọn gàng.',
        explanation: 'Mái tóc mềm mại mọc trên đầu.',
      }
    ),
    makeConcept(
      'body.knees',
      'img-body-knees',
      {
        term: 'knees',
        example: 'Bend your knees and jump like a little frog!',
        explanation: 'The middle joints of your legs that bend when you run or jump.',
        pronunciationGuide: 'NEEZ',
      },
      {
        term: 'đầu gối',
        example: 'Bé khuỵu đầu gối và nhảy lên như chú ếch nhỏ nhé!',
        explanation: 'Khớp ở giữa chân giúp bé chạy, nhảy và ngồi xuống dễ dàng.',
      }
    ),
  ],

  'lp-weather-3-5': [
    makeConcept(
      'weather.moon',
      'img-weather-moon',
      {
        term: 'moon',
        example: 'The glowing moon smiles down at bedtime.',
        explanation: 'The bright round or crescent light we see in the night sky.',
        pronunciationGuide: 'MOON',
      },
      {
        term: 'mặt trăng',
        example: 'Vầng trăng sáng dịu dàng mỉm cười trước giờ đi ngủ.',
        explanation: 'Mặt trăng tỏa sáng trên bầu trời đêm.',
      }
    ),
    makeConcept(
      'weather.rainbow',
      'img-weather-rainbow',
      {
        term: 'rainbow',
        example: 'A colorful rainbow appears after the warm rain.',
        explanation: 'A bright curved arch of colors across the sky.',
        pronunciationGuide: 'RAYN-boh',
      },
      {
        term: 'cầu vồng',
        example: 'Cầu vồng bảy sắc hiện ra sau cơn mưa nắng.',
        explanation: 'Vòng cung nhiều màu rực rỡ bắc ngang bầu trời.',
      }
    ),
    makeConcept(
      'weather.wind',
      'img-weather-wind',
      {
        term: 'wind',
        example: 'The cool wind makes the green leaves dance.',
        explanation: 'Moving air you can feel blowing softly outdoors.',
        pronunciationGuide: 'WIND',
      },
      {
        term: 'cơn gió',
        example: 'Cơn gió mát làm những chiếc lá xanh rung rinh nhảy múa.',
        explanation: 'Luồng không khí mát lành thổi nhẹ ngoài trời.',
      }
    ),
    makeConcept(
      'weather.snow',
      'img-weather-snow',
      {
        term: 'snow',
        example: 'Soft white snow falls gently in winter.',
        explanation: 'Cold, fluffy white flakes that fall from winter clouds.',
        pronunciationGuide: 'SNOH',
      },
      {
        term: 'tuyết rơi',
        example: 'Những bông tuyết trắng mềm rơi nhè nhẹ vào mùa đông.',
        explanation: 'Tinh thể nước đá trắng xốp rơi khi trời rất lạnh.',
      }
    ),
  ],

  'lp-vehicles-3-5': [
    makeConcept(
      'vehicle.airplane',
      'img-vehicle-airplane',
      {
        term: 'airplane',
        example: 'The big airplane flies high above the fluffy clouds.',
        explanation: 'A flying vehicle with wings that carries travelers far away.',
        pronunciationGuide: 'AIR-playn',
      },
      {
        term: 'máy bay',
        example: 'Chiếc máy bay lớn bay cao trên những đám mây bông.',
        explanation: 'Phương tiện có đôi cánh bay trên bầu trời.',
      }
    ),
    makeConcept(
      'vehicle.bicycle',
      'img-vehicle-bicycle',
      {
        term: 'bicycle',
        example: 'I ride my green bicycle along the park path.',
        explanation: 'A two-wheeled ride powered by pedaling with your feet.',
        pronunciationGuide: 'BY-sik-uhl',
      },
      {
        term: 'xe đạp',
        example: 'Bé đạp chiếc xe đạp xanh dọc theo con đường công viên.',
        explanation: 'Phương tiện hai bánh di chuyển bằng cách đạp bàn đạp.',
      }
    ),
    makeConcept(
      'vehicle.truck',
      'img-vehicle-truck',
      {
        term: 'truck',
        example: 'The strong orange truck delivers fresh fruit to town.',
        explanation: 'A large sturdy vehicle that carries heavy cargo.',
        pronunciationGuide: 'TRUHK',
      },
      {
        term: 'xe tải',
        example: 'Chiếc xe tải màu cam khỏe khoắn chở trái cây tươi vào phố.',
        explanation: 'Loại xe lớn có thùng phía sau để chở hàng hóa.',
      }
    ),
    makeConcept(
      'vehicle.helicopter',
      'img-vehicle-helicopter',
      {
        term: 'helicopter',
        example: 'The helicopter spins its top blades and lifts straight up.',
        explanation: 'An aircraft with spinning blades on top that can hover in place.',
        pronunciationGuide: 'HEL-ih-kop-ter',
      },
      {
        term: 'máy bay trực thăng',
        example: 'Chiếc trực thăng quay cánh quạt trên nóc và bay thẳng lên trời.',
        explanation: 'Loại máy bay có cánh quạt lớn phía trên, có thể bay lơ lửng.',
      }
    ),
  ],

  // ---- PRIMARY LOWER 6-8 ----
  'lp-primary-6-8': [
    makeConcept(
      'school.pencil',
      'img-school-pencil',
      {
        term: 'pencil',
        example: 'I sharpen my yellow pencil before drawing a map.',
        explanation: 'A wooden writing tool whose marks can be erased cleanly.',
        pronunciationGuide: 'PEN-suhl',
      },
      {
        term: 'bút chì',
        example: 'Em gọt chiếc bút chì vàng trước khi vẽ bản đồ.',
        explanation: 'Dụng cụ viết và vẽ bằng lõi than chì, có thể tẩy sửa dễ dàng.',
      }
    ),
    makeConcept(
      'school.eraser',
      'img-school-eraser',
      {
        term: 'eraser',
        example: 'I use a soft eraser to fix a small spelling mistake.',
        explanation: 'A small rubber tool that cleans away pencil marks.',
        pronunciationGuide: 'ih-RAY-ser',
      },
      {
        term: 'cục tẩy / gôm',
        example: 'Em dùng cục tẩy mềm để sửa một lỗi chính tả nhỏ.',
        explanation: 'Vật dụng bằng cao su dùng để xóa nét bút chì trên giấy.',
      }
    ),
    makeConcept(
      'school.teacher',
      'img-school-teacher',
      {
        term: 'teacher',
        example: 'Our kind teacher explains each new English word clearly.',
        explanation: 'An educator who guides students and helps them learn.',
        pronunciationGuide: 'TEE-cher',
      },
      {
        term: 'thầy / cô giáo',
        example: 'Cô giáo tận tình giải thích từng từ tiếng Anh mới thật rõ ràng.',
        explanation: 'Người giảng dạy và đồng hành cùng học sinh mỗi ngày ở trường.',
      }
    ),
    makeConcept(
      'school.playground',
      'img-school-playground',
      {
        term: 'playground',
        example: 'At recess, classmates laugh together on the sunny playground.',
        explanation: 'An outdoor school area with swings and space for active games.',
        pronunciationGuide: 'PLAY-grownd',
      },
      {
        term: 'sân chơi',
        example: 'Giờ ra chơi, các bạn cùng lớp vui đùa ngoài sân chơi đầy nắng.',
        explanation: 'Khu vực ngoài trời có xích đu và khoảng trống cho học sinh vận động.',
      }
    ),
  ],

  'lp-food-meals-6-8': [
    makeConcept(
      'food.pizza',
      'img-food-pizza',
      {
        term: 'pizza',
        example: 'Our family shares a warm vegetable pizza on Friday night.',
        explanation: 'A baked flatbread topped with tomato sauce, melted cheese, and toppings.',
        pronunciationGuide: 'PEET-suh',
      },
      {
        term: 'bánh pizza',
        example: 'Cả nhà em cùng chia sẻ chiếc bánh pizza rau củ nóng hổi vào tối thứ Sáu.',
        explanation: 'Bánh nướng đế giòn phủ sốt cà chua, phô mai và nhiều loại nhân ngon.',
      }
    ),
    makeConcept(
      'food.soup',
      'img-food-soup',
      {
        term: 'soup',
        example: 'A warm bowl of carrot soup feels cozy on chilly days.',
        explanation: 'A nourishing liquid dish cooked with vegetables, herbs, or meat.',
        pronunciationGuide: 'SOOP',
      },
      {
        term: 'món súp / canh',
        example: 'Một bát súp cà rốt ấm nóng thật dễ chịu vào ngày trời se lạnh.',
        explanation: 'Món ăn dạng lỏng giàu dinh dưỡng nấu từ rau củ hoặc thịt.',
      }
    ),
    makeConcept(
      'food.salad',
      'img-food-salad',
      {
        term: 'salad',
        example: 'Fresh green salad gives us plenty of vitamins.',
        explanation: 'A crisp dish of fresh leafy greens and colorful vegetables.',
        pronunciationGuide: 'SAL-uhd',
      },
      {
        term: 'món rau trộn / salad',
        example: 'Đĩa salad rau xanh tươi mang lại rất nhiều vitamin.',
        explanation: 'Món trộn từ các loại rau củ tươi giòn tốt cho sức khỏe.',
      }
    ),
    makeConcept(
      'food.milk',
      'img-food-milk',
      {
        term: 'milk',
        example: 'Drinking a glass of milk helps keep bones strong.',
        explanation: 'A nutritious white drink rich in calcium.',
        pronunciationGuide: 'MILK',
      },
      {
        term: 'sữa tươi',
        example: 'Uống một ly sữa tươi mỗi ngày giúp xương chắc khỏe.',
        explanation: 'Thức uống giàu canxi và dinh dưỡng cho trẻ đang lớn.',
      }
    ),
  ],

  'lp-hobbies-sports-6-8': [
    makeConcept(
      'hobby.basketball',
      'img-hobby-basketball',
      {
        term: 'basketball',
        example: 'We practice passing the basketball in the school gym.',
        explanation: 'A lively team sport where players bounce and shoot a ball through a hoop.',
        pronunciationGuide: 'BAS-kit-bawl',
      },
      {
        term: 'bóng rổ',
        example: 'Chúng em tập chuyền bóng rổ trong nhà thể chất của trường.',
        explanation: 'Môn thể thao đồng đội dẫn bóng và ném vào rổ trên cao.',
      }
    ),
    makeConcept(
      'hobby.chess',
      'img-hobby-chess',
      {
        term: 'chess',
        example: 'Playing chess with Grandpa trains patience and smart thinking.',
        explanation: 'A classic strategy board game played with sixteen pieces on each side.',
        pronunciationGuide: 'CHES',
      },
      {
        term: 'cờ vua',
        example: 'Đánh cờ vua cùng ông giúp em rèn sự kiên nhẫn và tư duy logic.',
        explanation: 'Trò chơi trí tuệ chiến thuật trên bàn cờ 64 ô.',
      }
    ),
    makeConcept(
      'hobby.dancing',
      'img-hobby-dancing',
      {
        term: 'dancing',
        example: 'Joyful dancing to upbeat music keeps our bodies active.',
        explanation: 'Moving rhythmically to music for fun, art, and exercise.',
        pronunciationGuide: 'DAN-sing',
      },
      {
        term: 'khiêu vũ / nhảy múa',
        example: 'Nhảy múa theo giai điệu vui tươi giúp cơ thể luôn năng động.',
        explanation: 'Chuyển động cơ thể nhịp nhàng theo âm nhạc.',
      }
    ),
    makeConcept(
      'hobby.reading',
      'img-hobby-reading',
      {
        term: 'reading',
        example: 'Reading adventure stories before bed sparks new imagination.',
        explanation: 'Exploring books and stories to learn new ideas and words.',
        pronunciationGuide: 'REE-ding',
      },
      {
        term: 'đọc sách',
        example: 'Đọc truyện phiêu lưu trước khi ngủ nuôi dưỡng trí tưởng tượng phong phú.',
        explanation: 'Thói quen khám phá tri thức và câu chuyện qua trang sách.',
      }
    ),
  ],

  // ---- PRIMARY UPPER 9-11 ----
  'lp-science-9-11': [
    makeConcept(
      'science.precipitation',
      'img-science-precipitation',
      {
        term: 'precipitation',
        example: 'Rain and snow are common forms of precipitation in the water cycle.',
        explanation: 'Water falling back from clouds to Earth as rain, snow, or hail.',
        pronunciationGuide: 'prih-sip-ih-TAY-shuhn',
      },
      {
        term: 'lượng mưa / giáng thủy',
        example: 'Mưa và tuyết là những dạng giáng thủy phổ biến trong vòng tuần hoàn nước.',
        explanation: 'Hiện tượng nước từ mây rơi xuống mặt đất dưới dạng mưa hoặc tuyết.',
      }
    ),
    makeConcept(
      'science.erosion',
      'img-science-erosion',
      {
        term: 'erosion',
        example: 'Flowing rivers slowly shape canyon walls through erosion.',
        explanation: 'The gradual wearing away of soil and rock by wind or water.',
        pronunciationGuide: 'ih-ROH-zhuhn',
      },
      {
        term: 'sự xói mòn',
        example: 'Dòng sông chảy lâu năm dần tạo nên hẻm núi nhờ sự xói mòn.',
        explanation: 'Quá trình đất đá bị bào mòn và cuốn trôi bởi nước hoặc gió.',
      }
    ),
    makeConcept(
      'science.pollination',
      'img-science-pollination',
      {
        term: 'pollination',
        example: 'Honeybees play a vital role in flower pollination.',
        explanation: 'The transfer of pollen that allows plants to grow fruits and seeds.',
        pronunciationGuide: 'pol-uh-NAY-shuhn',
      },
      {
        term: 'sự thụ phấn',
        example: 'Ong mật đóng vai trò thiết yếu trong quá trình thụ phấn cho hoa.',
        explanation: 'Quá trình truyền hạt phấn giúp thực vật kết trái và tạo hạt.',
      }
    ),
  ],

  'lp-space-planets-9-11': [
    makeConcept(
      'space.comet',
      'img-space-comet',
      {
        term: 'comet',
        example: 'A bright comet leaves a glowing icy tail as it nears the sun.',
        explanation: 'A celestial body of ice and dust that glows when passing close to the sun.',
        pronunciationGuide: 'KOM-it',
      },
      {
        term: 'sao chổi',
        example: 'Ngôi sao chổi sáng rực kéo theo chiếc đuôi băng khi tiến gần mặt trời.',
        explanation: 'Thiên thể cấu tạo từ băng và bụi, phát sáng thành dải đuôi trong vũ trụ.',
      }
    ),
    makeConcept(
      'space.galaxy',
      'img-space-galaxy',
      {
        term: 'galaxy',
        example: 'Our solar system belongs to the Milky Way galaxy.',
        explanation: 'A vast system of billions of stars, dust, and planets held together by gravity.',
        pronunciationGuide: 'GAL-uhk-see',
      },
      {
        term: 'thiên hà',
        example: 'Hệ Mặt Trời của chúng ta nằm trong thiên hà Ngân Hà.',
        explanation: 'Hệ thống khổng lồ gồm hàng tỷ ngôi sao và hành tinh gắn kết bởi lực hấp dẫn.',
      }
    ),
    makeConcept(
      'space.satellite',
      'img-space-satellite',
      {
        term: 'satellite',
        example: 'Weather satellites orbit Earth to forecast storms early.',
        explanation: 'A natural moon or spacecraft that travels around a planet.',
        pronunciationGuide: 'SAT-uh-lyt',
      },
      {
        term: 'vệ tinh',
        example: 'Vệ tinh thời tiết quay quanh Trái Đất để dự báo bão từ sớm.',
        explanation: 'Vật thể tự nhiên hoặc nhân tạo chuyển động theo quỹ đạo quanh hành tinh.',
      }
    ),
  ],

  'lp-travel-city-9-11': [
    makeConcept(
      'travel.itinerary',
      'img-travel-itinerary',
      {
        term: 'itinerary',
        example: 'Our travel itinerary includes a morning museum tour and a river cruise.',
        explanation: 'A planned schedule of destinations and activities for a trip.',
        pronunciationGuide: 'eye-TIN-uh-rer-ee',
      },
      {
        term: 'lịch trình chuyến đi',
        example: 'Lịch trình du lịch của chúng em gồm thăm bảo tàng buổi sáng và đi thuyền trên sông.',
        explanation: 'Kế hoạch chi tiết các điểm đến và thời gian cho chuyến du lịch.',
      }
    ),
    makeConcept(
      'travel.landmark',
      'img-travel-landmark',
      {
        term: 'landmark',
        example: 'The historic clock tower is the city’s most famous landmark.',
        explanation: 'A recognizable historic or natural place that represents a city.',
        pronunciationGuide: 'LAND-mark',
      },
      {
        term: 'địa danh nổi tiếng',
        example: 'Tháp đồng hồ cổ là địa danh nổi tiếng nhất của thành phố.',
        explanation: 'Công trình hoặc thắng cảnh mang tính biểu tượng dễ nhận biết.',
      }
    ),
    makeConcept(
      'travel.souvenir',
      'img-travel-souvenir',
      {
        term: 'souvenir',
        example: 'I chose a handcrafted lantern as a souvenir for my grandparents.',
        explanation: 'A small keepsake bought to remember a special journey.',
        pronunciationGuide: 'soo-vuh-NEER',
      },
      {
        term: 'quà lưu niệm',
        example: 'Em chọn một chiếc đèn lồng thủ công làm quà lưu niệm tặng ông bà.',
        explanation: 'Món quà nhỏ mang về để ghi nhớ kỷ niệm của chuyến đi.',
      }
    ),
  ],

  // ---- MIDDLE SCHOOL 12-14 ----
  'lp-communication-12-14': [
    makeConcept(
      'comm.negotiate',
      'img-comm-negotiate',
      {
        term: 'negotiate',
        example: 'Team leaders negotiate fair deadlines so everyone can contribute well.',
        explanation: 'To discuss openly in order to reach a mutually acceptable agreement.',
        pronunciationGuide: 'nih-GOH-shee-ayt',
      },
      {
        term: 'thương lượng / đàm phán',
        example: 'Các trưởng nhóm thương lượng mốc thời gian hợp lý để mọi người đều đóng góp tốt.',
        explanation: 'Trao đổi xây dựng để đạt được thỏa thuận hài hòa giữa các bên.',
      }
    ),
    makeConcept(
      'comm.compromise',
      'img-comm-compromise',
      {
        term: 'compromise',
        example: 'Both clubs found a smart compromise to share the auditorium.',
        explanation: 'A balanced agreement where each side adjusts slightly for the common good.',
        pronunciationGuide: 'KOM-pruh-myz',
      },
      {
        term: 'thỏa hiệp hài hòa',
        example: 'Cả hai câu lạc bộ đã tìm được phương án thỏa hiệp hợp lý để dùng chung hội trường.',
        explanation: 'Giải pháp trung hòa khi mỗi bên nhượng bộ một phần vì lợi ích chung.',
      }
    ),
    makeConcept(
      'comm.diplomacy',
      'img-comm-diplomacy',
      {
        term: 'diplomacy',
        example: 'Resolving disagreements calmly requires tact and diplomacy.',
        explanation: 'The skill of handling discussions respectfully without causing conflict.',
        pronunciationGuide: 'dih-PLOH-muh-see',
      },
      {
        term: 'sự khéo léo / ngoại giao',
        example: 'Giải quyết bất đồng một cách điềm tĩnh cần sự tinh tế và khéo léo.',
        explanation: 'Nghệ thuật ứng xử tôn trọng, xây dựng cầu nối giữa các quan điểm khác nhau.',
      }
    ),
  ],

  'lp-digital-tech-12-14': [
    makeConcept(
      'tech.encryption',
      'img-tech-encryption',
      {
        term: 'encryption',
        example: 'Strong encryption keeps private messages safe while traveling online.',
        explanation: 'Converting information into a secure code that only authorized recipients can read.',
        pronunciationGuide: 'en-KRIP-shuhn',
      },
      {
        term: 'mã hóa dữ liệu',
        example: 'Mã hóa mạnh giúp tin nhắn riêng tư luôn an toàn khi truyền trên mạng.',
        explanation: 'Chuyển đổi thông tin sang dạng mật mã để ngăn truy cập trái phép.',
      }
    ),
    makeConcept(
      'tech.dataset',
      'img-tech-dataset',
      {
        term: 'dataset',
        example: 'Scientists cleaned the weather dataset before training their model.',
        explanation: 'An organized collection of related records used for analysis or AI training.',
        pronunciationGuide: 'DAY-tuh-set',
      },
      {
        term: 'tập dữ liệu',
        example: 'Các nhà khoa học làm sạch tập dữ liệu thời tiết trước khi huấn luyện mô hình.',
        explanation: 'Tập hợp dữ liệu có cấu trúc phục vụ phân tích hoặc học máy.',
      }
    ),
    makeConcept(
      'tech.bandwidth',
      'img-tech-bandwidth',
      {
        term: 'bandwidth',
        example: 'Higher network bandwidth makes live video lessons smooth and clear.',
        explanation: 'The maximum rate at which data can travel across an internet connection.',
        pronunciationGuide: 'BAND-width',
      },
      {
        term: 'băng thông mạng',
        example: 'Băng thông cao giúp lớp học video trực tuyến mượt mà và rõ nét.',
        explanation: 'Lưu lượng dữ liệu tối đa có thể truyền qua kết nối mạng trong một giây.',
      }
    ),
  ],

  'lp-health-mindset-12-14': [
    makeConcept(
      'mind.discipline',
      'img-mind-discipline',
      {
        term: 'discipline',
        example: 'Quiet daily discipline matters more than last-minute cramming.',
        explanation: 'The habit of sticking to meaningful routines even when motivation dips.',
        pronunciationGuide: 'DIS-uh-plin',
      },
      {
        term: 'tính kỷ luật',
        example: 'Tính kỷ luật đều đặn mỗi ngày quan trọng hơn việc học dồn vào phút chót.',
        explanation: 'Khả năng duy trì thói quen tốt một cách bền bỉ và tự giác.',
      }
    ),
    makeConcept(
      'mind.gratitude',
      'img-mind-gratitude',
      {
        term: 'gratitude',
        example: 'Writing three lines of gratitude each night boosts positive mood.',
        explanation: 'A genuine sense of thankfulness for people and everyday moments.',
        pronunciationGuide: 'GRAT-ih-tood',
      },
      {
        term: 'lòng biết ơn',
        example: 'Viết ba điều biết ơn mỗi tối giúp tinh thần luôn tích cực và nhẹ nhàng.',
        explanation: 'Cảm giác trân trọng những điều tốt đẹp và sự giúp đỡ quanh mình.',
      }
    ),
    makeConcept(
      'mind.focus',
      'img-mind-focus',
      {
        term: 'focus',
        example: 'Turning off extra notifications helps protect deep study focus.',
        explanation: 'Concentrating full attention on one important task at a time.',
        pronunciationGuide: 'FOH-kuhs',
      },
      {
        term: 'sự tập trung',
        example: 'Tắt thông báo không cần thiết giúp bảo vệ sự tập trung sâu khi học.',
        explanation: 'Khả năng dồn toàn bộ sự chú ý vào một mục tiêu duy nhất.',
      }
    ),
  ],

  // ---- HIGH SCHOOL 15-18 ----
  'lp-academic-15-18': [
    makeConcept(
      'acad.corroborate',
      'img-acad-corroborate',
      {
        term: 'corroborate',
        example: 'Independent lab trials corroborate the study’s initial findings.',
        explanation: 'To confirm or give independent support to a claim or theory.',
        pronunciationGuide: 'kuh-ROB-uh-rayt',
      },
      {
        term: 'xác thực / củng cố bằng chứng',
        example: 'Các thử nghiệm độc lập đã xác thực kết quả ban đầu của nghiên cứu.',
        explanation: 'Cung cấp thêm bằng chứng độc lập để khẳng định tính đúng đắn của nhận định.',
      }
    ),
    makeConcept(
      'acad.paradigm',
      'img-acad-paradigm',
      {
        term: 'paradigm',
        example: 'Renewable microgrids introduced a new paradigm in urban energy planning.',
        explanation: 'A foundational model, framework, or pattern of thinking in a field.',
        pronunciationGuide: 'PAIR-uh-dym',
      },
      {
        term: 'hệ hình / mô thức tư duy',
        example: 'Lưới điện tái tạo quy mô nhỏ đã mở ra một mô thức mới trong quy hoạch năng lượng đô thị.',
        explanation: 'Khung lý thuyết hoặc mô hình chuẩn mực định hướng cách tiếp cận một lĩnh vực.',
      }
    ),
    makeConcept(
      'acad.methodology',
      'img-acad-methodology',
      {
        term: 'methodology',
        example: 'Clear research methodology allows other scholars to replicate results.',
        explanation: 'A systematic set of principles and procedures used to conduct research.',
        pronunciationGuide: 'meth-uh-DOL-uh-jee',
      },
      {
        term: 'phương pháp luận',
        example: 'Phương pháp luận nghiên cứu rõ ràng giúp các học giả khác kiểm chứng lại kết quả.',
        explanation: 'Hệ thống quy trình và phương pháp chặt chẽ dùng để thực hiện nghiên cứu.',
      }
    ),
  ],

  'lp-climate-economy-15-18': [
    makeConcept(
      'clim.decarbonize',
      'img-clim-decarbonize',
      {
        term: 'decarbonize',
        example: 'Electric public transit helps major cities decarbonize faster.',
        explanation: 'To reduce or eliminate carbon dioxide emissions from an industry or economy.',
        pronunciationGuide: 'dee-KAR-buh-nyz',
      },
      {
        term: 'giảm phát thải carbon',
        example: 'Giao thông công cộng chạy điện giúp các đô thị lớn giảm phát thải carbon nhanh hơn.',
        explanation: 'Quá trình cắt giảm mạnh khí thải CO2 trong sản xuất và tiêu dùng năng lượng.',
      }
    ),
    makeConcept(
      'clim.circular',
      'img-clim-circular',
      {
        term: 'circular economy',
        example: 'A circular economy designs products to be repaired, reused, and recycled.',
        explanation: 'An economic model that minimizes waste by keeping materials in continuous use.',
        pronunciationGuide: 'SUR-kyoo-ler ih-KON-uh-mee',
      },
      {
        term: 'kinh tế tuần hoàn',
        example: 'Kinh tế tuần hoàn thiết kế sản phẩm để có thể sửa chữa, tái sử dụng và tái chế.',
        explanation: 'Mô hình kinh tế tối ưu vòng đời tài nguyên và hạn chế tối đa rác thải.',
      }
    ),
    makeConcept(
      'clim.subsidy',
      'img-clim-subsidy',
      {
        term: 'subsidy',
        example: 'Targeted solar subsidies make clean energy affordable for households.',
        explanation: 'Financial support provided by a government to encourage a beneficial sector.',
        pronunciationGuide: 'SUB-sih-dee',
      },
      {
        term: 'trợ cấp / chính sách hỗ trợ',
        example: 'Chính sách hỗ trợ điện mặt trời giúp hộ gia đình tiếp cận năng lượng sạch dễ dàng hơn.',
        explanation: 'Khoản hỗ trợ tài chính từ nhà nước nhằm thúc đẩy lĩnh vực ưu tiên.',
      }
    ),
  ],

  'lp-career-debate-15-18': [
    makeConcept(
      'career.consensus',
      'img-career-consensus',
      {
        term: 'consensus',
        example: 'After thoughtful debate, the panel reached a constructive consensus.',
        explanation: 'General agreement achieved among members of a group.',
        pronunciationGuide: 'kuhn-SEN-suhs',
      },
      {
        term: 'sự đồng thuận',
        example: 'Sau phiên tranh luận sâu sắc, hội đồng đã đạt được sự đồng thuận mang tính xây dựng.',
        explanation: 'Sự nhất trí chung của tập thể sau khi lắng nghe các ý kiến khác nhau.',
      }
    ),
    makeConcept(
      'career.pragmatic',
      'img-career-pragmatic',
      {
        term: 'pragmatic',
        example: 'A pragmatic roadmap balances bold vision with realistic milestones.',
        explanation: 'Focused on practical, achievable solutions rather than pure theory.',
        pronunciationGuide: 'prag-MAT-ik',
      },
      {
        term: 'thực tiễn / sát thực tế',
        example: 'Một lộ trình sát thực tế biết cân bằng giữa tầm nhìn lớn và các cột mốc khả thi.',
        explanation: 'Tiếp cận vấn đề dựa trên hiệu quả thực tế và khả năng triển khai.',
      }
    ),
    makeConcept(
      'career.mentorship',
      'img-career-mentorship',
      {
        term: 'mentorship',
        example: 'Consistent mentorship accelerates growth during an early career.',
        explanation: 'Ongoing guidance and feedback offered by an experienced advisor.',
        pronunciationGuide: 'MEN-tor-ship',
      },
      {
        term: 'sự cố vấn / dìu dắt',
        example: 'Sự cố vấn đều đặn giúp người trẻ tiến bộ vượt bậc trong giai đoạn đầu sự nghiệp.',
        explanation: 'Mối quan hệ đồng hành, chia sẻ kinh nghiệm từ người đi trước.',
      }
    ),
  ],
};

/**
 * Enriches seed learning packages with expanded concept pools without duplicating
 * existing concepts, updating conceptCount and preserving original concepts first.
 */
export function enrichPackagesWithConceptPools(
  packages: CmsLearningPackage[]
): CmsLearningPackage[] {
  return packages.map((pkg) => {
    const extras = EXPANDED_CONCEPT_POOLS[pkg.id];
    if (!extras || extras.length === 0) return pkg;
    const seen = new Set(pkg.concepts.map((c) => c.conceptId));
    const additions = extras.filter((c) => !seen.has(c.conceptId));
    if (additions.length === 0) return pkg;
    const merged = [...pkg.concepts, ...additions];
    return {
      ...pkg,
      concepts: merged,
      conceptCount: merged.length,
    };
  });
}
