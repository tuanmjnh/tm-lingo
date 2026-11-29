export interface UiMessages {
  nav: {
    home: string;
    learn: string;
    games: string;
    stories: string;
    audiobooks: string;
    parents: string;
    admin: string;
    startLesson: string;
    languageSwitchLabel: string;
  };
  hero: {
    greeting: string;
    subtitle: string;
    learningMeta: string;
    explanationMeta: string;
    ageBand: string;
    continueButton: string;
    openStoryButton: string;
  };
  modes: {
    heading: string;
    description: string;
    guided: string;
    flashcards: string;
    listening: string;
    game: string;
    explore: string;
    story: string;
  };
  player: {
    stepOf: string;
    listenButton: string;
    replayButton: string;
    repeatPrompt: string;
    saidItButton: string;
    saidItDone: string;
    nextButton: string;
    previousButton: string;
    finishButton: string;
    restartButton: string;
    greatJob: string;
    tryAgain: string;
    lessonCompleteTitle: string;
    lessonCompleteBody: string;
    showExplanation: string;
    hideExplanation: string;
    matchWordPrompt: string;
    matchPicPrompt: string;
    matchedCount: string;
    checkpointSaved: string;
  };
  games: {
    heading: string;
    description: string;
    pageTitle: string;
    pageSubtitle: string;
    packageLabel: string;
    loadError: string;
    retry: string;
    backToGames: string;
    play: string;
    playAgain: string;
    listen: string;
    memoryTitle: string;
    memoryDesc: string;
    spellTitle: string;
    spellDesc: string;
    sprintTitle: string;
    sprintDesc: string;
    spellPrompt: string;
    spellHint: string;
    spellCorrect: string;
    spellWrong: string;
    wordsDone: string;
    clear: string;
    score: string;
    timeLeft: string;
    combo: string;
    correctAnswers: string;
    sprintPrompt: string;
    sprintOverTitle: string;
    sprintOverBody: string;
    listenTitle: string;
    listenDesc: string;
    listenPrompt: string;
    listenOverTitle: string;
    listenOverBody: string;
    guessTitle: string;
    guessDesc: string;
    guessPrompt: string;
    guessLives: string;
    guessCorrect: string;
    guessWrong: string;
    guessSolved: string;
    guessMissed: string;
    guessOverTitle: string;
    guessOverBody: string;
    needMoreWords: string;
    greatRound: string;
  };
  story: {
    heading: string;
    narrationLanguage: string;
    voiceSelect: string;
    speedLabel: string;
    captionsToggle: string;
    translationToggle: string;
    playSegment: string;
    stopAudio: string;
    previousPage: string;
    nextPage: string;
    pageOf: string;
    positionSaved: string;
    noVoiceAvailable: string;
  };
  parent: {
    heading: string;
    subtitle: string;
    profilesHeading: string;
    addLearner: string;
    nicknameLabel: string;
    ageLabel: string;
    createButton: string;
    cancelButton: string;
    languageHeading: string;
    languageNote: string;
    interfaceLocale: string;
    learningLocale: string;
    explanationLocale: string;
    narrationLocale: string;
    accessibilityHeading: string;
    reducedMotion: string;
    dailyLimit: string;
    storyDailyLimit: string;
    minutesUnit: string;
    progressHeading: string;
    noProgressYet: string;
    completedLabel: string;
    inProgressLabel: string;
    registryHeading: string;
    statusReady: string;
    statusPlanned: string;
    savedNotice: string;
    accountHeading: string;
    accountGuestNote: string;
    accountSignedInNote: string;
    emailLabel: string;
    passwordLabel: string;
    displayNameLabel: string;
    signInTab: string;
    signUpTab: string;
    signInButton: string;
    signUpButton: string;
    signInGoogle: string;
    orWithEmail: string;
    signOutButton: string;
    signUpCheckEmail: string;
    mediaHeading: string;
    mediaSubtitle: string;
    mediaSignInHint: string;
    mediaTitleLabel: string;
    mediaFileLabel: string;
    mediaUploadButton: string;
    mediaUploading: string;
    mediaEmpty: string;
    mediaDelete: string;
    openAdminTitle: string;
    openAdminDesc: string;
    openAdminButton: string;
    roleParent: string;
    roleTeacher: string;
    roleAdmin: string;
  };
  footer: {
    adminPortal: string;
  };
}

const VI_MESSAGES: UiMessages = {
  nav: {
    home: 'Trang chủ',
    learn: 'Học bài',
    games: 'Trò chơi',
    stories: 'Truyện kể',
    audiobooks: 'Sách nói',
    parents: 'Phụ huynh',
    admin: 'Quản trị',
    startLesson: 'Vào học ngay',
    languageSwitchLabel: 'Ngôn ngữ hiển thị',
  },
  hero: {
    greeting: 'Chào bé',
    subtitle:
      'Khám phá tiếng Anh qua âm thanh, hình ảnh vẽ tay, ghép cặp nhẹ nhàng và truyện kể ngắn dành riêng cho lứa tuổi 3–5.',
    learningMeta: 'Đang học',
    explanationMeta: 'Giải thích',
    ageBand: 'Độ tuổi 3–5',
    continueButton: 'Vào bài học ngay',
    openStoryButton: 'Mở Sách nói & Truyện dài',
  },
  modes: {
    heading: 'Chọn cách trải nghiệm cho cùng một gói bài học',
    description:
      'Một gói kiến thức duy nhất có thể học theo nhiều chế độ khác nhau mà không sao chép nội dung gốc.',
    guided: 'Có hướng dẫn',
    flashcards: 'Thẻ từ vựng',
    listening: 'Nghe & chọn',
    game: 'Ghép cặp',
    explore: 'Nghe & đọc theo',
    story: 'Đọc truyện',
  },
  player: {
    stepOf: 'Hoạt động',
    listenButton: 'Nghe phát âm',
    replayButton: 'Nghe lại',
    repeatPrompt: 'Bé nghe mẫu rồi cùng đọc to theo thật chậm và vui vẻ nhé!',
    saidItButton: 'Con đã đọc theo!',
    saidItDone: 'Tuyệt vời! Con đọc to rất hay.',
    nextButton: 'Tiếp theo',
    previousButton: 'Quay lại',
    finishButton: 'Hoàn thành',
    restartButton: 'Học lại bài này',
    greatJob: 'Đúng rồi! Bé làm tốt lắm.',
    tryAgain: 'Chưa đúng rồi, bé nghe lại và chọn thử hình khác nhé.',
    lessonCompleteTitle: 'Bé đã hoàn thành bài học hôm nay!',
    lessonCompleteBody:
      'Tuyệt vời quá! Bé đã hoàn thành tất cả các hoạt động trong gói bài học này. Phụ huynh có thể chuyển chế độ trải nghiệm hoặc mở truyện kể tiếp theo.',
    showExplanation: 'Hiện giải thích',
    hideExplanation: 'Ẩn giải thích',
    matchWordPrompt: '1. Chọn một từ',
    matchPicPrompt: '2. Chọn bức tranh tương ứng',
    matchedCount: 'Đã ghép đúng',
    checkpointSaved: 'Đã lưu tiến độ',
  },
  games: {
    heading: 'Trò chơi ôn tập từ vựng',
    pageTitle: 'Khu trò chơi từ vựng',
    pageSubtitle:
      'Chọn bộ từ đang học rồi chơi các trò khác nhau để ghi nhớ từ vựng một cách tự nhiên.',
    packageLabel: 'Bộ từ vựng đang chơi',
    loadError: 'Không tải được từ vựng cho trò chơi.',
    retry: 'Thử lại',
    description:
      'Chọn một trò chơi ngắn để ôn lại từ vựng của bài học. Chơi bao nhiêu lần cũng được, không tính điểm áp lực.',
    backToGames: 'Chọn trò khác',
    play: 'Chơi ngay',
    playAgain: 'Chơi lại',
    listen: 'Nghe phát âm',
    memoryTitle: 'Lật thẻ ghi nhớ',
    memoryDesc: 'Lật hai thẻ để ghép hình minh họa với từ tương ứng.',
    spellTitle: 'Xếp chữ vui vẻ',
    spellDesc: 'Chạm các chữ cái theo đúng thứ tự để viết thành từ.',
    sprintTitle: 'Nghe nhanh đoán hình',
    sprintDesc: 'Nghe từ rồi chọn thật nhanh bức tranh đúng trong 45 giây.',
    spellPrompt: 'Xếp các chữ cái thành từ đúng',
    spellHint: 'Gợi ý nghĩa',
    spellCorrect: 'Đúng rồi! Bé viết đúng từ.',
    spellWrong: 'Chưa đúng, mình thử lại nhé!',
    wordsDone: 'Từ đã xếp',
    clear: 'Xoá hết',
    score: 'Điểm',
    timeLeft: 'Còn lại',
    combo: 'Chuỗi đúng',
    correctAnswers: 'Số câu đúng',
    sprintPrompt: 'Nghe và chọn bức tranh đúng',
    sprintOverTitle: 'Hết giờ rồi!',
    sprintOverBody: 'Bé đã chơi rất giỏi. Thử lại để phá kỷ lục nhé!',
    listenTitle: 'Nghe và chọn từ',
    listenDesc: 'Nghe phát âm rồi chọn đúng từ vừa nghe trong 4 lựa chọn.',
    listenPrompt: 'Nghe thật kỹ rồi chọn từ đúng',
    listenOverTitle: 'Hoàn thành lượt nghe!',
    listenOverBody: 'Bé đã luyện tai rất tốt. Chơi lại để nhớ thêm từ mới nhé!',
    guessTitle: 'Đoán từ bí ẩn',
    guessDesc: 'Nhìn hình và nghĩa, đoán chữ cái để mở khóa từ bí ẩn.',
    guessPrompt: 'Chạm chữ cái để đoán từ',
    guessLives: 'Lượt đoán',
    guessCorrect: 'Bé đoán đúng rồi!',
    guessWrong: 'Hết lượt rồi, đáp án là',
    guessSolved: 'Từ đoán được',
    guessMissed: 'Từ bỏ lỡ',
    guessOverTitle: 'Xong vòng đoán từ!',
    guessOverBody: 'Mỗi lần chơi bé sẽ nhớ mặt chữ tốt hơn. Thử vòng mới nhé!',
    needMoreWords: 'Bài học cần ít nhất 2 từ vựng để chơi trò này.',
    greatRound: 'Tuyệt vời! Bé đã hoàn thành trò chơi.',
  },
  story: {
    heading: 'Thư viện Sách nói & Truyện kể',
    narrationLanguage: 'Ngôn ngữ đọc truyện',
    voiceSelect: 'Giọng đọc khả dụng',
    speedLabel: 'Tốc độ đọc',
    captionsToggle: 'Hiện phụ đề',
    translationToggle: 'Hiện giải thích',
    playSegment: 'Đọc đoạn này',
    stopAudio: 'Dừng đọc',
    previousPage: 'Trang trước',
    nextPage: 'Trang tiếp',
    pageOf: 'Đoạn',
    positionSaved: 'Đã ghi nhớ vị trí đọc',
    noVoiceAvailable: 'Chưa có giọng đọc cho ngôn ngữ này',
  },
  parent: {
    heading: 'Khu vực phụ huynh & cài đặt ngôn ngữ',
    subtitle:
      'Quản lý hồ sơ trẻ, tách biệt ngôn ngữ giao diện, ngôn ngữ học, ngôn ngữ giải thích và theo dõi tiến độ nhẹ nhàng không áp lực.',
    profilesHeading: 'Hồ sơ trẻ em',
    addLearner: 'Thêm hồ sơ bé',
    nicknameLabel: 'Tên gọi ở nhà (nickname)',
    ageLabel: 'Độ tuổi (3–5)',
    createButton: 'Tạo hồ sơ',
    cancelButton: 'Hủy',
    languageHeading: 'Cấu hình đa ngôn ngữ độc lập',
    languageNote:
      'Thay đổi ngôn ngữ giao diện không làm thay đổi ngôn ngữ bé đang học.',
    interfaceLocale: 'Ngôn ngữ giao diện',
    learningLocale: 'Ngôn ngữ đang học',
    explanationLocale: 'Ngôn ngữ giải thích',
    narrationLocale: 'Ngôn ngữ đọc truyện',
    accessibilityHeading: 'Trợ năng & thời lượng học',
    reducedMotion: 'Giảm chuyển động',
    dailyLimit: 'Thời lượng học bài mỗi ngày',
    storyDailyLimit: 'Thời lượng truyện kể mỗi ngày',
    minutesUnit: 'phút',
    progressHeading: 'Tiến độ học tập của bé',
    noProgressYet: 'Bé chưa hoàn thành hoạt động nào trong phiên này.',
    completedLabel: 'Đã hoàn thành',
    inProgressLabel: 'Đang học dở',
    registryHeading: 'Ngôn ngữ đang hỗ trợ',
    statusReady: 'Sẵn sàng',
    statusPlanned: 'Đang phát triển',
    savedNotice: 'Đã lưu cài đặt',
    accountHeading: 'Tài khoản phụ huynh',
    accountGuestNote:
      'Đăng nhập bằng Google hoặc email để lưu hồ sơ bé, đồng bộ tiến độ học và nhận thông báo nhắc học.',
    accountSignedInNote:
      'Đã đăng nhập · Hồ sơ và tiến độ học được đồng bộ tự động.',
    emailLabel: 'Email phụ huynh',
    passwordLabel: 'Mật khẩu (tối thiểu 6 ký tự)',
    displayNameLabel: 'Tên hiển thị',
    signInTab: 'Đăng nhập',
    signUpTab: 'Đăng ký mới',
    signInButton: 'Đăng nhập',
    signUpButton: 'Tạo tài khoản',
    signInGoogle: 'Đăng nhập nhanh bằng Google',
    orWithEmail: 'hoặc dùng email & mật khẩu',
    signOutButton: 'Đăng xuất',
    signUpCheckEmail: 'Đã tạo tài khoản phụ huynh thành công.',
    mediaHeading: 'Thư viện học liệu',
    mediaSubtitle:
      'Quản trị viên và giáo viên tải lên tranh minh họa và file thu âm giọng đọc (tối đa 10MB).',
    mediaSignInHint:
      'Chỉ tài khoản Quản trị viên hoặc Giáo viên mới có quyền quản lý học liệu.',
    mediaTitleLabel: 'Tên học liệu',
    mediaFileLabel: 'Chọn ảnh (PNG/JPG/WEBP) hoặc âm thanh (MP3/WAV/M4A)',
    mediaUploadButton: 'Tải lên',
    mediaUploading: 'Đang tải lên...',
    mediaEmpty: 'Chưa có học liệu nào được tải lên.',
    mediaDelete: 'Xóa',
    openAdminTitle: 'Quản trị hệ thống',
    openAdminDesc:
      'Quản lý bài học, truyện kể, học liệu, thông báo, ngôn ngữ và phân quyền nhân sự.',
    openAdminButton: 'Mở quản trị hệ thống',
    roleParent: 'Phụ huynh',
    roleTeacher: 'Giáo viên',
    roleAdmin: 'Quản trị viên',
  },
  footer: {
    adminPortal: 'Cổng quản trị',
  },
};

const EN_MESSAGES: UiMessages = {
  nav: {
    home: 'Home',
    learn: 'Learn',
    games: 'Games',
    stories: 'Stories',
    audiobooks: 'Audiobooks',
    parents: 'Parents',
    admin: 'Admin',
    startLesson: 'Start Lesson',
    languageSwitchLabel: 'Display language',
  },
  hero: {
    greeting: 'Hello',
    subtitle:
      'Discover English through clear voice audio, hand-painted illustrations, gentle matching, and short stories crafted for ages 3–5.',
    learningMeta: 'Learning',
    explanationMeta: 'Explanation',
    ageBand: 'Ages 3–5',
    continueButton: 'Start Learning',
    openStoryButton: 'Open Audiobooks & Stories',
  },
  modes: {
    heading: 'Choose an experience mode for this learning package',
    description:
      'A single learning package powers multiple experiences without duplicating underlying vocabulary content.',
    guided: 'Guided',
    flashcards: 'Flashcards',
    listening: 'Listening',
    game: 'Match Game',
    explore: 'Listen & Say',
    story: 'Story',
  },
  player: {
    stepOf: 'Activity',
    listenButton: 'Listen',
    replayButton: 'Replay',
    repeatPrompt: 'Listen carefully and say the word aloud together — no rush, no scores!',
    saidItButton: 'I said it aloud!',
    saidItDone: 'Awesome voice! Ready for the next word.',
    nextButton: 'Next',
    previousButton: 'Back',
    finishButton: 'Finish',
    restartButton: 'Play Again',
    greatJob: 'Wonderful! You did a great job.',
    tryAgain: 'Good try! Listen once more and tap another picture.',
    lessonCompleteTitle: 'You finished today’s lesson!',
    lessonCompleteBody:
      'Well done! You completed every activity in this learning package. Switch experience modes or open a picture story anytime.',
    showExplanation: 'Show explanation',
    hideExplanation: 'Hide explanation',
    matchWordPrompt: '1. Tap a word',
    matchPicPrompt: '2. Tap the matching picture',
    matchedCount: 'Matched',
    checkpointSaved: 'Progress saved',
  },
  games: {
    heading: 'Vocabulary mini games',
    pageTitle: 'Vocabulary playground',
    pageSubtitle:
      'Pick the word set you are learning and play different games to remember the words naturally.',
    packageLabel: 'Vocabulary set',
    loadError: 'Could not load vocabulary for the games.',
    retry: 'Retry',
    description:
      'Pick a short game to review the words from this lesson. Play as many times as you like — no pressure scoring.',
    backToGames: 'Pick another game',
    play: 'Play now',
    playAgain: 'Play again',
    listen: 'Listen',
    memoryTitle: 'Memory Match',
    memoryDesc: 'Flip two cards to match each picture with its word.',
    spellTitle: 'Word Builder',
    spellDesc: 'Tap the letters in the right order to spell the word.',
    sprintTitle: 'Picture Sprint',
    sprintDesc: 'Listen and tap the matching picture fast — 45 seconds.',
    spellPrompt: 'Build the word with the letter tiles',
    spellHint: 'Meaning hint',
    spellCorrect: 'Correct! You spelled the word.',
    spellWrong: 'Not quite — let us try again!',
    wordsDone: 'Words built',
    clear: 'Clear',
    score: 'Score',
    timeLeft: 'Time left',
    combo: 'Combo',
    correctAnswers: 'Correct',
    sprintPrompt: 'Listen and tap the right picture',
    sprintOverTitle: 'Time is up!',
    sprintOverBody: 'Great playing! Try again to beat your best score.',
    listenTitle: 'Listen & Pick',
    listenDesc: 'Hear the word, then pick the one you just heard from four options.',
    listenPrompt: 'Listen closely and tap the right word',
    listenOverTitle: 'Listening round complete!',
    listenOverBody: 'Great ears! Play again to learn even more words.',
    guessTitle: 'Mystery Word',
    guessDesc: 'Look at the picture and meaning, then guess letters to unlock the word.',
    guessPrompt: 'Tap letters to guess the word',
    guessLives: 'Guesses left',
    guessCorrect: 'You guessed it!',
    guessWrong: 'Out of guesses — the answer was',
    guessSolved: 'Words solved',
    guessMissed: 'Words missed',
    guessOverTitle: 'Word round complete!',
    guessOverBody: 'Every round makes the spelling stick. Try a new round!',
    needMoreWords: 'This lesson needs at least 2 words to play.',
    greatRound: 'Wonderful! You finished the game.',
  },
  story: {
    heading: 'Multilingual Story Reader',
    narrationLanguage: 'Narration language',
    voiceSelect: 'Available voice',
    speedLabel: 'Reading speed',
    captionsToggle: 'Show text',
    translationToggle: 'Show explanation',
    playSegment: 'Read aloud',
    stopAudio: 'Stop',
    previousPage: 'Previous',
    nextPage: 'Next',
    pageOf: 'Segment',
    positionSaved: 'Reading position saved',
    noVoiceAvailable: 'No voice available for this locale',
  },
  parent: {
    heading: 'Parent controls & language configuration',
    subtitle:
      'Manage learner profiles, configure interface, learning, explanation, and narration locales independently, and review gentle progress.',
    profilesHeading: 'Learner profiles',
    addLearner: 'Add learner',
    nicknameLabel: 'Nickname',
    ageLabel: 'Age (3–5)',
    createButton: 'Create profile',
    cancelButton: 'Cancel',
    languageHeading: 'Independent locale settings',
    languageNote:
      'Switching interface language never alters the child’s learning language.',
    interfaceLocale: 'Interface language',
    learningLocale: 'Learning language',
    explanationLocale: 'Explanation language',
    narrationLocale: 'Narration language',
    accessibilityHeading: 'Accessibility & session rhythm',
    reducedMotion: 'Reduced motion',
    dailyLimit: 'Daily lesson time limit',
    storyDailyLimit: 'Daily picture story time limit',
    minutesUnit: 'min',
    progressHeading: 'Learner progress',
    noProgressYet: 'No lesson activity saved yet for this learner.',
    completedLabel: 'Completed',
    inProgressLabel: 'In progress',
    registryHeading: 'Supported languages',
    statusReady: 'Ready',
    statusPlanned: 'Planned',
    savedNotice: 'Settings saved',
    accountHeading: 'Parent account',
    accountGuestNote:
      'Sign in with Google or email to save learner profiles, sync progress across devices, and receive study reminders.',
    accountSignedInNote:
      'Signed in · Learner profiles and progress sync automatically.',
    emailLabel: 'Parent email',
    passwordLabel: 'Password (min 6 characters)',
    displayNameLabel: 'Display name',
    signInTab: 'Sign in',
    signUpTab: 'Create account',
    signInButton: 'Sign in',
    signUpButton: 'Create account',
    signInGoogle: 'Continue with Google',
    orWithEmail: 'or use email & password',
    signOutButton: 'Sign out',
    signUpCheckEmail: 'Parent account created successfully.',
    mediaHeading: 'Learning Media Library',
    mediaSubtitle:
      'Administrators and teachers upload curriculum illustrations and narration audio (up to 10MB).',
    mediaSignInHint:
      'Only Administrator or Teacher accounts can manage system learning media.',
    mediaTitleLabel: 'Asset title',
    mediaFileLabel: 'Choose image (PNG/JPG/WEBP) or audio (MP3/WAV/M4A)',
    mediaUploadButton: 'Upload',
    mediaUploading: 'Uploading...',
    mediaEmpty: 'No custom media uploaded yet.',
    mediaDelete: 'Delete',
    openAdminTitle: 'System Administration',
    openAdminDesc:
      'Manage lessons, stories, media library, notifications, languages, and staff permissions.',
    openAdminButton: 'Open System Admin',
    roleParent: 'Parent',
    roleTeacher: 'Teacher',
    roleAdmin: 'Administrator',
  },
  footer: {
    adminPortal: 'Admin Portal',
  },
};

const MESSAGE_BUNDLES: Record<string, UiMessages> = {
  vi: VI_MESSAGES,
  en: EN_MESSAGES,
};

export function getUiMessages(interfaceLocale: string): UiMessages {
  return MESSAGE_BUNDLES[interfaceLocale] ?? VI_MESSAGES;
}
