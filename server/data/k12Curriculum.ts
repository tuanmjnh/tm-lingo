import type {
  CmsLearningPackage,
  ExperienceMode,
  PublicationSnapshotRecord,
  StoryBook,
} from '@/packages/contracts/types';

const K12_EXPERIENCE_MODES: ExperienceMode[] = [
  'guided',
  'flashcards',
  'listening',
  'game',
  'explore',
  'story',
];

/**
 * Pedagogically structured K-12 curriculum expansion across all 4 school age bands:
 * - Ages 6-8  (Foundation / A1): Food & Meals, After-School Hobbies & Sports
 * - Ages 9-11 (Elementary / A2): Space & Solar System, Travel & City Discovery
 * - Ages 12-14 (Intermediate / B1): Digital Life & AI Literacy, Mindset & Study Habits
 * - Ages 15-18 (Advanced / B2-C1): Climate & Green Economy, Critical Debate & Future Careers
 *
 * Each unit includes 5 bilingual EN/VI concepts with pronunciation guides, authentic
 * examples, and explanations, plus 4 companion bilingual stories (one per age band).
 */
export function buildExtendedK12Packages(): CmsLearningPackage[] {
  const now = new Date().toISOString();

  return [
    // =========================================================================
    // AGES 6-8 (Primary Foundation · Grades 1-3 · A1)
    // =========================================================================
    {
      id: 'lp-food-meals-6-8',
      schemaVersion: 1,
      topicId: 'topic.food-meals',
      ageBand: ['6-8'],
      learningLevel: 'foundation',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Yummy Meals & Drinks',
        vi: 'Bữa Ăn Ngon & Đồ Uống',
      },
      summaries: {
        en: 'Talk about favorite breakfasts, snacks, and drinks in polite everyday sentences.',
        vi: 'Gọi tên món ăn quen thuộc, đồ uống yêu thích và tập đặt câu mời ăn lịch sự.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'food.breakfast',
          schemaVersion: 1,
          assetRef: 'img-food-breakfast',
          localizations: {
            en: {
              term: 'breakfast',
              example: 'I eat warm eggs and toast for breakfast every morning.',
              explanation: 'The first meal you eat in the morning to start your day with energy.',
              pronunciationGuide: 'BREK-fuhst',
            },
            vi: {
              term: 'bữa sáng',
              example: 'Mỗi sáng em ăn trứng nóng và bánh mì nướng cho bữa sáng.',
              explanation: 'Bữa ăn đầu tiên trong ngày giúp cơ thể tràn đầy năng lượng đi học.',
            },
          },
        },
        {
          conceptId: 'food.sandwich',
          schemaVersion: 1,
          assetRef: 'img-food-sandwich',
          localizations: {
            en: {
              term: 'sandwich',
              example: 'Mom packed a fresh cheese sandwich for our park picnic.',
              explanation: 'Two slices of bread with tasty fillings like cheese, egg, or vegetables inside.',
              pronunciationGuide: 'SAND-wich',
            },
            vi: {
              term: 'bánh mì kẹp',
              example: 'Mẹ chuẩn bị một chiếc bánh mì kẹp phô mai tươi cho buổi dã ngoại.',
              explanation: 'Hai lát bánh mì kẹp nhân phô mai, trứng hoặc rau củ ở giữa.',
            },
          },
        },
        {
          conceptId: 'food.noodles',
          schemaVersion: 1,
          assetRef: 'img-food-noodles',
          localizations: {
            en: {
              term: 'noodles',
              example: 'We love sharing a warm bowl of noodles on rainy days.',
              explanation: 'Long thin strips of cooked dough served in soup or stir-fried with veggies.',
              pronunciationGuide: 'NOO-duhlz',
            },
            vi: {
              term: 'mì sợi / bún phở',
              example: 'Chúng em rất thích thưởng thức bát mì nóng vào những ngày mưa.',
              explanation: 'Sợi mì mềm thường ăn cùng nước dùng thơm ngon hoặc xào rau củ.',
            },
          },
        },
        {
          conceptId: 'food.yogurt',
          schemaVersion: 1,
          assetRef: 'img-food-yogurt',
          localizations: {
            en: {
              term: 'yogurt',
              example: 'Cold yogurt with sweet berries is my favorite afternoon snack.',
              explanation: 'A smooth, creamy dairy food that is healthy for your tummy.',
              pronunciationGuide: 'YOH-gurt',
            },
            vi: {
              term: 'sữa chua',
              example: 'Sữa chua mát lạnh ăn cùng quả mọng là món ăn xế em thích nhất.',
              explanation: 'Món ăn mịn mát làm từ sữa, rất tốt cho hệ tiêu hóa của bé.',
            },
          },
        },
        {
          conceptId: 'food.lemonade',
          schemaVersion: 1,
          assetRef: 'img-food-lemonade',
          localizations: {
            en: {
              term: 'lemonade',
              example: 'Let us drink cool lemonade after playing in the sunny yard.',
              explanation: 'A refreshing sweet-and-sour drink made from fresh lemon juice and water.',
              pronunciationGuide: 'lem-uh-NAYD',
            },
            vi: {
              term: 'nước chanh',
              example: 'Cùng uống ly nước chanh mát lạnh sau khi chơi ngoài sân nắng nhé.',
              explanation: 'Thức uống giải khát vị chua ngọt pha từ chanh tươi và nước mát.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-food-meals-6-8-v1',
      createdAt: now,
      updatedAt: now,
    },

    {
      id: 'lp-hobbies-sports-6-8',
      schemaVersion: 1,
      topicId: 'topic.hobbies-sports',
      ageBand: ['6-8'],
      learningLevel: 'foundation',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'After-School Hobbies & Sports',
        vi: 'Sở Thích & Thể Thao Sau Giờ Học',
      },
      summaries: {
        en: 'Share what you enjoy doing after school—from riding a bicycle to painting and playing music.',
        vi: 'Giới thiệu sở thích sau giờ học từ đạp xe, đá bóng đến vẽ tranh và chơi nhạc cụ.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'hobby.bicycle',
          schemaVersion: 1,
          assetRef: 'img-hobby-bicycle',
          localizations: {
            en: {
              term: 'bicycle',
              example: 'I ride my green bicycle along the park path with my helmet on.',
              explanation: 'A two-wheeled vehicle powered by pedaling with your feet.',
              pronunciationGuide: 'BY-sih-kuhl',
            },
            vi: {
              term: 'xe đạp',
              example: 'Em đội mũ bảo hiểm và đạp chiếc xe đạp xanh dọc lối công viên.',
              explanation: 'Phương tiện hai bánh vận hành bằng lực đạp chân giúp rèn luyện sức khỏe.',
            },
          },
        },
        {
          conceptId: 'hobby.soccer',
          schemaVersion: 1,
          assetRef: 'img-hobby-soccer',
          localizations: {
            en: {
              term: 'soccer',
              example: 'Our class plays soccer together on the green field every Friday.',
              explanation: 'A lively team sport where players kick a ball to score goals.',
              pronunciationGuide: 'SOK-er',
            },
            vi: {
              term: 'bóng đá',
              example: 'Lớp em chơi bóng đá cùng nhau trên sân cỏ vào mỗi chiều thứ Sáu.',
              explanation: 'Môn thể thao đồng đội dùng chân chuyền và sút bóng vào khung thành.',
            },
          },
        },
        {
          conceptId: 'hobby.painting',
          schemaVersion: 1,
          assetRef: 'img-hobby-painting',
          localizations: {
            en: {
              term: 'painting',
              example: 'She enjoys painting colorful rainbows and sunny hills with watercolors.',
              explanation: 'Creating pictures on paper or canvas using brushes and colors.',
              pronunciationGuide: 'PAYN-ting',
            },
            vi: {
              term: 'vẽ tranh màu',
              example: 'Bạn ấy thích vẽ cầu vồng rực rỡ và đồi nắng bằng màu nước.',
              explanation: 'Hoạt động sáng tạo tranh bằng cọ vẽ và nhiều sắc màu sinh động.',
            },
          },
        },
        {
          conceptId: 'hobby.guitar',
          schemaVersion: 1,
          assetRef: 'img-hobby-guitar',
          localizations: {
            en: {
              term: 'guitar',
              example: 'Grandpa plays gentle songs on his wooden guitar every weekend.',
              explanation: 'A musical instrument with six strings that you strum or pluck.',
              pronunciationGuide: 'gih-TAR',
            },
            vi: {
              term: 'đàn ghi-ta',
              example: 'Ông chơi những giai điệu dịu êm trên cây đàn ghi-ta gỗ mỗi cuối tuần.',
              explanation: 'Nhạc cụ dây phổ biến phát ra âm thanh ấm áp khi gảy hoặc quạt dây.',
            },
          },
        },
        {
          conceptId: 'hobby.swimming',
          schemaVersion: 1,
          assetRef: 'img-hobby-swimming',
          localizations: {
            en: {
              term: 'swimming',
              example: 'Swimming in the summer keeps our bodies strong and cool.',
              explanation: 'Moving smoothly through water using your arms and legs.',
              pronunciationGuide: 'SWIM-ing',
            },
            vi: {
              term: 'bơi lội',
              example: 'Bơi lội vào mùa hè giúp cơ thể chúng em khỏe khoắn và mát mẻ.',
              explanation: 'Môn thể thao dưới nước giúp rèn sức bền và kỹ năng an toàn.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-hobbies-sports-6-8-v1',
      createdAt: now,
      updatedAt: now,
    },

    // =========================================================================
    // AGES 9-11 (Upper Primary · Grades 4-5 · A2)
    // =========================================================================
    {
      id: 'lp-space-planets-9-11',
      schemaVersion: 1,
      topicId: 'topic.space-planets',
      ageBand: ['9-11'],
      learningLevel: 'elementary',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Space & Solar System',
        vi: 'Vũ Trụ & Các Hành Tinh',
      },
      summaries: {
        en: 'Discover planets, orbits, telescopes, and gravity with clear STEM English vocabulary.',
        vi: 'Khám phá hệ Mặt Trời, kính thiên văn, trọng lực và quỹ đạo bằng tiếng Anh khoa học dễ hiểu.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'space.planet',
          schemaVersion: 1,
          assetRef: 'img-space-planet',
          localizations: {
            en: {
              term: 'planet',
              example: 'Earth is the third planet from the Sun and supports living ecosystems.',
              explanation: 'A large round body in space that travels around a star.',
              pronunciationGuide: 'PLAN-it',
            },
            vi: {
              term: 'hành tinh',
              example: 'Trái Đất là hành tinh thứ ba tính từ Mặt Trời và nuôi dưỡng sự sống.',
              explanation: 'Thiên thể hình cầu lớn chuyển động theo quỹ đạo quanh một ngôi sao.',
            },
          },
        },
        {
          conceptId: 'space.astronaut',
          schemaVersion: 1,
          assetRef: 'img-space-astronaut',
          localizations: {
            en: {
              term: 'astronaut',
              example: 'The astronaut conducts science experiments aboard the space station.',
              explanation: 'A specially trained explorer who travels and works in outer space.',
              pronunciationGuide: 'AS-truh-nawt',
            },
            vi: {
              term: 'phi hành gia',
              example: 'Phi hành gia thực hiện các thí nghiệm khoa học trên trạm vũ trụ.',
              explanation: 'Nhà thám hiểm được huấn luyện bài bản để bay và làm việc ngoài không gian.',
            },
          },
        },
        {
          conceptId: 'space.telescope',
          schemaVersion: 1,
          assetRef: 'img-space-telescope',
          localizations: {
            en: {
              term: 'telescope',
              example: 'Through the brass telescope, we spotted Saturn and its bright rings.',
              explanation: 'An optical instrument that makes distant stars and planets appear closer.',
              pronunciationGuide: 'TEL-uh-skohp',
            },
            vi: {
              term: 'kính thiên văn',
              example: 'Qua chiếc kính thiên văn, chúng em nhìn thấy Sao Thổ và vành đai sáng rực.',
              explanation: 'Thiết bị quang học giúp phóng đại và quan sát các thiên thể ở rất xa.',
            },
          },
        },
        {
          conceptId: 'space.gravity',
          schemaVersion: 1,
          assetRef: 'img-space-gravity',
          localizations: {
            en: {
              term: 'gravity',
              example: 'Gravity keeps our feet on the ground and holds the Moon near Earth.',
              explanation: 'The invisible natural force that pulls objects toward each other.',
              pronunciationGuide: 'GRAV-ih-tee',
            },
            vi: {
              term: 'trọng lực / lực hấp dẫn',
              example: 'Trọng lực giữ chân chúng ta trên mặt đất và giữ Mặt Trăng quanh Trái Đất.',
              explanation: 'Lực hút vô hình trong tự nhiên kéo các vật thể có khối lượng lại gần nhau.',
            },
          },
        },
        {
          conceptId: 'space.orbit',
          schemaVersion: 1,
          assetRef: 'img-space-orbit',
          localizations: {
            en: {
              term: 'orbit',
              example: 'It takes 365 days for Earth to complete one orbit around the Sun.',
              explanation: 'The curved path an object follows as it circles a star or planet.',
              pronunciationGuide: 'OR-bit',
            },
            vi: {
              term: 'quỹ đạo',
              example: 'Trái Đất mất 365 ngày để hoàn thành một vòng quỹ đạo quanh Mặt Trời.',
              explanation: 'Đường đi khép kín mà một thiên thể chuyển động quanh ngôi sao hoặc hành tinh.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-space-planets-9-11-v1',
      createdAt: now,
      updatedAt: now,
    },

    {
      id: 'lp-travel-city-9-11',
      schemaVersion: 1,
      topicId: 'topic.travel-city',
      ageBand: ['9-11'],
      learningLevel: 'elementary',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Travel & City Discovery',
        vi: 'Du Lịch & Khám Phá Thành Phố',
      },
      summaries: {
        en: 'Navigate landmarks, cultural festivals, and travel essentials for confident A2 trips.',
        vi: 'Học từ vựng điểm tham quan, lễ hội văn hóa và vật dụng du lịch cho giao tiếp A2 tự tin.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'travel.museum',
          schemaVersion: 1,
          assetRef: 'img-travel-museum',
          localizations: {
            en: {
              term: 'museum',
              example: 'The history museum displays ancient pottery and colorful maps.',
              explanation: 'A building where important art, science, or history artifacts are exhibited.',
              pronunciationGuide: 'myoo-ZEE-uhm',
            },
            vi: {
              term: 'bảo tàng',
              example: 'Bảo tàng lịch sử trưng bày gốm cổ và những tấm bản đồ đầy màu sắc.',
              explanation: 'Nơi lưu giữ và trưng bày hiện vật quý về nghệ thuật, khoa học hoặc lịch sử.',
            },
          },
        },
        {
          conceptId: 'travel.compass',
          schemaVersion: 1,
          assetRef: 'img-travel-compass',
          localizations: {
            en: {
              term: 'compass',
              example: 'The hikers checked their pocket compass to find north on the trail.',
              explanation: 'A navigation tool with a magnetic needle that always points north.',
              pronunciationGuide: 'KUM-puhs',
            },
            vi: {
              term: 'la bàn',
              example: 'Nhóm leo núi xem la bàn bỏ túi để xác định hướng Bắc trên đường mòn.',
              explanation: 'Dụng cụ định hướng có kim nam châm luôn chỉ về hướng Bắc.',
            },
          },
        },
        {
          conceptId: 'travel.passport',
          schemaVersion: 1,
          assetRef: 'img-travel-passport',
          localizations: {
            en: {
              term: 'passport',
              example: 'Every international traveler must carry a valid passport at the airport.',
              explanation: 'An official travel booklet confirming your identity when visiting other countries.',
              pronunciationGuide: 'PAS-port',
            },
            vi: {
              term: 'hộ chiếu',
              example: 'Mọi du khách quốc tế đều cần mang theo hộ chiếu hợp lệ khi ra sân bay.',
              explanation: 'Giấy tờ tùy thân chính thức dùng để xuất nhập cảnh giữa các quốc gia.',
            },
          },
        },
        {
          conceptId: 'travel.bridge',
          schemaVersion: 1,
          assetRef: 'img-travel-bridge',
          localizations: {
            en: {
              term: 'bridge',
              example: 'At sunset, cyclists cross the stone bridge over the sparkling river.',
              explanation: 'A structure built to carry people, bikes, or vehicles across water or valleys.',
              pronunciationGuide: 'BRIJ',
            },
            vi: {
              term: 'cây cầu',
              example: 'Lúc hoàng hôn, người đi xe đạp băng qua cây cầu đá bắc ngang dòng sông lấp lánh.',
              explanation: 'Công trình bắc qua sông, hồ hoặc thung lũng giúp giao thông đi lại thuận tiện.',
            },
          },
        },
        {
          conceptId: 'travel.festival',
          schemaVersion: 1,
          assetRef: 'img-travel-festival',
          localizations: {
            en: {
              term: 'festival',
              example: 'Families gather under glowing lanterns during the autumn lantern festival.',
              explanation: 'A joyful public celebration featuring music, food, and cultural traditions.',
              pronunciationGuide: 'FES-tih-vuhl',
            },
            vi: {
              term: 'lễ hội',
              example: 'Các gia đình sum họp dưới những chiếc đèn lồng rực rỡ trong lễ hội mùa thu.',
              explanation: 'Sự kiện văn hóa vui tươi với âm nhạc, ẩm thực và phong tục truyền thống.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-travel-city-9-11-v1',
      createdAt: now,
      updatedAt: now,
    },

    // =========================================================================
    // AGES 12-14 (Middle School Communication & Thinking · Grades 6-9 · B1)
    // =========================================================================
    {
      id: 'lp-digital-tech-12-14',
      schemaVersion: 1,
      topicId: 'topic.digital-tech',
      ageBand: ['12-14'],
      learningLevel: 'intermediate',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Digital Life & AI Literacy',
        vi: 'Công Nghệ Số & Trí Tuệ Nhân Tạo',
      },
      summaries: {
        en: 'Discuss algorithms, online safety, and creative prototypes in clear B1 English.',
        vi: 'Trao đổi về thuật toán, an toàn mạng và nguyên mẫu sáng tạo bằng tiếng Anh trình độ B1.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'tech.algorithm',
          schemaVersion: 1,
          assetRef: 'img-tech-algorithm',
          localizations: {
            en: {
              term: 'algorithm',
              example: 'Our coding club designed a simple algorithm to sort recyclable waste.',
              explanation: 'A clear step-by-step set of rules a computer follows to solve a problem.',
              pronunciationGuide: 'AL-guh-rith-uhm',
            },
            vi: {
              term: 'thuật toán',
              example: 'Câu lạc bộ lập trình của chúng mình thiết kế một thuật toán đơn giản để phân loại rác tái chế.',
              explanation: 'Tập hợp các bước hướng dẫn rõ ràng giúp máy tính giải quyết một bài toán.',
            },
          },
        },
        {
          conceptId: 'tech.cybersecurity',
          schemaVersion: 1,
          assetRef: 'img-tech-cybersecurity',
          localizations: {
            en: {
              term: 'cybersecurity',
              example: 'Strong passwords and two-step checks are essential habits for cybersecurity.',
              explanation: 'The practice of protecting devices, accounts, and networks from digital threats.',
              pronunciationGuide: 'sy-ber-sih-KYOOR-ih-tee',
            },
            vi: {
              term: 'an ninh mạng',
              example: 'Mật khẩu mạnh và xác thực hai bước là thói quen thiết yếu của an ninh mạng.',
              explanation: 'Các biện pháp bảo vệ thiết bị, tài khoản và hệ thống mạng khỏi mối đe dọa số.',
            },
          },
        },
        {
          conceptId: 'tech.prototype',
          schemaVersion: 1,
          assetRef: 'img-tech-prototype',
          localizations: {
            en: {
              term: 'prototype',
              example: 'Before building the final robot, the students tested a cardboard prototype.',
              explanation: 'An early working model created to test and improve a design idea.',
              pronunciationGuide: 'PROH-tuh-typ',
            },
            vi: {
              term: 'nguyên mẫu thử nghiệm',
              example: 'Trước khi chế tạo robot hoàn chỉnh, học sinh đã thử nghiệm một nguyên mẫu bằng bìa cứng.',
              explanation: 'Phiên bản mẫu ban đầu dùng để kiểm chứng ý tưởng và cải tiến thiết kế.',
            },
          },
        },
        {
          conceptId: 'tech.automation',
          schemaVersion: 1,
          assetRef: 'img-tech-automation',
          localizations: {
            en: {
              term: 'automation',
              example: 'Smart garden automation waters the plants whenever the soil gets dry.',
              explanation: 'Using software or machines to carry out repetitive tasks automatically.',
              pronunciationGuide: 'aw-tuh-MAY-shuhn',
            },
            vi: {
              term: 'tự động hóa',
              example: 'Hệ thống tự động hóa vườn thông minh sẽ tưới cây mỗi khi đất bị khô.',
              explanation: 'Ứng dụng phần mềm hoặc máy móc để thực hiện công việc lặp lại một cách tự động.',
            },
          },
        },
        {
          conceptId: 'tech.privacy',
          schemaVersion: 1,
          assetRef: 'img-tech-privacy',
          localizations: {
            en: {
              term: 'privacy',
              example: 'Always review app permissions to protect your personal privacy online.',
              explanation: 'The right to keep your personal data and digital activity under your own control.',
              pronunciationGuide: 'PRY-vuh-see',
            },
            vi: {
              term: 'quyền riêng tư',
              example: 'Hãy luôn kiểm tra quyền truy cập ứng dụng để bảo vệ quyền riêng tư trực tuyến.',
              explanation: 'Quyền kiểm soát thông tin cá nhân và giữ an toàn cho dữ liệu của bản thân.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-digital-tech-12-14-v1',
      createdAt: now,
      updatedAt: now,
    },

    {
      id: 'lp-health-mindset-12-14',
      schemaVersion: 1,
      topicId: 'topic.health-mindset',
      ageBand: ['12-14'],
      learningLevel: 'intermediate',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Mindset & Smart Study Habits',
        vi: 'Tư Duy Tích Cực & Kỹ Năng Tự Học',
      },
      summaries: {
        en: 'Express resilience, focus, and healthy study balance for middle-school projects and presentations.',
        vi: 'Diễn đạt tinh thần bền bỉ, khả năng ưu tiên công việc và cân bằng học tập ở bậc THCS.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'mind.resilience',
          schemaVersion: 1,
          assetRef: 'img-mind-resilience',
          localizations: {
            en: {
              term: 'resilience',
              example: 'True resilience means learning from mistakes instead of giving up quickly.',
              explanation: 'The inner strength to recover and grow after facing challenges or setbacks.',
              pronunciationGuide: 'rih-ZIL-yuhns',
            },
            vi: {
              term: 'sự kiên cường / bền bỉ',
              example: 'Sự kiên cường thực sự là học từ sai lầm thay vì vội vàng bỏ cuộc.',
              explanation: 'Khả năng phục hồi tinh thần và trưởng thành hơn sau khó khăn, thử thách.',
            },
          },
        },
        {
          conceptId: 'mind.mindfulness',
          schemaVersion: 1,
          assetRef: 'img-mind-mindfulness',
          localizations: {
            en: {
              term: 'mindfulness',
              example: 'Five minutes of quiet breathing helps me practice mindfulness before an exam.',
              explanation: 'Paying calm, full attention to the present moment without rushing.',
              pronunciationGuide: 'MYND-fuhl-nis',
            },
            vi: {
              term: 'sự chánh niệm / tập trung tĩnh tâm',
              example: 'Năm phút hít thở sâu giúp mình giữ sự tĩnh tâm trước giờ thi.',
              explanation: 'Trạng thái chú tâm trọn vẹn và bình tĩnh vào hiện tại mà không lo âu vội vã.',
            },
          },
        },
        {
          conceptId: 'mind.prioritize',
          schemaVersion: 1,
          assetRef: 'img-mind-prioritize',
          localizations: {
            en: {
              term: 'prioritize',
              example: 'When deadlines stack up, I prioritize the most important assignment first.',
              explanation: 'To decide which tasks matter most and handle them in the right order.',
              pronunciationGuide: 'pry-OR-ih-tyz',
            },
            vi: {
              term: 'sắp xếp ưu tiên',
              example: 'Khi nhiều hạn nộp bài chồng chéo, mình sắp xếp ưu tiên bài quan trọng nhất trước.',
              explanation: 'Xác định việc nào quan trọng hoặc cấp bách nhất để thực hiện trước.',
            },
          },
        },
        {
          conceptId: 'mind.curiosity',
          schemaVersion: 1,
          assetRef: 'img-mind-curiosity',
          localizations: {
            en: {
              term: 'curiosity',
              example: 'Curiosity motivates learners to ask thoughtful questions and explore new books.',
              explanation: 'A strong, eager desire to understand how things work and learn more.',
              pronunciationGuide: 'kyoor-ee-OS-ih-tee',
            },
            vi: {
              term: 'tính ham học hỏi / tò mò tích cực',
              example: 'Tính ham học hỏi thôi thúc học sinh đặt câu hỏi sâu sắc và khám phá sách mới.',
              explanation: 'Niềm khao khát tìm hiểu nguyên lý sự vật và mở rộng kiến thức mới.',
            },
          },
        },
        {
          conceptId: 'mind.balance',
          schemaVersion: 1,
          assetRef: 'img-mind-balance',
          localizations: {
            en: {
              term: 'balance',
              example: 'A healthy weekly routine keeps a smart balance between study, sports, and rest.',
              explanation: 'Giving the right amount of time and energy to each important part of life.',
              pronunciationGuide: 'BAL-uhns',
            },
            vi: {
              term: 'sự cân bằng',
              example: 'Lịch sinh hoạt lành mạnh giữ sự cân bằng hợp lý giữa học tập, thể thao và nghỉ ngơi.',
              explanation: 'Phân bổ hài hòa thời gian và năng lượng cho các hoạt động quan trọng.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-health-mindset-12-14-v1',
      createdAt: now,
      updatedAt: now,
    },

    // =========================================================================
    // AGES 15-18 (High School Academic & IELTS · Grades 10-12 · B2-C1)
    // =========================================================================
    {
      id: 'lp-climate-economy-15-18',
      schemaVersion: 1,
      topicId: 'topic.climate-economy',
      ageBand: ['15-18'],
      learningLevel: 'advanced',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Climate & Green Economy',
        vi: 'Khí Hậu & Kinh Tế Bền Vững',
      },
      summaries: {
        en: 'High-impact B2–C1 vocabulary for IELTS essays and policy discussions on sustainability.',
        vi: 'Hệ từ vựng B2–C1 trọng tâm cho bài luận IELTS và thảo luận chính sách phát triển bền vững.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'clim.renewable',
          schemaVersion: 1,
          assetRef: 'img-clim-renewable',
          localizations: {
            en: {
              term: 'renewable',
              example: 'Coastal regions are investing heavily in renewable wind and solar power.',
              explanation: 'Describing natural energy sources that replenish naturally and never run out.',
              pronunciationGuide: 'rih-NOO-uh-buhl',
            },
            vi: {
              term: 'tái tạo (năng lượng)',
              example: 'Các vùng ven biển đang đầu tư mạnh vào năng lượng tái tạo từ gió và mặt trời.',
              explanation: 'Nguồn tài nguyên tự nhiên có thể phục hồi liên tục và thân thiện môi trường.',
            },
          },
        },
        {
          conceptId: 'clim.mitigate',
          schemaVersion: 1,
          assetRef: 'img-clim-mitigate',
          localizations: {
            en: {
              term: 'mitigate',
              example: 'Expanding urban forests can significantly mitigate extreme summer heat.',
              explanation: 'To reduce the severity, harm, or negative impact of a serious problem.',
              pronunciationGuide: 'MIT-ih-gayt',
            },
            vi: {
              term: 'giảm thiểu / làm dịu tác động',
              example: 'Mở rộng rừng đô thị có thể giảm thiểu đáng kể nắng nóng cực đoan mùa hè.',
              explanation: 'Làm giảm mức độ nghiêm trọng hoặc tác hại của một rủi ro hay vấn đề lớn.',
            },
          },
        },
        {
          conceptId: 'clim.biodiversity',
          schemaVersion: 1,
          assetRef: 'img-clim-biodiversity',
          localizations: {
            en: {
              term: 'biodiversity',
              example: 'Protecting coral reefs is vital for maintaining marine biodiversity.',
              explanation: 'The rich variety of plant, animal, and microbial life within an ecosystem.',
              pronunciationGuide: 'by-oh-dy-VUR-sih-tee',
            },
            vi: {
              term: 'đa dạng sinh học',
              example: 'Bảo vệ rạn san hô có vai trò sống còn trong việc duy trì đa dạng sinh học biển.',
              explanation: 'Sự phong phú của các loài sinh vật và hệ sinh thái trong tự nhiên.',
            },
          },
        },
        {
          conceptId: 'clim.infrastructure',
          schemaVersion: 1,
          assetRef: 'img-clim-infrastructure',
          localizations: {
            en: {
              term: 'infrastructure',
              example: 'Modern public transit infrastructure encourages commuters to leave cars at home.',
              explanation: 'The foundational physical systems—roads, grids, transit, water—supporting a society.',
              pronunciationGuide: 'IN-fruh-struk-cher',
            },
            vi: {
              term: 'cơ sở hạ tầng',
              example: 'Cơ sở hạ tầng giao thông công cộng hiện đại khuyến khích người dân hạn chế xe cá nhân.',
              explanation: 'Hệ thống công trình nền tảng như giao thông, lưới điện và cấp nước của xã hội.',
            },
          },
        },
        {
          conceptId: 'clim.incentive',
          schemaVersion: 1,
          assetRef: 'img-clim-incentive',
          localizations: {
            en: {
              term: 'incentive',
              example: 'Tax rebates provide a strong financial incentive for households to install solar panels.',
              explanation: 'A reward or policy measure designed to encourage positive action or investment.',
              pronunciationGuide: 'in-SEN-tiv',
            },
            vi: {
              term: 'chính sách khuyến khích / động lực',
              example: 'Chính sách hoàn thuế tạo động lực tài chính mạnh mẽ để hộ gia đình lắp điện mặt trời.',
              explanation: 'Biện pháp ưu đãi hoặc phần thưởng nhằm thúc đẩy hành động tích cực.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-climate-economy-15-18-v1',
      createdAt: now,
      updatedAt: now,
    },

    {
      id: 'lp-career-debate-15-18',
      schemaVersion: 1,
      topicId: 'topic.career-debate',
      ageBand: ['15-18'],
      learningLevel: 'advanced',
      learningLocales: ['en'],
      explanationLocales: ['vi', 'en'],
      availableExperienceModes: K12_EXPERIENCE_MODES,
      titles: {
        en: 'Critical Debate & Future Careers',
        vi: 'Tranh Biện & Định Hướng Nghề Nghiệp',
      },
      summaries: {
        en: 'Master persuasive debate vocabulary and career readiness terms for university interviews.',
        vi: 'Làm chủ từ vựng tranh biện sắc bén và thuật ngữ nghề nghiệp cho phỏng vấn đại học và học bổng.',
      },
      conceptCount: 5,
      concepts: [
        {
          conceptId: 'career.articulate',
          schemaVersion: 1,
          assetRef: 'img-career-articulate',
          localizations: {
            en: {
              term: 'articulate',
              example: 'Strong candidates articulate their project goals clearly and concisely.',
              explanation: 'To express complex thoughts fluently, clearly, and persuasively.',
              pronunciationGuide: 'ar-TIK-yuh-layt',
            },
            vi: {
              term: 'diễn đạt mạch lạc / rõ ràng',
              example: 'Những ứng viên nổi bật luôn diễn đạt mục tiêu dự án rõ ràng và súc tích.',
              explanation: 'Trình bày ý tưởng phức tạp một cách trôi chảy, rành mạch và thuyết phục.',
            },
          },
        },
        {
          conceptId: 'career.counterargument',
          schemaVersion: 1,
          assetRef: 'img-career-counterargument',
          localizations: {
            en: {
              term: 'counterargument',
              example: 'Addressing a fair counterargument makes your persuasive essay much stronger.',
              explanation: 'A reasoned viewpoint raised to challenge or balance an initial claim.',
              pronunciationGuide: 'KOWN-ter-ar-gyoo-muhnt',
            },
            vi: {
              term: 'luận điểm phản biện',
              example: 'Phân tích một luận điểm phản biện xác đáng giúp bài nghị luận chặt chẽ hơn nhiều.',
              explanation: 'Lập luận có cơ sở được đưa ra để phản bác hoặc cân bằng quan điểm ban đầu.',
            },
          },
        },
        {
          conceptId: 'career.credibility',
          schemaVersion: 1,
          assetRef: 'img-career-credibility',
          localizations: {
            en: {
              term: 'credibility',
              example: 'Citing peer-reviewed research builds credibility during an academic presentation.',
              explanation: 'The quality of being trustworthy, reliable, and backed by solid evidence.',
              pronunciationGuide: 'kred-uh-BIL-ih-tee',
            },
            vi: {
              term: 'độ tin cậy / uy tín',
              example: 'Trích dẫn nghiên cứu có phản biện giúp tăng độ tin cậy cho bài thuyết trình học thuật.',
              explanation: 'Mức độ đáng tin cậy và có căn cứ thuyết phục của nguồn tin hay người trình bày.',
            },
          },
        },
        {
          conceptId: 'career.entrepreneur',
          schemaVersion: 1,
          assetRef: 'img-career-entrepreneur',
          localizations: {
            en: {
              term: 'entrepreneur',
              example: 'A young social entrepreneur launched an app connecting local farmers with schools.',
              explanation: 'Someone who spots an opportunity and builds an innovative venture around it.',
              pronunciationGuide: 'on-truh-pruh-NUR',
            },
            vi: {
              term: 'nhà khởi nghiệp / doanh nhân sáng tạo',
              example: 'Một nhà khởi nghiệp xã hội trẻ đã ra mắt ứng dụng kết nối nông dân địa phương với trường học.',
              explanation: 'Người phát hiện cơ hội mới và xây dựng dự án hoặc doanh nghiệp đổi mới sáng tạo.',
            },
          },
        },
        {
          conceptId: 'career.adaptability',
          schemaVersion: 1,
          assetRef: 'img-career-adaptability',
          localizations: {
            en: {
              term: 'adaptability',
              example: 'In rapidly changing industries, adaptability is just as valuable as technical skill.',
              explanation: 'The capacity to adjust effectively to new tools, teams, or environments.',
              pronunciationGuide: 'uh-dap-tuh-BIL-ih-tee',
            },
            vi: {
              term: 'khả năng thích ứng',
              example: 'Trong những ngành thay đổi nhanh, khả năng thích ứng quý giá không kém kỹ năng chuyên môn.',
              explanation: 'Năng lực điều chỉnh linh hoạt và hiệu quả trước công nghệ, môi trường hay yêu cầu mới.',
            },
          },
        },
      ],
      status: 'published',
      publishedVersion: 1,
      publishedSnapshotId: 'snap-pkg-career-debate-15-18-v1',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * 4 companion bilingual stories tailored to ages 6-8, 9-11, 12-14, and 15-18,
 * reinforcing the newly added curriculum vocabulary inside authentic reading contexts.
 */
export function buildExtendedK12Stories(): StoryBook[] {
  const now = new Date().toISOString();

  return [
    {
      id: 'story-picnic-park-6-8',
      schemaVersion: 1,
      learningPackageId: 'lp-food-meals-6-8',
      ageBands: ['6-8'],
      coverAssetRef: 'img-cover-food-meals',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'Weekend Picnic at Sunny Park',
        vi: 'Chuyến Dã Ngoại Cuối Tuần Ở Công Viên Nắng',
      },
      summaries: {
        en: 'Join Minh and his friends for bike rides, soccer, fresh sandwiches, and guitar songs at Sunny Park.',
        vi: 'Cùng Minh và các bạn đạp xe, đá bóng, thưởng thức bánh mì kẹp và nghe đàn ghi-ta tại Công viên Nắng.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'seg-picnic-1',
          order: 1,
          assetRef: 'img-food-breakfast',
          conceptRef: 'food.breakfast',
          textByLocale: {
            en: 'On Saturday morning, Minh finished a healthy breakfast and put on his sneakers.',
            vi: 'Sáng thứ Bảy, Minh ăn xong bữa sáng bổ dưỡng rồi xỏ đôi giày thể thao.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "breakfast" (bữa sáng). Hãy nghe câu và đọc theo thật tự nhiên nhé!',
            en: 'Key word: "breakfast" — the energizing first meal of the day.',
          },
        },
        {
          id: 'seg-picnic-2',
          order: 2,
          assetRef: 'img-hobby-bicycle',
          conceptRef: 'hobby.bicycle',
          textByLocale: {
            en: 'He rode his green bicycle to Sunny Park to meet his friends for a lively game of soccer.',
            vi: 'Bạn ấy đạp chiếc xe đạp xanh tới Công viên Nắng để gặp bạn bè đá một trận bóng đá sôi nổi.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "bicycle" (xe đạp) và "soccer" (bóng đá).',
            en: 'Key words: "bicycle" and "soccer" — fun outdoor activities.',
          },
        },
        {
          id: 'seg-picnic-3',
          order: 3,
          assetRef: 'img-food-sandwich',
          conceptRef: 'food.sandwich',
          textByLocale: {
            en: 'Under a shady tree, everyone shared a fresh cheese sandwich, berry yogurt, and cool lemonade.',
            vi: 'Dưới tán cây mát, cả nhóm cùng chia nhau bánh mì kẹp phô mai tươi, sữa chua quả mọng và nước chanh mát lạnh.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "sandwich" (bánh mì kẹp), "yogurt" (sữa chua), "lemonade" (nước chanh).',
            en: 'Key words: "sandwich", "yogurt", and "lemonade".',
          },
        },
        {
          id: 'seg-picnic-4',
          order: 4,
          assetRef: 'img-hobby-guitar',
          conceptRef: 'hobby.guitar',
          textByLocale: {
            en: 'Before heading home, Lan sketched the park while Grandpa played a happy tune on his guitar.',
            vi: 'Trước khi ra về, Lan vẽ lại khung cảnh công viên còn ông gảy một khúc nhạc vui trên cây đàn ghi-ta.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "guitar" (đàn ghi-ta). Một ngày cuối tuần trọn vẹn niềm vui!',
            en: 'Key word: "guitar" — a joyful musical ending to the picnic.',
          },
        },
      ],
    },

    {
      id: 'story-star-observatory-9-11',
      schemaVersion: 1,
      learningPackageId: 'lp-space-planets-9-11',
      ageBands: ['9-11'],
      coverAssetRef: 'img-cover-space-planets',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'Starlight Night at the Observatory',
        vi: 'Đêm Ngắm Sao Tại Đài Thiên Văn',
      },
      summaries: {
        en: 'Peer through a hilltop telescope to explore Saturn, gravity, orbits, and dreams of spaceflight.',
        vi: 'Ngắm Sao Thổ qua kính thiên văn trên đỉnh đồi, khám phá trọng lực, quỹ đạo và ước mơ làm phi hành gia.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'seg-space-1',
          order: 1,
          assetRef: 'img-space-telescope',
          conceptRef: 'space.telescope',
          textByLocale: {
            en: 'Our science club climbed the hilltop observatory and aimed the brass telescope toward the clear indigo sky.',
            vi: 'Câu lạc bộ khoa học leo lên đài thiên văn trên đỉnh đồi và hướng chiếc kính thiên văn bằng đồng lên bầu trời đêm trong vắt.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "telescope" (kính thiên văn). Chú ý cụm "aimed ... toward" (hướng về phía).',
            en: 'Key word: "telescope" — notice the phrasing "aimed ... toward".',
          },
        },
        {
          id: 'seg-space-2',
          order: 2,
          assetRef: 'img-space-planet',
          conceptRef: 'space.planet',
          textByLocale: {
            en: 'First, we focused on Saturn, a golden planet famous for its sparkling icy rings.',
            vi: 'Đầu tiên, chúng em chỉnh tiêu cự vào Sao Thổ — hành tinh vàng rực nổi tiếng với những vành đai băng lấp lánh.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "planet" (hành tinh). Cấu trúc "famous for" nghĩa là nổi tiếng vì điều gì.',
            en: 'Key word: "planet" — paired with the useful phrase "famous for".',
          },
        },
        {
          id: 'seg-space-3',
          order: 3,
          assetRef: 'img-space-gravity',
          conceptRef: 'space.gravity',
          textByLocale: {
            en: 'Our teacher explained how gravity holds every planet in a steady orbit around the Sun.',
            vi: 'Cô giáo giải thích cách trọng lực giữ mọi hành tinh chuyển động trên quỹ đạo ổn định quanh Mặt Trời.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "gravity" (trọng lực) và "orbit" (quỹ đạo).',
            en: 'Key words: "gravity" and "orbit" — core STEM science concepts.',
          },
        },
        {
          id: 'seg-space-4',
          order: 4,
          assetRef: 'img-space-astronaut',
          conceptRef: 'space.astronaut',
          textByLocale: {
            en: 'Looking at the glowing station passing overhead, Linh whispered, "One day I will become an astronaut!"',
            vi: 'Nhìn trạm không gian sáng rực bay ngang qua, Linh thì thầm: "Một ngày nào đó mình sẽ trở thành phi hành gia!"',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "astronaut" (phi hành gia). Nuôi dưỡng ước mơ khám phá vũ trụ!',
            en: 'Key word: "astronaut" — an inspiring dream sparked by science.',
          },
        },
      ],
    },

    {
      id: 'story-hackathon-weekend-12-14',
      schemaVersion: 1,
      learningPackageId: 'lp-digital-tech-12-14',
      ageBands: ['12-14'],
      coverAssetRef: 'img-cover-digital-tech',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'The Green-Tech Weekend Hackathon',
        vi: 'Cuối Tuần Sáng Tạo Công Nghệ Xanh',
      },
      summaries: {
        en: 'Four middle-school makers combine algorithms, cybersecurity, and calm resilience to build a smart garden.',
        vi: 'Nhóm học sinh THCS kết hợp thuật toán, an ninh mạng và sự kiên cường để tạo nguyên mẫu vườn thông minh.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'seg-hack-1',
          order: 1,
          assetRef: 'img-tech-prototype',
          conceptRef: 'tech.prototype',
          textByLocale: {
            en: 'At the middle-school innovation fair, four friends had 48 hours to build a working smart-garden prototype.',
            vi: 'Tại ngày hội sáng tạo bậc THCS, nhóm bốn người bạn có 48 giờ để chế tạo một nguyên mẫu vườn thông minh chạy được.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "prototype" (nguyên mẫu thử nghiệm). Chú ý cụm "working prototype".',
            en: 'Key word: "prototype" — an early testable version of a product.',
          },
        },
        {
          id: 'seg-hack-2',
          order: 2,
          assetRef: 'img-tech-algorithm',
          conceptRef: 'tech.algorithm',
          textByLocale: {
            en: 'Khoa wrote an efficient algorithm to power watering automation whenever the school herb garden dried out.',
            vi: 'Khoa viết một thuật toán tối ưu cho hệ thống tự động hóa tưới nước mỗi khi vườn thảo mộc của trường bị khô.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "algorithm" (thuật toán) và "automation" (tự động hóa).',
            en: 'Key words: "algorithm" and "automation" in real-world coding.',
          },
        },
        {
          id: 'seg-hack-3',
          order: 3,
          assetRef: 'img-tech-cybersecurity',
          conceptRef: 'tech.cybersecurity',
          textByLocale: {
            en: 'Meanwhile, Mai reviewed cybersecurity settings to make sure student privacy stayed completely protected.',
            vi: 'Trong lúc đó, Mai rà soát thiết lập an ninh mạng để bảo đảm quyền riêng tư của học sinh được bảo vệ tuyệt đối.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "cybersecurity" (an ninh mạng) và "privacy" (quyền riêng tư).',
            en: 'Key words: "cybersecurity" and "privacy" — essential digital citizenship.',
          },
        },
        {
          id: 'seg-hack-4',
          order: 4,
          assetRef: 'img-mind-resilience',
          conceptRef: 'mind.resilience',
          textByLocale: {
            en: 'When a sensor failed before judging, their calm resilience and ability to prioritize saved the live demo.',
            vi: 'Khi một cảm biến gặp trục trặc trước giờ chấm giải, sự kiên cường bình tĩnh và khả năng sắp xếp ưu tiên đã cứu buổi trình diễn trực tiếp.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "resilience" (sự kiên cường) và "prioritize" (sắp xếp ưu tiên).',
            en: 'Key words: "resilience" and "prioritize" — linking tech skills with mindset.',
          },
        },
      ],
    },

    {
      id: 'story-youth-climate-forum-15-18',
      schemaVersion: 1,
      learningPackageId: 'lp-climate-economy-15-18',
      ageBands: ['15-18'],
      coverAssetRef: 'img-cover-climate-economy',
      availableLocales: ['en', 'vi'],
      availableExplanationLocales: ['vi', 'en'],
      titles: {
        en: 'Voices at the Youth Climate Forum',
        vi: 'Tiếng Nói Tại Diễn Đàn Khí Hậu Thanh Niên',
      },
      summaries: {
        en: 'A B2–C1 reading story exploring renewable grids, green policy incentives, and persuasive debate.',
        vi: 'Bài đọc song ngữ B2–C1 về lưới năng lượng tái tạo, chính sách khuyến khích xanh và kỹ năng phản biện.',
      },
      status: 'published',
      publishedVersion: 1,
      updatedAt: now,
      segments: [
        {
          id: 'seg-forum-1',
          order: 1,
          assetRef: 'img-clim-renewable',
          conceptRef: 'clim.renewable',
          textByLocale: {
            en: 'Stepping up to the regional youth summit, An began by showing how renewable energy grids lower both carbon emissions and household utility bills.',
            vi: 'Bước lên sân khấu diễn đàn thanh niên khu vực, An mở đầu bằng việc chỉ ra cách lưới năng lượng tái tạo giảm cả khí thải carbon lẫn chi phí điện hộ gia đình.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "renewable" (tái tạo). Cách dẫn nhập song hành lợi ích môi trường + kinh tế rất mạnh trong bài nói IELTS.',
            en: 'Key word: "renewable" — pairing climate impact with economic benefit.',
          },
        },
        {
          id: 'seg-forum-2',
          order: 2,
          assetRef: 'img-clim-infrastructure',
          conceptRef: 'clim.infrastructure',
          textByLocale: {
            en: 'She argued that green transit infrastructure and targeted policy incentives are the fastest levers to mitigate urban air pollution while protecting local biodiversity.',
            vi: 'Bạn lập luận rằng cơ sở hạ tầng giao thông xanh cùng các chính sách khuyến khích trúng đích là đòn bẩy nhanh nhất để giảm thiểu ô nhiễm đô thị và bảo vệ đa dạng sinh học.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "infrastructure" (hạ tầng), "incentive" (chính sách khuyến khích), "mitigate" (giảm thiểu), "biodiversity" (đa dạng sinh học).',
            en: 'Key academic collocations: "green transit infrastructure", "policy incentives", "mitigate pollution".',
          },
        },
        {
          id: 'seg-forum-3',
          order: 3,
          assetRef: 'img-career-counterargument',
          conceptRef: 'career.counterargument',
          textByLocale: {
            en: 'When a panelist raised a counterargument about upfront construction costs, An stayed composed and cited empirical city case studies to strengthen her credibility.',
            vi: 'Khi một giám khảo nêu luận điểm phản biện về chi phí đầu tư ban đầu, An giữ vững bình tĩnh và viện dẫn dữ liệu thực nghiệm từ các đô thị để củng cố độ tin cậy.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "counterargument" (luận điểm phản biện) và "credibility" (độ tin cậy).',
            en: 'Key debate vocabulary: "counterargument", "empirical", and "credibility".',
          },
        },
        {
          id: 'seg-forum-4',
          order: 4,
          assetRef: 'img-career-articulate',
          conceptRef: 'career.articulate',
          textByLocale: {
            en: 'Her articulate closing reminded every future entrepreneur in the room that long-term adaptability is the cornerstone of sustainable growth.',
            vi: 'Phần kết mạch lạc của bạn nhắc nhở mọi nhà khởi nghiệp tương lai trong khán phòng rằng khả năng thích ứng dài hạn chính là nền tảng của tăng trưởng bền vững.',
          },
          explanationByLocale: {
            vi: 'Từ khóa: "articulate" (mạch lạc), "entrepreneur" (nhà khởi nghiệp), "adaptability" (khả năng thích ứng).',
            en: 'Key leadership terms: "articulate", "entrepreneur", and "adaptability".',
          },
        },
      ],
    },
  ];
}

export function buildExtendedK12Snapshots(
  packages: CmsLearningPackage[],
  stories: StoryBook[]
): PublicationSnapshotRecord[] {
  const pkgSnapshots: PublicationSnapshotRecord[] = packages
    .filter((pkg) => Boolean(pkg.publishedSnapshotId))
    .map((pkg) => ({
      snapshotId: pkg.publishedSnapshotId!,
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
