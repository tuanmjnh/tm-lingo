export type LegalDocType = 'privacy' | 'terms';

export interface LegalHighlight {
  title: string;
  description: string;
}

export interface LegalSection {
  id: string;
  number: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    tone: 'info' | 'warning' | 'success';
    title: string;
    body: string;
  };
}

export interface LegalDocumentContent {
  doc: LegalDocType;
  badge: string;
  title: string;
  subtitle: string;
  effectiveDateLabel: string;
  effectiveDateValue: string;
  appliesToLabel: string;
  appliesToTags: string[];
  highlightsHeading: string;
  highlights: LegalHighlight[];
  tocTitle: string;
  companionPrompt: string;
  companionCta: string;
  sections: LegalSection[];
}

export interface LegalUiCopy {
  backToApp: string;
  backToAdmin: string;
  privacyTab: string;
  termsTab: string;
  languageLabel: string;
  homeLink: string;
  adminLink: string;
  footerTagline: string;
}

export const LEGAL_UI_COPY: Record<'vi' | 'en', LegalUiCopy> = {
  vi: {
    backToApp: 'Quay lại ứng dụng',
    backToAdmin: 'Quay lại Cổng quản trị',
    privacyTab: 'Chính sách bảo mật',
    termsTab: 'Điều khoản sử dụng',
    languageLabel: 'Ngôn ngữ',
    homeLink: 'Trang chủ',
    adminLink: 'Cổng quản trị',
    footerTagline:
      'TM-Lingo · Nền tảng học đa ngôn ngữ theo lộ trình (Mầm non – Lớp 12)',
  },
  en: {
    backToApp: 'Back to App',
    backToAdmin: 'Back to Admin Portal',
    privacyTab: 'Privacy Policy',
    termsTab: 'Terms of Service',
    languageLabel: 'Language',
    homeLink: 'Home',
    adminLink: 'Admin Portal',
    footerTagline:
      'TM-Lingo · Multilingual Learning Platform (Pre-K – Grade 12)',
  },
};

export const LEGAL_DOCUMENTS: Record<
  'vi' | 'en',
  Record<LegalDocType, LegalDocumentContent>
> = {
  vi: {
    privacy: {
      doc: 'privacy',
      badge: 'Bảo mật & Quyền riêng tư',
      title: 'Chính sách bảo mật TM-Lingo',
      subtitle:
        'Giải thích minh bạch cách TM-Lingo thu thập, sử dụng, lưu trữ và bảo vệ thông tin của gia đình, học viên từ Mầm non đến Lớp 12 và đội ngũ quản trị viên.',
      effectiveDateLabel: 'Cập nhật lần cuối',
      effectiveDateValue: 'Tháng 12, 2026',
      appliesToLabel: 'Áp dụng cho',
      appliesToTags: [
        'Ứng dụng người dùng & Gia đình',
        'Đăng nhập & Đăng ký',
        'Cổng Quản trị & Giáo viên',
      ],
      highlightsHeading: 'Cam kết cốt lõi',
      highlights: [
        {
          title: 'Ưu tiên an toàn cho trẻ em',
          description:
            'Không chạy quảng cáo theo dõi hành vi, không bán dữ liệu học viên cho bên thứ ba.',
        },
        {
          title: 'Hỗ trợ AI xử lý tại chỗ trên thiết bị',
          description:
            'Khi dùng Chrome Built-in AI (Gemini Nano), văn bản luyện tập được xử lý trực tiếp trên trình duyệt của bạn.',
        },
        {
          title: 'Tách biệt hoàn toàn phiên người dùng & quản trị',
          description:
            'Tài khoản phụ huynh/học viên (Firebase Auth) và tài khoản nhân sự (TM-Hub IAM) dùng luồng xác thực độc lập.',
        },
      ],
      tocTitle: 'Mục lục nhanh',
      companionPrompt: 'Bạn cũng nên xem quy định sử dụng dịch vụ và quyền sở hữu nội dung.',
      companionCta: 'Xem Điều khoản sử dụng',
      sections: [
        {
          id: 'scope',
          number: '01',
          title: 'Phạm vi áp dụng',
          paragraphs: [
            'Chính sách bảo mật này áp dụng cho toàn bộ ứng dụng web và PWA của TM-Lingo, bao gồm khu vực học tập dành cho học viên (từ Mầm non 3–5 tuổi đến THPT Lớp 12), khu vực Phụ huynh, các trang đăng nhập/đăng ký tài khoản và Cổng Quản trị & Giáo viên.',
            'Khi tạo tài khoản, đăng nhập hoặc tiếp tục sử dụng dịch vụ, phụ huynh, học viên (đủ độ tuổi tự quản lý) và nhân sự quản trị xác nhận đã đọc và hiểu các thực hành xử lý dữ liệu được mô tả trong tài liệu này.',
          ],
        },
        {
          id: 'data-collected',
          number: '02',
          title: 'Dữ liệu chúng tôi thu thập',
          paragraphs: [
            'TM-Lingo chỉ thu thập các thông tin thực sự cần thiết để cá nhân hóa lộ trình học tập, đồng bộ tiến độ giữa các thiết bị và vận hành hệ thống an toàn:',
          ],
          bullets: [
            'Thông tin tài khoản người dùng: Địa chỉ email, tên hiển thị và mã định danh người dùng khi bạn đăng ký bằng Email/Mật khẩu hoặc Đăng nhập với Google thông qua Firebase Authentication.',
            'Hồ sơ học viên & tiến độ học tập: Biệt danh/tên học viên, nhóm độ tuổi (3–5, 6–11, 12–18), lớp học, ngôn ngữ đang học, lịch sử hoàn thành bài học, từ vựng cần ôn tập, điểm trò chơi, nhãn dán thưởng và mục tiêu học mỗi ngày.',
            'Tùy chọn thiết bị & ngoại tuyến: Giao diện sáng/tối, màu nhấn, ngôn ngữ hiển thị, tốc độ giọng đọc, hàng đợi đồng bộ ngoại tuyến (PWA offline queue) lưu cục bộ trên trình duyệt.',
            'Thông tin tài khoản nhân sự & kiểm toán (Cổng quản trị): Tài khoản nhân sự được cấp phép qua TM-Hub IAM, vai trò phân quyền (RBAC) và nhật ký thao tác hệ thống (audit logs) như xuất bản bài học, tải học liệu hoặc thay đổi cấu hình nhà cung cấp.',
          ],
        },
        {
          id: 'children-privacy',
          number: '03',
          title: 'Bảo vệ quyền riêng tư trẻ em & Kiểm soát phụ huynh',
          paragraphs: [
            'Bảo vệ trẻ nhỏ là nguyên tắc thiết kế hàng đầu tại TM-Lingo. Trẻ em dưới 12 tuổi không tự tạo tài khoản độc lập mà sử dụng hồ sơ con nằm dưới tài khoản gia đình do phụ huynh hoặc người giám hộ hợp pháp quản lý.',
            'Khu vực cài đặt nhạy cảm của phụ huynh được bảo vệ bằng Cổng xác nhận phụ huynh (Parental Gate). Đối với học sinh THCS & THPT (12–18 tuổi) sử dụng tài khoản độc lập, phụ huynh có thể liên kết ở chế độ quan sát tiến độ chỉ đọc (read-only) khi có mã liên kết hợp lệ.',
          ],
          bullets: [
            'Không hiển thị quảng cáo bên thứ ba và không xây dựng hồ sơ quảng cáo hành vi từ hoạt động của trẻ em.',
            'Mọi bài học, truyện kể và hình ảnh dành cho nhóm Mầm non (3–5 tuổi) đều phải vượt qua bước kiểm duyệt an toàn nội dung (Safety Review) trong CMS trước khi xuất bản.',
            'Phụ huynh có thể xem, chỉnh sửa hoặc xóa vĩnh viễn từng hồ sơ học viên con bất kỳ lúc nào trong bảng điều khiển Phụ huynh.',
          ],
          callout: {
            tone: 'success',
            title: 'Cam kết dữ liệu gia đình',
            body: 'TM-Lingo không bao giờ bán, cho thuê hoặc trao đổi thông tin cá nhân của phụ huynh hay trẻ em với các mạng quảng cáo hoặc môi giới dữ liệu.',
          },
        },
        {
          id: 'ai-processing',
          number: '04',
          title: 'Xử lý AI trên thiết bị & AI đám mây',
          paragraphs: [
            'TM-Lingo cung cấp các tính năng hỗ trợ học ngôn ngữ bằng AI như giải thích từ vựng, hội thoại nhập vai, góp ý luyện viết và giọng đọc phát âm (TTS). Hệ thống hỗ trợ hai phương thức xử lý:',
          ],
          bullets: [
            'AI chạy cục bộ trên thiết bị (Chrome Built-in AI / Gemini Nano): Khi trình duyệt và thiết bị đáp ứng yêu cầu phần cứng, các tác vụ dịch thuật, nhận diện ngôn ngữ, tóm tắt, viết/chỉnh sửa câu và kiểm tra ngữ pháp có thể chạy hoàn toàn cục bộ trên máy của bạn mà không gửi nội dung bài tập lên máy chủ bên ngoài.',
            'AI đám mây & dịch vụ giọng đọc (TTS): Khi thiết bị không hỗ trợ AI cục bộ hoặc khi dùng các tính năng đám mây do quản trị viên cấu hình, hệ thống chỉ gửi đoạn văn bản/ngữ cảnh học tập cần thiết qua máy chủ trung gian của TM-Lingo — không gửi kèm email cá nhân hay thông tin định danh của trẻ.',
            'Bảo vệ khóa API: Mọi khóa API của nhà cung cấp AI hoặc kho lưu trữ đều được mã hóa trên máy chủ và không bao giờ lộ ra trình duyệt người dùng.',
          ],
        },
        {
          id: 'storage-security',
          number: '05',
          title: 'Lưu trữ, bảo mật & chế độ ngoại tuyến',
          paragraphs: [
            'Dữ liệu được phân tách rõ ràng theo miền nghiệp vụ để tối ưu độ tin cậy và giảm thiểu bề mặt rủi ro:',
          ],
          bullets: [
            'Dữ liệu gia đình và tiến độ học viên được đồng bộ an toàn qua Firebase Firestore với quy tắc phân quyền nghiêm ngặt theo từng tài khoản sở hữu.',
            'Nội dung chương trình học (CMS), thư viện học liệu, cấu hình ngôn ngữ và nhật ký quản trị được lưu trong cơ sở dữ liệu máy chủ (MongoDB) và kho lưu trữ học liệu chuyên biệt.',
            'Kết nối truyền tải được mã hóa bằng HTTPS/TLS. Phiên làm việc của người dùng phổ thông và phiên nhân sự quản trị được tách biệt hoàn toàn để ngăn leo thang đặc quyền.',
            'Khi mất mạng, tiến độ học được lưu tạm trong bộ nhớ trình duyệt (localStorage / offline queue) và tự động đồng bộ lại khi thiết bị trực tuyến.',
          ],
        },
        {
          id: 'user-rights',
          number: '06',
          title: 'Quyền của người dùng, phụ huynh & xóa dữ liệu',
          paragraphs: [
            'Phụ huynh và người dùng luôn giữ quyền kiểm soát đối với dữ liệu của mình trên TM-Lingo:',
          ],
          bullets: [
            'Quyền truy cập & chỉnh sửa: Cập nhật tên hiển thị, độ tuổi, mục tiêu học tập và tùy chọn ngôn ngữ trực tiếp trong ứng dụng.',
            'Quyền xóa hồ sơ & tài khoản: Xóa riêng lẻ hồ sơ học viên con trong khu vực Phụ huynh hoặc yêu cầu xóa toàn bộ dữ liệu tài khoản và lịch sử học tập.',
            'Quyền thu hồi kết nối Google: Bạn có thể đăng xuất hoặc thu hồi quyền truy cập của TM-Lingo bất cứ lúc nào từ cài đặt tài khoản Google của mình.',
            'Quyền xóa dữ liệu cục bộ: Bạn có thể xóa bộ nhớ đệm trình duyệt/PWA để gỡ toàn bộ dữ liệu ngoại tuyến và tùy chọn giao diện lưu trên thiết bị.',
          ],
        },
        {
          id: 'admin-privacy',
          number: '07',
          title: 'Quyền riêng tư dành cho Cổng Quản trị & Nhân sự',
          paragraphs: [
            'Cổng Quản trị & Giáo viên chỉ dành cho nhân sự được ủy quyền. Để đảm bảo tính minh bạch và an toàn vận hành cho hệ thống giáo dục, mọi thao tác nhạy cảm trên Cổng quản trị (tạo/chỉnh sửa bài học, phê duyệt nội dung trẻ em, quản lý tệp học liệu, cấu hình nhà cung cấp AI/lưu trữ) đều được ghi nhận kèm mã định danh nhân sự và dấu thời gian trong Nhật ký kiểm toán (Audit Logs).',
            'Nhân sự quản trị không được phép trích xuất, chia sẻ hoặc sử dụng dữ liệu người dùng ngoài phạm vi hỗ trợ kỹ thuật và kiểm duyệt học thuật đã được phân công.',
          ],
        },
        {
          id: 'updates-contact',
          number: '08',
          title: 'Thay đổi chính sách & Liên hệ',
          paragraphs: [
            'Chúng tôi có thể cập nhật Chính sách bảo mật theo định kỳ để phản ánh các tính năng mới, cải tiến bảo mật hoặc yêu cầu pháp lý. Khi có thay đổi quan trọng, TM-Lingo sẽ cập nhật ngày hiệu lực ở đầu trang và thông báo rõ ràng trong ứng dụng.',
            'Nếu phụ huynh, học viên hoặc nhà trường có câu hỏi về quyền riêng tư hoặc cần yêu cầu xóa dữ liệu, vui lòng liên hệ quản trị viên hệ thống TM-Lingo qua kênh hỗ trợ chính thức của đơn vị vận hành.',
          ],
        },
      ],
    },
    terms: {
      doc: 'terms',
      badge: 'Quy định sử dụng dịch vụ',
      title: 'Điều khoản sử dụng TM-Lingo',
      subtitle:
        'Quy định quyền, trách nhiệm và quy tắc sử dụng an toàn đối với phụ huynh, học viên và đội ngũ quản trị viên khi truy cập nền tảng học đa ngôn ngữ TM-Lingo.',
      effectiveDateLabel: 'Hiệu lực từ',
      effectiveDateValue: 'Tháng 12, 2026',
      appliesToLabel: 'Áp dụng cho',
      appliesToTags: [
        'Phụ huynh & Học viên',
        'Đăng nhập & Tài khoản',
        'Nhân sự Quản trị CMS',
      ],
      highlightsHeading: 'Điểm chính cần biết',
      highlights: [
        {
          title: 'Phù hợp theo từng độ tuổi (3–18)',
          description:
            'Phụ huynh quản lý hồ sơ cho trẻ dưới 12 tuổi; học sinh 12–18 tuổi có thể tự học và liên kết báo cáo với gia đình.',
        },
        {
          title: 'Sử dụng cho mục đích giáo dục',
          description:
            'Nội dung bài học, truyện kể và âm thanh được cấp quyền sử dụng cho việc học tập cá nhân và gia đình.',
        },
        {
          title: 'Kỷ luật vận hành Cổng quản trị',
          description:
            'Nhân sự tuân thủ phân quyền RBAC, quy trình duyệt an toàn nội dung trẻ em và bảo mật khóa tích hợp.',
        },
      ],
      tocTitle: 'Mục lục nhanh',
      companionPrompt: 'Tìm hiểu chi tiết cách chúng tôi bảo vệ dữ liệu gia đình và học viên.',
      companionCta: 'Xem Chính sách bảo mật',
      sections: [
        {
          id: 'acceptance',
          number: '01',
          title: 'Chấp nhận điều khoản',
          paragraphs: [
            'Bằng việc truy cập, đăng ký tài khoản, đăng nhập hoặc sử dụng bất kỳ tính năng nào của TM-Lingo (bao gồm ứng dụng học tập, khu vực phụ huynh và Cổng quản trị), bạn đồng ý tuân thủ các Điều khoản sử dụng này cùng Chính sách bảo mật đi kèm.',
            'Nếu bạn không đồng ý với bất kỳ nội dung nào của điều khoản, vui lòng ngừng sử dụng dịch vụ và không tạo tài khoản trên nền tảng.',
          ],
        },
        {
          id: 'accounts-roles',
          number: '02',
          title: 'Tài khoản gia đình, học viên & trách nhiệm bảo mật',
          paragraphs: [
            'TM-Lingo cung cấp mô hình tài khoản phân tách rõ ràng theo nhóm người dùng để đảm bảo trải nghiệm an toàn:',
          ],
          bullets: [
            'Tài khoản Phụ huynh & Gia đình: Phụ huynh hoặc người giám hộ hợp pháp tạo tài khoản để quản lý hồ sơ học tập cho trẻ từ 3 đến 11 tuổi, thiết lập giới hạn thời lượng và giám sát tiến độ.',
            'Tài khoản Học sinh độc lập (12–18 tuổi): Học sinh THCS và THPT có thể tự học theo lộ trình nâng cao và chủ động chia sẻ mã liên kết quan sát chỉ đọc cho phụ huynh.',
            'Trách nhiệm bảo mật mật khẩu: Bạn có trách nhiệm giữ bí mật thông tin đăng nhập (email, mật khẩu hoặc phiên Google) và thông báo ngay khi nghi ngờ có truy cập trái phép.',
          ],
        },
        {
          id: 'intellectual-property',
          number: '03',
          title: 'Nội dung học tập & quyền sở hữu trí tuệ',
          paragraphs: [
            'Toàn bộ bài học, gói từ vựng, truyện tương tác, sách nói, hình minh họa, giao diện, mã nguồn và tài nguyên biên soạn trên TM-Lingo thuộc quyền sở hữu của đơn vị vận hành TM-Lingo hoặc các đối tác cấp phép hợp pháp.',
            'Chúng tôi cấp cho bạn quyền sử dụng có giới hạn, không độc quyền và không thể chuyển nhượng để học tập cho mục đích cá nhân, gia đình hoặc giảng dạy trong phạm vi được cấp phép. Bạn không được sao chép hàng loạt, trích xuất tự động (scraping), phân phối lại hoặc thương mại hóa nội dung khi chưa có chấp thuận bằng văn bản.',
          ],
        },
        {
          id: 'ai-and-offline',
          number: '04',
          title: 'Tính năng AI hỗ trợ học tập, giọng đọc & ngoại tuyến',
          paragraphs: [
            'Các công cụ AI (bao gồm Chrome Built-in AI / Gemini Nano cục bộ và các mô hình AI đám mây), hệ thống phát âm (TTS) và phản hồi luyện viết được thiết kế như trợ lý hỗ trợ học tập bổ trợ.',
          ],
          bullets: [
            'Nội dung sinh bởi AI có thể đôi lúc chưa hoàn hảo về ngữ cảnh; phụ huynh và học viên nên sử dụng kết hợp với giáo trình chính thức đã được kiểm duyệt.',
            'Khả năng sử dụng Chrome Built-in AI phụ thuộc vào phiên bản trình duyệt Chrome, phần cứng và dung lượng trống trên thiết bị của người dùng.',
            'Chế độ ngoại tuyến (PWA) cho phép tiếp tục trải nghiệm một phần nội dung đã lưu đệm; dữ liệu tiến độ sẽ được đồng bộ lên máy chủ khi thiết bị kết nối lại Internet.',
          ],
        },
        {
          id: 'acceptable-use',
          number: '05',
          title: 'Quy tắc ứng xử & hành vi bị cấm',
          paragraphs: [
            'Để giữ môi trường học tập lành mạnh, an toàn cho trẻ em và ổn định cho mọi gia đình, người dùng cam kết không thực hiện các hành vi sau:',
          ],
          bullets: [
            'Cố tình vượt qua Cổng phụ huynh (Parental Gate), cơ chế phân quyền (RBAC), giới hạn tần suất (rate limit) hoặc các biện pháp bảo mật của hệ thống.',
            'Nhập nội dung độc hại, phản cảm, vi phạm pháp luật hoặc cố tình thao túng lời nhắc AI (prompt injection) để tạo nội dung không phù hợp với trẻ em.',
            'Tải lên tệp chứa mã độc, tệp sai định dạng cho phép hoặc tài liệu vi phạm bản quyền của bên thứ ba.',
            'Can thiệp trái phép vào máy chủ, API quản trị, khóa tích hợp hoặc dữ liệu của tài khoản khác.',
          ],
        },
        {
          id: 'admin-terms',
          number: '06',
          title: 'Điều khoản dành riêng cho Cổng Quản trị & Giáo viên',
          paragraphs: [
            'Việc truy cập Cổng Quản trị (/admin) chỉ dành cho nhân sự, giáo viên và kiểm duyệt viên được cấp quyền chính thức thông qua hệ thống xác thực nhân sự (TM-Hub IAM).',
          ],
          bullets: [
            'Phân tách tuyệt đối: Nhân sự không dùng chung tài khoản quản trị cho mục đích cá nhân và phải đăng xuất khi rời khỏi thiết bị dùng chung.',
            'Quy trình kiểm duyệt an toàn trẻ em: Không xuất bản nội dung dành cho lứa tuổi Mầm non (3–5) khi chưa hoàn tất quy trình kiểm tra an toàn nội dung (Safety Review).',
            'Quản lý nhà cung cấp & học liệu: Quản trị viên chịu trách nhiệm về tính hợp pháp của khóa API AI, cấu hình kho lưu trữ và bản quyền hình ảnh/âm thanh/tài liệu tải lên thư viện CMS.',
            'Ghi nhận kiểm toán: Mọi thay đổi cấu hình và thao tác xuất bản đều được ghi lại trong nhật ký hệ thống nhằm phục vụ kiểm tra chất lượng và an ninh.',
          ],
          callout: {
            tone: 'info',
            title: 'Trách nhiệm tuân thủ của nhân sự',
            body: 'Mọi vi phạm quy chuẩn bảo mật hoặc lạm dụng quyền truy cập Cổng quản trị có thể dẫn đến thu hồi quyền ngay lập tức và xử lý theo quy chế nội bộ.',
          },
        },
        {
          id: 'availability-liability',
          number: '07',
          title: 'Tính sẵn sàng của dịch vụ & giới hạn trách nhiệm',
          paragraphs: [
            'TM-Lingo nỗ lực duy trì hệ thống hoạt động ổn định, liên tục và an toàn. Tuy nhiên, dịch vụ có thể tạm gián đoạn để bảo trì nâng cấp hoặc do sự cố khách quan từ hạ tầng mạng, trình duyệt hay nhà cung cấp đám mây bên thứ ba.',
            'Trong phạm vi tối đa pháp luật cho phép, TM-Lingo không chịu trách nhiệm đối với các thiệt hại gián tiếp phát sinh từ việc gián đoạn kết nối, mất dữ liệu lưu cục bộ trên trình duyệt chưa kịp đồng bộ hoặc cấu hình sai từ phía nhà cung cấp bên thứ ba.',
          ],
        },
        {
          id: 'termination-changes',
          number: '08',
          title: 'Chấm dứt sử dụng, cập nhật điều khoản & Liên hệ',
          paragraphs: [
            'Bạn có thể ngừng sử dụng dịch vụ và yêu cầu xóa tài khoản bất kỳ lúc nào. Chúng tôi cũng có quyền tạm khóa hoặc chấm dứt quyền truy cập đối với các tài khoản vi phạm nghiêm trọng Điều khoản sử dụng hoặc gây rủi ro cho an toàn hệ thống và trẻ em.',
            'Điều khoản này có thể được cập nhật theo sự phát triển của sản phẩm. Việc bạn tiếp tục sử dụng TM-Lingo sau khi bản cập nhật có hiệu lực đồng nghĩa với việc chấp nhận các điều chỉnh đó.',
          ],
        },
      ],
    },
  },
  en: {
    privacy: {
      doc: 'privacy',
      badge: 'Privacy & Data Protection',
      title: 'TM-Lingo Privacy Policy',
      subtitle:
        'A clear overview of how TM-Lingo collects, processes, stores, and protects information for families, learners from Pre-K to Grade 12, and authorized administrators.',
      effectiveDateLabel: 'Last updated',
      effectiveDateValue: 'December 2026',
      appliesToLabel: 'Applies to',
      appliesToTags: [
        'Learner & Family App',
        'Sign-In & Registration',
        'Admin & Teacher Portal',
      ],
      highlightsHeading: 'Core Privacy Commitments',
      highlights: [
        {
          title: 'Child safety comes first',
          description:
            'No behavioral advertising, no cross-app tracking, and no sale of student or family data.',
        },
        {
          title: 'On-device AI support',
          description:
            'When Chrome Built-in AI (Gemini Nano) is available, practice text is processed directly on your device.',
        },
        {
          title: 'Isolated consumer & staff auth',
          description:
            'Family/learner accounts (Firebase Auth) and staff accounts (TM-Hub IAM) never share sessions.',
        },
      ],
      tocTitle: 'Quick Navigation',
      companionPrompt: 'Review our rules for service usage, accounts, and educational content.',
      companionCta: 'Read Terms of Service',
      sections: [
        {
          id: 'scope',
          number: '01',
          title: 'Scope of This Policy',
          paragraphs: [
            'This Privacy Policy applies across all TM-Lingo web and Progressive Web App (PWA) surfaces, including learner pathways (Pre-K ages 3–5 through Grade 12), the Parent Dashboard, authentication modals/forms, and the Admin & Teacher Portal.',
            'By creating an account, signing in, or continuing to use TM-Lingo, parents, eligible learners, and authorized staff acknowledge the data practices outlined below.',
          ],
        },
        {
          id: 'data-collected',
          number: '02',
          title: 'Information We Collect',
          paragraphs: [
            'TM-Lingo limits data collection to what is strictly necessary to deliver personalized multilingual learning, sync progress reliably, and keep the platform secure:',
          ],
          bullets: [
            'Account information: Email address, display name, and authentication identifier when signing up with Email/Password or Google Sign-In via Firebase Authentication.',
            'Learner profiles & progress: Nickname/display name, age band (3–5, 6–11, 12–18), grade level, learning language, completed lessons, review vocabulary, game scores, sticker rewards, and daily learning goals.',
            'Device preferences & offline state: Light/dark theme, accent color, interface language, speech rate preferences, and PWA offline sync queue stored locally in your browser.',
            'Staff & audit data (Admin Portal): Authorized staff identity via TM-Hub IAM, assigned RBAC roles, and operational audit logs (such as publishing lessons, managing media assets, or updating provider integrations).',
          ],
        },
        {
          id: 'children-privacy',
          number: '03',
          title: 'Children’s Privacy & Parental Controls',
          paragraphs: [
            'Child privacy is foundational to TM-Lingo. Learners under age 12 do not create standalone accounts; instead, parents or legal guardians manage child profiles within a family account.',
            'Sensitive parent settings are protected behind a Parental Gate. Independent teen learners (ages 12–18) may optionally link their account to a parent using a read-only observer link code.',
          ],
          bullets: [
            'Zero third-party behavioral ads and zero commercial profiling of children.',
            'All lessons, stories, and visual assets targeting Pre-K learners (ages 3–5) must pass an explicit CMS Safety Review before publication.',
            'Parents can inspect, update, or permanently delete any child learner profile at any time from the Parent Dashboard.',
          ],
          callout: {
            tone: 'success',
            title: 'Family Data Promise',
            body: 'TM-Lingo never sells, rents, or trades parent or child personal information to advertising networks or data brokers.',
          },
        },
        {
          id: 'ai-processing',
          number: '04',
          title: 'On-Device AI & Cloud AI Processing',
          paragraphs: [
            'TM-Lingo offers AI-assisted language features such as vocabulary explanations, roleplay dialogue, writing feedback, and text-to-speech (TTS). Two execution modes are supported:',
          ],
          bullets: [
            'On-Device AI (Chrome Built-in AI / Gemini Nano): On supported Chrome browsers and hardware, translation, language detection, summarization, rewriting, and grammar proofreading can run locally on your machine without transmitting prompt text to external servers.',
            'Cloud AI & TTS Providers: Where on-device AI is unavailable or cloud features are configured by administrators, TM-Lingo proxies only the required learning text through server-side routes without attaching personal child emails or account identifiers.',
            'Credential protection: All third-party AI and storage API keys are encrypted server-side and are never exposed to client browsers.',
          ],
        },
        {
          id: 'storage-security',
          number: '05',
          title: 'Storage, Security & Offline Caching',
          paragraphs: [
            'Data is segmented by domain to strengthen isolation and reliability:',
          ],
          bullets: [
            'Family accounts and learner progress sync through Firebase Firestore with strict owner-scoped security rules.',
            'CMS curriculum data, media catalogs, language configs, and audit trails are persisted in server-side MongoDB and configured media storage buckets.',
            'All network traffic uses HTTPS/TLS encryption, and consumer vs. staff authentication sessions are strictly isolated.',
            'When offline, learning checkpoints queue locally in the browser and automatically sync once connectivity returns.',
          ],
        },
        {
          id: 'user-rights',
          number: '06',
          title: 'Your Rights & Data Deletion',
          paragraphs: [
            'Parents and users retain full control over their personal information:',
          ],
          bullets: [
            'Access & correction: Update display names, learner age bands, daily goals, and language preferences directly inside the app.',
            'Deletion: Delete individual child profiles in the Parent Dashboard or request full account deletion.',
            'Revoke Google Sign-In: Sign out or revoke TM-Lingo access anytime via your Google Account security settings.',
            'Clear local data: Clearing browser/PWA storage removes locally cached offline queues and appearance preferences.',
          ],
        },
        {
          id: 'admin-privacy',
          number: '07',
          title: 'Admin Portal & Staff Accountability',
          paragraphs: [
            'The Admin & Teacher Portal is restricted to authorized staff. To safeguard educational integrity and operational security, privileged actions (content publication, child safety approvals, media uploads, provider configuration changes) are recorded with staff identifiers and timestamps in immutable Audit Logs.',
            'Staff members are prohibited from exporting, sharing, or using learner or family records outside authorized support and academic review duties.',
          ],
        },
        {
          id: 'updates-contact',
          number: '08',
          title: 'Policy Updates & Contact',
          paragraphs: [
            'We may periodically revise this Privacy Policy to reflect new capabilities, security improvements, or legal requirements. Material updates will be indicated by updating the effective date at the top of this page.',
            'For privacy inquiries, parental consent questions, or account deletion requests, please contact your TM-Lingo system administrator through the official support channel.',
          ],
        },
      ],
    },
    terms: {
      doc: 'terms',
      badge: 'Service Agreement',
      title: 'TM-Lingo Terms of Service',
      subtitle:
        'The terms, responsibilities, and safety standards governing use of TM-Lingo by parents, learners, and authorized administrators.',
      effectiveDateLabel: 'Effective date',
      effectiveDateValue: 'December 2026',
      appliesToLabel: 'Applies to',
      appliesToTags: [
        'Parents & Learners',
        'Sign-In & Accounts',
        'CMS Administration',
      ],
      highlightsHeading: 'Key Takeaways',
      highlights: [
        {
          title: 'Age-matched learning (Ages 3–18)',
          description:
            'Parents manage profiles for learners under 12; teens (12–18) can learn independently and link read-only reports.',
        },
        {
          title: 'Educational license',
          description:
            'Lessons, stories, and audio assets are licensed for personal, family, and authorized educational use.',
        },
        {
          title: 'Strict admin governance',
          description:
            'Staff must adhere to RBAC permissions, Pre-K child-safety review gates, and credential security.',
        },
      ],
      tocTitle: 'Quick Navigation',
      companionPrompt: 'Learn how we safeguard family, student, and administrator data.',
      companionCta: 'Read Privacy Policy',
      sections: [
        {
          id: 'acceptance',
          number: '01',
          title: 'Acceptance of Terms',
          paragraphs: [
            'By accessing, registering, signing in, or using any part of TM-Lingo (including the Learner App, Parent Dashboard, and Admin Portal), you agree to be bound by these Terms of Service and our Privacy Policy.',
            'If you do not agree to these terms, please discontinue use of the service.',
          ],
        },
        {
          id: 'accounts-roles',
          number: '02',
          title: 'Accounts, Family Roles & Security',
          paragraphs: [
            'TM-Lingo maintains clear account roles tailored to age and responsibility:',
          ],
          bullets: [
            'Parent & Family Accounts: Parents or legal guardians create family accounts to manage profiles for children aged 3–11, set screen-time/daily goals, and monitor progress.',
            'Independent Teen Accounts (Ages 12–18): Middle and high school learners may learn independently and optionally connect a read-only observer link for parents.',
            'Credential protection: You are responsible for keeping login credentials confidential and notifying administrators promptly of any unauthorized access.',
          ],
        },
        {
          id: 'intellectual-property',
          number: '03',
          title: 'Educational Content & Intellectual Property',
          paragraphs: [
            'All lessons, vocabulary packages, interactive stories, audiobooks, illustrations, UI designs, and curriculum assets on TM-Lingo are owned by TM-Lingo or its content licensors.',
            'You are granted a limited, non-exclusive, non-transferable license to use the content for personal, family, or authorized educational purposes. Automated scraping, bulk redistribution, or unauthorized commercial reuse is prohibited.',
          ],
        },
        {
          id: 'ai-and-offline',
          number: '04',
          title: 'AI Assistance, Speech & Offline Features',
          paragraphs: [
            'AI features (including on-device Chrome Built-in AI / Gemini Nano and cloud AI providers), speech synthesis (TTS), and writing feedback are provided as supplemental educational aids.',
          ],
          bullets: [
            'AI-generated explanations or suggestions may occasionally contain errors and should be used alongside curated lessons.',
            'On-device Chrome Built-in AI availability depends on browser version, device hardware, and local storage capacity.',
            'Offline PWA mode caches selected data locally and synchronizes progress once an internet connection is restored.',
          ],
        },
        {
          id: 'acceptable-use',
          number: '05',
          title: 'Acceptable Use & Prohibited Conduct',
          paragraphs: [
            'To maintain a safe, child-friendly learning platform, users agree not to:',
          ],
          bullets: [
            'Bypass Parental Gates, RBAC permission boundaries, rate limits, or platform security mechanisms.',
            'Submit harmful, unlawful, or abusive inputs or attempt prompt-injection attacks to generate unsafe content for minors.',
            'Upload malware, disallowed file types, or copyrighted material without authorization.',
            'Attempt unauthorized access to server infrastructure, admin APIs, encrypted keys, or other users’ accounts.',
          ],
        },
        {
          id: 'admin-terms',
          number: '06',
          title: 'Admin & Teacher Portal Responsibilities',
          paragraphs: [
            'Access to the Admin Portal (/admin) is limited to authorized educators, reviewers, and system administrators authenticated through TM-Hub IAM.',
          ],
          bullets: [
            'Strict session hygiene: Never share staff credentials or leave privileged sessions unattended on shared devices.',
            'Mandatory child-safety review: Pre-K (ages 3–5) curriculum items must complete CMS Safety Review prior to publication.',
            'Provider & media compliance: Administrators are responsible for authorized API keys, storage bucket settings, and media licensing compliance.',
            'Audit accountability: Privileged administrative operations are logged for quality assurance and security review.',
          ],
          callout: {
            tone: 'info',
            title: 'Staff Compliance Notice',
            body: 'Misuse of administrative privileges or violation of child-safety review protocols may result in immediate access revocation.',
          },
        },
        {
          id: 'availability-liability',
          number: '07',
          title: 'Service Availability & Limitation of Liability',
          paragraphs: [
            'TM-Lingo strives for high availability and reliability, though temporary downtime may occur for maintenance or due to third-party cloud, network, or browser provider outages.',
            'To the maximum extent permitted by applicable law, TM-Lingo is not liable for indirect or consequential damages arising from connectivity interruptions, unsynced local browser caches, or external provider misconfigurations.',
          ],
        },
        {
          id: 'termination-changes',
          number: '08',
          title: 'Termination, Amendments & Contact',
          paragraphs: [
            'You may stop using TM-Lingo and request account deletion at any time. We reserve the right to suspend or terminate accounts that materially breach these Terms or threaten child safety or platform integrity.',
            'We may update these Terms as the platform evolves. Continued use after updated Terms take effect constitutes acceptance of the revised Terms.',
          ],
        },
      ],
    },
  },
};
