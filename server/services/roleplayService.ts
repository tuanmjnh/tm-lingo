import type {
  RoleplayScenarioId,
  RoleplayScenarioInfo,
} from '../../packages/contracts/types';

export const ALLOWED_ROLEPLAY_AGE_BANDS = new Set([
  '6-8',
  '9-11',
  '12-14',
  '15-18',
]);

export const ROLEPLAY_SCENARIOS: RoleplayScenarioInfo[] = [
  {
    id: 'picnic-park',
    ageBands: ['6-8', '9-11'],
    cefrHint: 'CEFR A1',
    titleVi: 'Dã Ngoại & Chia Sẻ Bữa Trưa Ở Công Viên',
    titleEn: 'Sharing Lunch at the Park Picnic',
    summaryVi: 'Hỏi đáp vui vẻ về đồ ăn yêu thích, bánh sandwich, nước chanh và trò chơi ngoài trời.',
    summaryEn: 'Talk about favorite picnic foods, lemonade, and fun outdoor hobbies.',
    partnerRoleVi: 'Bạn cùng lớp thân thiện',
    partnerRoleEn: 'Friendly classmate at the picnic',
    starterPromptEn:
      'Hi! What a sunny day at the park! I brought sandwiches and cold lemonade. What food or game do you like?',
    starterTranslationVi:
      'Chào cậu! Hôm nay ở công viên nắng đẹp quá! Tớ mang bánh sandwich và nước chanh mát. Cậu thích món ăn hay trò chơi nào?',
    suggestedStarters: [
      'I like yogurt and fresh fruit for lunch!',
      'Let us play soccer after we eat.',
      'Can I have a cup of lemonade, please?',
    ],
  },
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
  {
    id: 'space-mission',
    ageBands: ['9-11', '12-14'],
    cefrHint: 'CEFR A2',
    titleVi: 'Phỏng Vấn Phi Hành Gia Tại Trạm Vũ Trụ',
    titleEn: 'Interviewing an Astronaut on the Space Station',
    summaryVi: 'Đặt câu hỏi về trọng lực, quỹ đạo hành tinh và cuộc sống trên trạm không gian.',
    summaryEn: 'Ask an astronaut about gravity, planet orbits, and daily life in space.',
    partnerRoleVi: 'Phi hành gia trên Trạm Vũ trụ',
    partnerRoleEn: 'Astronaut aboard the Space Station',
    starterPromptEn:
      'Hello from orbit! I can see blue oceans and bright clouds from our window. What would you like to ask about space?',
    starterTranslationVi:
      'Xin chào từ quỹ đạo! Tôi có thể thấy đại dương xanh và những đám mây sáng qua cửa sổ. Em muốn hỏi gì về vũ trụ nào?',
    suggestedStarters: [
      'How do you sleep when there is very little gravity?',
      'Which planet looks brightest through your telescope?',
      'How long does it take to orbit the Earth once?',
    ],
  },
  {
    id: 'hackathon-pitch',
    ageBands: ['12-14', '15-18'],
    cefrHint: 'CEFR B1',
    titleVi: 'Thuyết Trình Sản Phẩm Tại Hackathon Học Sinh',
    titleEn: 'Pitching a Prototype at the Student Hackathon',
    summaryVi: 'Giới thiệu bản mẫu ứng dụng, giải thích thuật toán và cách bảo vệ quyền riêng tư người dùng.',
    summaryEn: 'Present your prototype, explain your algorithm simply, and address user privacy.',
    partnerRoleVi: 'Cố vấn Công nghệ (Tech Mentor)',
    partnerRoleEn: 'Hackathon Tech Mentor',
    starterPromptEn:
      'Great energy at your booth! Walk me through your prototype—what problem does it solve and how do you protect user privacy?',
    starterTranslationVi:
      'Gian hàng của nhóm bạn rất sôi nổi! Hãy giới thiệu bản mẫu của bạn — nó giải quyết vấn đề gì và bảo vệ quyền riêng tư ra sao?',
    suggestedStarters: [
      'Our prototype helps students review tricky words using a simple spaced-repetition algorithm.',
      'We designed privacy controls so learner data stays protected without ads.',
      'Automation saves teachers time, while students stay in control of their goals.',
    ],
  },
  {
    id: 'climate-summit',
    ageBands: ['15-18'],
    cefrHint: 'CEFR B2–C1',
    titleVi: 'Diễn Đàn Thanh Niên Về Khí Hậu & Kinh Tế Xanh',
    titleEn: 'Youth Climate & Green Economy Summit',
    summaryVi: 'Đề xuất chính sách năng lượng tái tạo, hạ tầng xanh và phản biện bằng lập luận thuyết phục.',
    summaryEn: 'Propose renewable energy incentives, green infrastructure, and handle policy counterarguments.',
    partnerRoleVi: 'Chủ tọa Diễn đàn Khí hậu Thanh niên',
    partnerRoleEn: 'Youth Climate Summit Chair',
    starterPromptEn:
      'Welcome to the panel. Which realistic policy incentive would accelerate renewable energy adoption in growing cities most effectively?',
    starterTranslationVi:
      'Chào mừng bạn đến phiên thảo luận. Chính sách khuyến khích thực tế nào sẽ thúc đẩy năng lượng tái tạo nhanh nhất tại các đô thị đang phát triển?',
    suggestedStarters: [
      'Expanding public transit infrastructure alongside solar incentives mitigates emissions fastest.',
      'A common counterargument is upfront cost, yet long-term health and energy savings outweigh it.',
      'Protecting urban biodiversity also strengthens community resilience against heatwaves.',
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
