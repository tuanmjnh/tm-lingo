import type {
  RoleplayScenarioId,
  RoleplayScenarioInfo,
} from '../../packages/contracts/types';

export const ALLOWED_ROLEPLAY_AGE_BANDS = new Set(['9-11', '12-14', '15-18']);

export const ROLEPLAY_SCENARIOS: RoleplayScenarioInfo[] = [
  {
    id: 'library-helper',
    ageBands: ['9-11', '12-14'],
    cefrHint: 'CEFR A2',
    titleVi: 'Mượn sách ở Thư viện Trường',
    titleEn: 'Borrowing a Book at the School Library',
    summaryVi: 'Hỏi thủ thư tìm sách khoa học yêu thích và hỏi ngày trả sách.',
    summaryEn: 'Ask a friendly librarian for a science book and check the due date.',
    partnerRoleVi: 'Cô thủ thư thân thiện',
    partnerRoleEn: 'Friendly school librarian',
    starterPromptEn:
      'Welcome to our school library! What kind of book are you looking for today?',
    starterTranslationVi:
      'Chào mừng em đến với thư viện trường! Hôm nay em đang tìm loại sách nào thế?',
    suggestedStarters: [
      'I am looking for a book about the water cycle.',
      'Can you recommend an adventure story for my grade?',
      'How long can I borrow this book?',
    ],
  },
  {
    id: 'cafe-order',
    ageBands: ['9-11', '12-14'],
    cefrHint: 'CEFR A2',
    titleVi: 'Gọi Nước Ép & Đồ Ăn Nhẹ Lịch Sự',
    titleEn: 'Ordering Healthy Snacks Politely',
    summaryVi: 'Luyện mẫu câu giao tiếp lịch sự khi gọi nước trái cây và hỏi giá.',
    summaryEn: 'Practice polite requests when ordering fruit smoothies and snacks.',
    partnerRoleVi: 'Nhân viên quán nước trái cây',
    partnerRoleEn: 'Juice bar staff',
    starterPromptEn:
      'Hi there! We have fresh orange juice, banana smoothies, and fruit salad today. What would you like?',
    starterTranslationVi:
      'Xin chào! Hôm nay quán có nước cam tươi, sinh tố chuối và salad trái cây. Bạn muốn dùng gì nào?',
    suggestedStarters: [
      'Could I please have one fresh orange juice?',
      'How much is the banana smoothie?',
      'Do you have any snacks without nuts?',
    ],
  },
  {
    id: 'new-classmate',
    ageBands: ['9-11', '12-14'],
    cefrHint: 'CEFR A2–B1',
    titleVi: 'Làm Quen Bạn Mới Chuyển Trường',
    titleEn: 'Welcoming a New Classmate',
    summaryVi: 'Giới thiệu bản thân, sở thích đọc sách/thể thao và rủ bạn tham gia CLB.',
    summaryEn: 'Introduce yourself, share hobbies, and invite a new classmate to a club.',
    partnerRoleVi: 'Bạn học mới chuyển tới',
    partnerRoleEn: 'New transfer classmate',
    starterPromptEn:
      'Hi! Today is my first day at this school. What subjects or after-school clubs do you enjoy?',
    starterTranslationVi:
      'Chào bạn! Hôm nay là ngày đầu tiên mình học ở trường này. Bạn thích môn học hay câu lạc bộ nào nhất?',
    suggestedStarters: [
      'Welcome! I really enjoy science and our English reading club.',
      'Would you like to sit together during lunch break?',
      'Our library has great bilingual books if you like reading.',
    ],
  },
  {
    id: 'science-fair',
    ageBands: ['12-14', '15-18'],
    cefrHint: 'CEFR B1',
    titleVi: 'Thuyết Trình Dự Án Hội Chợ Khoa Học',
    titleEn: 'Presenting at the School Science Fair',
    summaryVi: 'Giải thích ý tưởng bảo vệ môi trường và trả lời câu hỏi từ giám khảo.',
    summaryEn: 'Explain an eco-friendly student project and answer judge questions clearly.',
    partnerRoleVi: 'Giám khảo Hội chợ Khoa học',
    partnerRoleEn: 'Science Fair Judge',
    starterPromptEn:
      'Your poster looks fascinating! Could you explain the main problem your project tries to solve?',
    starterTranslationVi:
      'Áp phích dự án của bạn rất ấn tượng! Bạn có thể giải thích vấn đề chính mà dự án muốn giải quyết không?',
    suggestedStarters: [
      'Our project explores how rainwater harvesting helps school gardens.',
      'We tested three sustainable ways to reduce plastic bottles at school.',
      'From our experiment, we noticed a clear drop in daily waste.',
    ],
  },
  {
    id: 'travel-directions',
    ageBands: ['12-14', '15-18'],
    cefrHint: 'CEFR B1',
    titleVi: 'Hỏi Đường & Mua Vé Bảo Tàng Lịch Sử',
    titleEn: 'Asking for Directions & Museum Tickets',
    summaryVi: 'Giao tiếp thực tế khi đi tham quan bảo tàng ở nước ngoài và hỏi giờ mở cửa.',
    summaryEn: 'Navigate a natural history museum visit, student tickets, and audio guides.',
    partnerRoleVi: 'Nhân viên quầy hướng dẫn bảo tàng',
    partnerRoleEn: 'Museum information desk guide',
    starterPromptEn:
      'Good morning and welcome to the Natural History Museum! How can I help you plan your visit?',
    starterTranslationVi:
      'Chào buổi sáng và chào mừng bạn đến Bảo tàng Lịch sử Tự nhiên! Tôi có thể giúp gì cho chuyến tham quan của bạn?',
    suggestedStarters: [
      'Excuse me, is there a student discount for the main exhibition?',
      'Which gallery should we visit first if we only have one hour?',
      'Could you tell me where to pick up an English audio guide?',
    ],
  },
  {
    id: 'debate-club',
    ageBands: ['15-18'],
    cefrHint: 'CEFR B2',
    titleVi: 'Câu Lạc Bộ Tranh Biện Học Thuật',
    titleEn: 'Academic Debate Club Discussion',
    summaryVi: 'Trình bày quan điểm sắc bén và dẫn chứng về đọc sách song ngữ & cân bằng công nghệ.',
    summaryEn: 'Practice structured arguments and nuanced rebuttals on bilingual reading & tech balance.',
    partnerRoleVi: 'Điều phối viên CLB Tranh biện',
    partnerRoleEn: 'Debate Club Moderator',
    starterPromptEn:
      'Today’s motion is: "Bilingual reading builds stronger critical thinking than single-language study." What is your opening perspective?',
    starterTranslationVi:
      'Chủ đề hôm nay là: "Đọc song ngữ rèn tư duy phản biện tốt hơn học đơn ngữ." Góc nhìn mở đầu của bạn là gì?',
    suggestedStarters: [
      'From my perspective, comparing two languages sharpens attention to nuance.',
      'While single-language immersion is fast, bilingual synthesis deepens comprehension.',
      'Empirical studies suggest multilingual students adapt well to complex texts.',
    ],
  },
];

export function isAgeBandEligibleForRoleplay(ageBand: string): boolean {
  return ALLOWED_ROLEPLAY_AGE_BANDS.has(ageBand);
}

export function getRoleplayScenarioById(
  id: string
): RoleplayScenarioInfo | undefined {
  return ROLEPLAY_SCENARIOS.find((s) => s.id === (id as RoleplayScenarioId));
}

export function listRoleplayScenariosForAgeBand(
  ageBand?: string
): RoleplayScenarioInfo[] {
  if (!ageBand) return ROLEPLAY_SCENARIOS;
  const matched = ROLEPLAY_SCENARIOS.filter((s) => s.ageBands.includes(ageBand));
  return matched.length > 0 ? matched : ROLEPLAY_SCENARIOS;
}
