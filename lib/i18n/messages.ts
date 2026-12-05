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
    sentenceTitle: string;
    sentenceDesc: string;
    sentencePrompt: string;
    sentenceCorrect: string;
    sentenceWrong: string;
    sentenceCheck: string;
    sentenceHint: string;
    sentenceDone: string;
    dictationTitle: string;
    dictationDesc: string;
    dictationPrompt: string;
    dictationPlaceholder: string;
    dictationSlow: string;
    dictationCheck: string;
    dictationShowHint: string;
    dictationHideHint: string;
    dictationReveal: string;
    dictationNext: string;
    dictationWordMode: string;
    dictationSentenceMode: string;
    dictationExact: string;
    dictationAlmost: string;
    wordSearchTitle: string;
    wordSearchDesc: string;
    wordSearchPrompt: string;
    wordSearchFound: string;
    wordSearchHint: string;
    wordSearchOverTitle: string;
    wordSearchOverBody: string;
    trueFalseTitle: string;
    trueFalseDesc: string;
    trueFalsePrompt: string;
    trueFalseYes: string;
    trueFalseNo: string;
    trueFalseRight: string;
    trueFalseOverTitle: string;
    trueFalseOverBody: string;
    clozeTitle: string;
    clozeDesc: string;
    clozePrompt: string;
    clozeCorrect: string;
    clozeOverTitle: string;
    clozeOverBody: string;
    bubbleTitle: string;
    bubbleDesc: string;
    bubblePrompt: string;
    bubblePopped: string;
    bubbleCorrect: string;
    bubbleOverTitle: string;
    bubbleOverBody: string;
    crosswordTitle: string;
    crosswordDesc: string;
    crosswordPrompt: string;
    crosswordOverTitle: string;
    crosswordOverBody: string;
    mistakeTitle: string;
    mistakeDesc: string;
    mistakePrompt: string;
    mistakeStepFix: string;
    mistakeFixed: string;
    mistakeOverTitle: string;
    mistakeOverBody: string;
    connectTitle: string;
    connectDesc: string;
    connectPrompt: string;
    connectMatched: string;
    connectOverTitle: string;
    connectOverBody: string;
    catchTitle: string;
    catchDesc: string;
    catchCaught: string;
    catchOverTitle: string;
    catchOverBody: string;
    blocks3dTitle: string;
    blocks3dDesc: string;
    blocks3dOverTitle: string;
    blocks3dOverBody: string;
    fullscreenEnter: string;
    fullscreenExit: string;
    focusStage: string;
    inlineStage: string;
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
  digest: {
    parentTitle: string;
    studentTitle: string;
    range7d: string;
    range30d: string;
    metricAll: string;
    metricLessons: string;
    metricStories: string;
    metricWords: string;
    activeDays: string;
    lessonsStories: string;
    wordPractices: string;
    streakAndBadges: string;
    bestStreak: string;
    currentStreak: string;
    avgPerActiveDay: string;
    vsPrevPeriod: string;
    noChange: string;
    heatmapHeading: string;
    heatmapLess: string;
    heatmapMore: string;
    activityMix: string;
    srsRetention: string;
    srsDue: string;
    srsMastered: string;
    srsSaved: string;
    coachingTitleParent: string;
    coachingTitleStudent: string;
    copyAction: string;
    copiedAction: string;
    exportTxtAction: string;
    shareAction: string;
    printReportAction: string;
    printModalTitle: string;
    printModalDesc: string;
    printNowButton: string;
    closeButton: string;
    emptyTitle: string;
    emptyBody: string;
    recentLessonsHeading: string;
    priorityWordsHeading: string;
    noRecentLessons: string;
    noPriorityWords: string;
    reportGeneratedOn: string;
    reportPeriodLabel: string;
    reportLearnerLabel: string;
    reportLanguagesLabel: string;
    goalMetLabel: string;
    selectedDayHint: string;
    reviewNow: string;
    viewNotebook: string;
  };
  offline: {
    sectionTitle: string;
    sectionSubtitle: string;
    managePacksButton: string;
    quickClearButton: string;
    modalTitle: string;
    modalDescription: string;
    tabDownloaded: string;
    tabLessons: string;
    tabStories: string;
    storageTitle: string;
    storageQuotaUsed: string;
    storageTotalCached: string;
    storageUnknownQuota: string;
    bucketLessons: string;
    bucketStories: string;
    bucketTts: string;
    bucketRuntime: string;
    itemsUnit: string;
    packsUnit: string;
    persistActive: string;
    persistRequest: string;
    persistGranted: string;
    syncQueueSafeNote: string;
    pendingSyncLabel: string;
    includeAudioToggle: string;
    includeAudioHint: string;
    downloadPack: string;
    updatePack: string;
    downloading: string;
    downloadedBadge: string;
    removePack: string;
    clearTtsCache: string;
    clearRuntimeCache: string;
    clearAllPacks: string;
    confirmClearAllTitle: string;
    confirmClearAllDesc: string;
    confirmClearTtsTitle: string;
    confirmClearTtsDesc: string;
    confirmClearRuntimeTitle: string;
    confirmClearRuntimeDesc: string;
    confirmRemovePackTitle: string;
    confirmRemovePackDesc: string;
    confirmAction: string;
    cancelAction: string;
    closeAction: string;
    emptyDownloadedTitle: string;
    emptyDownloadedDesc: string;
    emptyLessonsTitle: string;
    emptyStoriesTitle: string;
    offlineNotice: string;
    lessonKind: string;
    storyKind: string;
    assetsCountLabel: string;
    audioClipsLabel: string;
    saveLessonOffline: string;
    savingLessonOffline: string;
    lessonOfflineSaved: string;
    refreshStats: string;
    downloadAllAction: string;
    downloadAllLessonsAction: string;
    downloadAllStoriesAction: string;
    allDownloadedLabel: string;
    stopDownloadAction: string;
    batchDownloadingTitle: string;
    batchCompletedNotice: string;
    batchStoppedNotice: string;
    batchPartialErrorNotice: string;
    searchPlaceholder: string;
    showingItemsLabel: string;
    scrollMoreHint: string;
    loadMoreAction: string;
    noSearchMatches: string;
  };
  chromeAi: {
    sectionTitle: string;
    cardTitle: string;
    cardSubtitle: string;
    checkButton: string;
    recheckButton: string;
    checkingLabel: string;
    preferTitle: string;
    preferSubtitle: string;
    readyBadge: string;
    badgeReady: string;
    badgeNeedsDownload: string;
    badgeDownloading: string;
    badgeUnsupported: string;
    downloadButton: string;
    downloadPendingButton: string;
    downloadingLabel: string;
    downloadingModelProgress: string;
    statusNeedsDownload: string;
    statusDeviceUnsupported: string;
    unavailableBadge: string;
    unsupportedBadge: string;
    clickToDownloadHint: string;
    toggleNotesLabel: string;
    hideNotesLabel: string;
    detailsButtonLabel: string;
    detailStatusLabel: string;
    detailCategoryLabel: string;
    detailSizeLabel: string;
    detailApiLabel: string;
    detailInternalModelLabel: string;
    detailPurposeLabel: string;
    detailTranslatorPairsLabel: string;
    detailParamsLabel: string;
    downloadThisModelButton: string;
    closeButton: string;
    categoryFoundation: string;
    categorySmallExpert: string;
    categorySystemReserved: string;
    systemModelsHeading: string;
    systemModelsHint: string;
    browserUnsupportedNote: string;
    downloadSuccessNotice: string;
    languagesLabel: string;
    models: {
      'language-model': { title: string; shortTitle: string; subtitle: string; note: string };
      translator: { title: string; shortTitle: string; subtitle: string; note: string };
      'language-detector': { title: string; shortTitle: string; subtitle: string; note: string };
      summarizer: { title: string; shortTitle: string; subtitle: string; note: string };
      writer: { title: string; shortTitle: string; subtitle: string; note: string };
      rewriter: { title: string; shortTitle: string; subtitle: string; note: string };
      proofreader: { title: string; shortTitle: string; subtitle: string; note: string };
    };
    systemModelNotes: {
      gemma4_cpu_model: { title: string; note: string };
    };
    errors: {
      'chrome-ai.unsupported': string;
      'chrome-ai.unavailable': string;
      'chrome-ai.needs-download': string;
      'chrome-ai.downloading': string;
      'chrome-ai.aborted': string;
      'chrome-ai.quota-exceeded': string;
      'chrome-ai.translation-failed': string;
      'chrome-ai.json-parse-failed': string;
      'chrome-ai.extension-popup-blocked': string;
      'chrome-ai.invalid-input': string;
      'chrome-ai.unknown': string;
    };
  };
  footer: {
    adminPortal: string;
    privacyPolicy: string;
    termsOfService: string;
    legalConsentPrefix: string;
    legalConsentAnd: string;
    legalConsentSuffix: string;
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
    sentenceTitle: 'Ghép câu hoàn chỉnh',
    sentenceDesc: 'Nghe câu mẫu và sắp xếp các cụm từ đúng ngữ pháp.',
    sentencePrompt: 'Chạm từng từ theo đúng thứ tự để tạo câu hoàn chỉnh',
    sentenceCorrect: 'Chính xác! Câu rất tự nhiên và đúng ngữ pháp.',
    sentenceWrong: 'Thứ tự vài từ chưa đúng — hãy kiểm tra các từ được đánh dấu nhé.',
    sentenceCheck: 'Kiểm tra câu',
    sentenceHint: 'Gợi ý từ tiếp',
    sentenceDone: 'Câu đã ghép',
    dictationTitle: 'Nghe chép chính tả',
    dictationDesc: 'Luyện nghe TTS tốc độ thường hoặc chậm rồi gõ lại chính xác từ hoặc cả câu.',
    dictationPrompt: 'Nghe âm thanh và gõ lại những gì bạn nghe được',
    dictationPlaceholder: 'Nhập từ hoặc câu bạn vừa nghe...',
    dictationSlow: 'Nghe chậm 0.7×',
    dictationCheck: 'Chấm chính tả',
    dictationShowHint: 'Xem gợi ý nghĩa & hình',
    dictationHideHint: 'Ẩn gợi ý',
    dictationReveal: 'Xem đáp án',
    dictationNext: 'Câu tiếp theo',
    dictationWordMode: 'Chép từ vựng',
    dictationSentenceMode: 'Chép cả câu',
    dictationExact: 'Chuẩn 100%! Chính tả rất tốt.',
    dictationAlmost: 'Gần đúng rồi — xem đối chiếu từng từ bên dưới nhé.',
    wordSearchTitle: 'Ô chữ săn từ',
    wordSearchDesc: 'Tìm các từ vựng ẩn theo hàng ngang, cột dọc hoặc đường chéo trên bảng chữ cái.',
    wordSearchPrompt: 'Chạm chữ cái đầu và chữ cái cuối để khoanh tròn từ vựng ẩn',
    wordSearchFound: 'Đã tìm thấy',
    wordSearchHint: 'Gợi ý',
    wordSearchOverTitle: 'Xuất sắc! Đã tìm hết ô chữ!',
    wordSearchOverBody: 'Mắt tinh và nhớ mặt chữ rất tốt. Chơi vòng mới với bảng chữ khác nhé!',
    trueFalseTitle: 'Đúng hay Sai siêu tốc',
    trueFalseDesc: 'Nhìn hình và nghe phát âm rồi chốt nhanh xem từ có khớp với hình không.',
    trueFalsePrompt: 'Hình minh họa và từ bên dưới có khớp nhau không?',
    trueFalseYes: 'Khớp đúng',
    trueFalseNo: 'Không khớp',
    trueFalseRight: 'Chuẩn xác! Phản xạ rất nhanh.',
    trueFalseOverTitle: 'Hoàn thành lượt phản xạ!',
    trueFalseOverBody: 'Bé nhận diện hình và từ ngày càng nhanh hơn. Thử lại để nối chuỗi combo dài hơn nhé!',
    clozeTitle: 'Điền từ theo ngữ cảnh',
    clozeDesc: 'Đọc và nghe câu ví dụ có chỗ trống rồi chọn từ vựng phù hợp nhất.',
    clozePrompt: 'Nghe câu mẫu và chọn từ phù hợp để điền vào chỗ trống',
    clozeCorrect: 'Đúng ngữ cảnh rồi! Câu hoàn chỉnh rất tự nhiên.',
    clozeOverTitle: 'Xong lượt điền từ ngữ cảnh!',
    clozeOverBody: 'Hiểu từ trong cả câu giúp nhớ lâu gấp nhiều lần. Thử vòng tiếp theo nhé!',
    bubbleTitle: 'Chạm bong bóng phát âm',
    bubbleDesc: 'Nghe từ được đọc to rồi chạm vỡ bong bóng mang đúng hình ảnh tương ứng.',
    bubblePrompt: 'Lắng nghe phát âm và chạm vào bong bóng đúng',
    bubblePopped: 'Bong bóng đã chạm',
    bubbleCorrect: 'Bốp! Bé nghe và chọn chuẩn lắm!',
    bubbleOverTitle: 'Chạm vỡ hết bong bóng rồi!',
    bubbleOverBody: 'Tai nghe siêu thính luôn. Chơi vòng mới để luyện thêm từ nhé!',
    crosswordTitle: 'Ô chữ chéo mini',
    crosswordDesc: 'Giải các ô chữ giao nhau theo hàng ngang và hàng dọc dựa vào nghĩa và phát âm.',
    crosswordPrompt: 'Chọn ô chữ, xem gợi ý nghĩa hoặc nghe phát âm rồi điền đủ các chữ cái',
    crosswordOverTitle: 'Tuyệt vời! Giải trọn bảng ô chữ!',
    crosswordOverBody: 'Khả năng nhớ mặt chữ và ghép vần của bạn rất vững. Thử bảng mới nhé!',
    mistakeTitle: 'Sửa lỗi sai trong câu',
    mistakeDesc: 'Đọc câu có lỗi chính tả hoặc sai từ ngữ cảnh, chạm vào từ sai và chọn cách sửa chuẩn.',
    mistakePrompt: 'Bước 1: Chạm vào từ bị sai trong câu bên dưới',
    mistakeStepFix: 'Bước 2: Chọn từ đúng để sửa lại câu cho chuẩn xác',
    mistakeFixed: 'Chính xác! Bạn đã phát hiện và sửa lỗi rất tinh.',
    mistakeOverTitle: 'Hoàn thành lượt biên tập câu!',
    mistakeOverBody: 'Kỹ năng phát hiện lỗi chính tả và ngữ cảnh đã sắc hơn nhiều. Chơi tiếp nhé!',
    connectTitle: 'Nối chữ với ảnh',
    connectDesc: 'Kéo dây phát sáng nối từ tiếng Anh ở cột trái sang đúng hình minh họa ở cột phải.',
    connectPrompt: 'Kéo dây hoặc chạm lần lượt để nối đúng cặp từ và hình ảnh',
    connectMatched: 'Cặp đã nối',
    connectOverTitle: 'Xuất sắc! Đã nối đúng toàn bộ!',
    connectOverBody: 'Phản xạ ghép mặt chữ và hình ảnh của bé rất chuẩn xác. Chơi ván mới nhé!',
    catchTitle: 'Hứng từ rơi',
    catchDesc: 'Điều khiển giỏ di chuyển hứng đúng chiếc dù mang từ vựng mục tiêu trước khi rơi mất.',
    catchCaught: 'Đã hứng',
    catchOverTitle: 'Hứng đủ mục tiêu rồi!',
    catchOverBody: 'Tay nhanh mắt tinh quá! Chơi lại để phá chuỗi combo cao hơn nhé!',
    blocks3dTitle: 'Đảo khối 3D',
    blocks3dDesc: 'Xoay hòn đảo 3D tương tác, quan sát các khối hình nổi và chạm vào khối khớp với từ phát âm.',
    blocks3dOverTitle: 'Khám phá xong Đảo khối 3D!',
    blocks3dOverBody: 'Bé quan sát không gian 3D và nghe phát âm rất tốt. Chơi vòng mới nhé!',
    fullscreenEnter: 'Toàn màn hình',
    fullscreenExit: 'Thoát toàn màn hình',
    focusStage: 'Mở rộng sân chơi',
    inlineStage: 'Thu gọn về trang',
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
  digest: {
    parentTitle: 'Báo cáo tiến độ học tập',
    studentTitle: 'Biểu đồ tự học & Sổ SRS',
    range7d: '7 ngày',
    range30d: '30 ngày',
    metricAll: 'Tổng hợp',
    metricLessons: 'Bài học',
    metricStories: 'Truyện',
    metricWords: 'Từ vựng',
    activeDays: 'Ngày hoạt động',
    lessonsStories: 'Bài học & Truyện',
    wordPractices: 'Lượt luyện từ',
    streakAndBadges: 'Chuỗi & Huy hiệu',
    bestStreak: 'Kỷ lục',
    currentStreak: 'Chuỗi hiện tại',
    avgPerActiveDay: 'TB/ngày học',
    vsPrevPeriod: 'so với kỳ trước',
    noChange: 'Ổn định',
    heatmapHeading: 'Lịch duy trì nhịp học 30 ngày',
    heatmapLess: 'Ít',
    heatmapMore: 'Nhiều',
    activityMix: 'Phân bổ hoạt động',
    srsRetention: 'Tỷ lệ nhớ SM-2',
    srsDue: 'Đến hạn',
    srsMastered: 'Đã thuộc',
    srsSaved: 'Tổng sổ từ',
    coachingTitleParent: 'Gợi ý đồng hành cùng con',
    coachingTitleStudent: 'Gợi ý tối ưu tuần tới',
    copyAction: 'Sao chép',
    copiedAction: 'Đã sao chép',
    exportTxtAction: 'Tải .txt',
    shareAction: 'Chia sẻ',
    printReportAction: 'Bản in / PDF',
    printModalTitle: 'Xem trước báo cáo học tập (Khổ A4)',
    printModalDesc:
      'Bố cục tối ưu nền sáng cho máy in và lưu PDF, giữ đầy đủ biểu đồ tiến độ, bài học và danh sách từ cần ôn.',
    printNowButton: 'In / Lưu PDF',
    closeButton: 'Đóng',
    emptyTitle: 'Chưa có hoạt động trong khoảng thời gian này',
    emptyBody:
      'Hoàn thành bài học, đọc truyện song ngữ hoặc ôn từ SM-2 để biểu đồ tiến độ tự động cập nhật.',
    recentLessonsHeading: 'Tiến độ bài học gần đây',
    priorityWordsHeading: 'Từ vựng cần ưu tiên ôn tập',
    noRecentLessons: 'Chưa có bản ghi bài học nào.',
    noPriorityWords: 'Tất cả từ vựng đều đang nắm vững.',
    reportGeneratedOn: 'Ngày lập báo cáo',
    reportPeriodLabel: 'Giai đoạn thống kê',
    reportLearnerLabel: 'Hồ sơ người học',
    reportLanguagesLabel: 'Ngôn ngữ học / giải thích',
    goalMetLabel: 'Đạt mục tiêu ngày',
    selectedDayHint: 'Chạm hoặc di chuột vào từng cột để xem chi tiết ngày',
    reviewNow: 'Ôn SM-2 ngay',
    viewNotebook: 'Mở sổ từ',
  },
  offline: {
    sectionTitle: 'Học ngoại tuyến & Bộ nhớ đệm',
    sectionSubtitle: 'Tải trước bài học, truyện tranh và giọng đọc để học không cần mạng.',
    managePacksButton: 'Quản lý gói ngoại tuyến',
    quickClearButton: 'Dọn đệm tạm',
    modalTitle: 'Gói học ngoại tuyến & Bộ nhớ đệm',
    modalDescription:
      'Tải trước nhiều bài học và truyện kể cùng giọng đọc vào thiết bị, theo dõi dung lượng Cache Storage và dọn dẹp an toàn.',
    tabDownloaded: 'Đã tải',
    tabLessons: 'Bài học',
    tabStories: 'Truyện kể',
    storageTitle: 'Dung lượng bộ nhớ đệm trên thiết bị',
    storageQuotaUsed: 'Đang dùng trên hạn mức trình duyệt',
    storageTotalCached: 'Tổng dữ liệu đệm TM-Lingo',
    storageUnknownQuota: 'Ước lượng theo bộ nhớ đệm trình duyệt',
    bucketLessons: 'Gói bài học',
    bucketStories: 'Truyện tranh',
    bucketTts: 'Giọng đọc TTS',
    bucketRuntime: 'Đệm giao diện & ảnh',
    itemsUnit: 'tệp',
    packsUnit: 'gói',
    persistActive: 'Đã khóa chống tự xóa',
    persistRequest: 'Giữ bền vững',
    persistGranted: 'Trình duyệt đã bật chế độ lưu bền vững cho dữ liệu ngoại tuyến.',
    syncQueueSafeNote:
      'Xóa bộ nhớ đệm chỉ dọn tệp tải trước — tiến độ học, sticker và sổ từ SM-2 của bé vẫn được giữ nguyên.',
    pendingSyncLabel: 'bản ghi đang chờ đồng bộ',
    includeAudioToggle: 'Tải kèm giọng đọc TTS ngoại tuyến',
    includeAudioHint: 'Cho phép nghe phát âm không cần mạng (tốn thêm ~200KB–1.5MB mỗi gói)',
    downloadPack: 'Tải ngoại tuyến',
    updatePack: 'Cập nhật lại',
    downloading: 'Đang tải',
    downloadedBadge: 'Đã lưu ngoại tuyến',
    removePack: 'Xóa gói',
    clearTtsCache: 'Xóa đệm giọng đọc',
    clearRuntimeCache: 'Xóa đệm tạm',
    clearAllPacks: 'Xóa toàn bộ bộ nhớ đệm',
    confirmClearAllTitle: 'Xóa toàn bộ gói ngoại tuyến & bộ nhớ đệm?',
    confirmClearAllDesc:
      'Toàn bộ bài học, truyện tranh và tệp giọng đọc đã tải trước sẽ được giải phóng khỏi thiết bị. Tiến độ học và sổ từ vựng của bé không bị ảnh hưởng.',
    confirmClearTtsTitle: 'Xóa bộ nhớ đệm giọng đọc TTS?',
    confirmClearTtsDesc:
      'Các tệp âm thanh giọng đọc đã lưu sẽ được xóa để giải phóng dung lượng. Ứng dụng sẽ tự tải lại khi có mạng.',
    confirmClearRuntimeTitle: 'Xóa bộ nhớ đệm tạm?',
    confirmClearRuntimeDesc:
      'Dọn hình ảnh và phản hồi API tạm thời trong bộ nhớ đệm. Các gói bài học và truyện bạn chủ động tải vẫn được giữ nguyên.',
    confirmRemovePackTitle: 'Xóa gói ngoại tuyến này?',
    confirmRemovePackDesc:
      'Gói sẽ được gỡ khỏi bộ nhớ thiết bị để tiết kiệm dung lượng. Bạn có thể tải lại bất cứ lúc nào khi có kết nối mạng.',
    confirmAction: 'Xác nhận xóa',
    cancelAction: 'Hủy',
    closeAction: 'Đóng',
    emptyDownloadedTitle: 'Chưa có gói ngoại tuyến nào',
    emptyDownloadedDesc:
      'Chuyển sang tab Bài học hoặc Truyện kể để tải trước nội dung bé yêu thích khi đi xa hoặc không có Wi-Fi.',
    emptyLessonsTitle: 'Chưa có gói bài học khả dụng.',
    emptyStoriesTitle: 'Chưa có truyện tranh khả dụng.',
    offlineNotice:
      'Thiết bị đang ngoại tuyến — bạn vẫn có thể mở các gói đã tải bên dưới, nhưng cần có mạng để tải gói mới.',
    lessonKind: 'Bài học',
    storyKind: 'Truyện kể',
    assetsCountLabel: 'tài nguyên',
    audioClipsLabel: 'giọng đọc',
    saveLessonOffline: 'Lưu ngoại tuyến',
    savingLessonOffline: 'Đang lưu',
    lessonOfflineSaved: 'Đã lưu ngoại tuyến',
    refreshStats: 'Làm mới',
    downloadAllAction: 'Tải toàn bộ',
    downloadAllLessonsAction: 'Tải toàn bộ bài học',
    downloadAllStoriesAction: 'Tải toàn bộ truyện',
    allDownloadedLabel: 'Đã tải đủ toàn bộ',
    stopDownloadAction: 'Dừng tải',
    batchDownloadingTitle: 'Đang tải hàng loạt',
    batchCompletedNotice: 'Đã tải xong toàn bộ gói ngoại tuyến.',
    batchStoppedNotice: 'Đã dừng tải hàng loạt — các gói đã xong vẫn được lưu an toàn.',
    batchPartialErrorNotice: 'Một số gói chưa thể tải lúc này. Bạn có thể bấm Tải toàn bộ lại khi mạng ổn định.',
    searchPlaceholder: 'Tìm nhanh bài học hoặc truyện...',
    showingItemsLabel: 'Đang hiển thị',
    scrollMoreHint: 'Cuộn xuống để tải thêm',
    loadMoreAction: 'Xem thêm',
    noSearchMatches: 'Không tìm thấy gói phù hợp với từ khóa.',
  },
  chromeAi: {
    sectionTitle: 'Chrome AI cục bộ (Trên thiết bị)',
    cardTitle: 'Chrome Built-in AI (Gemini Nano cục bộ trên máy)',
    cardSubtitle:
      'Không cần API key, miễn phí hoàn toàn, dữ liệu học tập không rời khỏi máy. Hỗ trợ tự động vi ↔ en, tóm tắt truyện, viết lại, soát lỗi chính tả và chạy dự phòng khi mất mạng.',
    checkButton: 'Kiểm tra',
    recheckButton: 'Kiểm tra lại',
    checkingLabel: 'Đang kiểm tra các mô hình Chrome AI...',
    preferTitle: 'Ưu tiên chạy AI trên Chrome (Local-first)',
    preferSubtitle:
      'Chạy hội thoại, dịch, tra từ, sửa câu & tóm tắt ngay trên máy; tự chuyển Cloud khi chưa sẵn sàng.',
    readyBadge: 'Sẵn sàng',
    badgeReady: 'Sẵn sàng trên máy',
    badgeNeedsDownload: 'Cần tải model về máy',
    badgeDownloading: 'Đang tải model',
    badgeUnsupported: 'Chưa hỗ trợ trên máy này',
    downloadButton: 'Tải',
    downloadPendingButton: 'Tải model',
    downloadingLabel: 'Đang tải...',
    downloadingModelProgress: 'Đang tải mô hình {name} ({size})...',
    statusNeedsDownload: 'Có thể tải',
    statusDeviceUnsupported: 'Không hỗ trợ cho máy này',
    unavailableBadge: 'Không hỗ trợ cho máy này',
    unsupportedBadge: 'Chưa hỗ trợ',
    clickToDownloadHint: 'Bấm để tải riêng mô hình này',
    toggleNotesLabel: 'Xem ghi chú & mô hình nội bộ',
    hideNotesLabel: 'Ẩn ghi chú kỹ thuật',
    detailsButtonLabel: 'Xem chi tiết mô hình',
    detailStatusLabel: 'Trạng thái trên máy',
    detailCategoryLabel: 'Phân loại',
    detailSizeLabel: 'Dung lượng ước tính',
    detailApiLabel: 'Web API',
    detailInternalModelLabel: 'Mã mô hình Chrome',
    detailPurposeLabel: 'Công dụng & ghi chú',
    detailTranslatorPairsLabel: 'Cặp ngôn ngữ dịch',
    detailParamsLabel: 'Tham số mô hình',
    downloadThisModelButton: 'Tải mô hình này',
    closeButton: 'Đóng',
    categoryFoundation: 'Mô hình nền',
    categorySmallExpert: 'Chuyên biệt nhẹ',
    categorySystemReserved: 'Nội bộ Chrome',
    systemModelsHeading: 'Mô hình hệ thống Chrome',
    systemModelsHint: 'Dành riêng cho trình duyệt, chưa mở Web API công khai.',
    browserUnsupportedNote:
      'Trình duyệt hiện tại chưa bật Chrome Built-in AI (Gemini Nano). Ứng dụng vẫn tự động dùng AI đám mây khi cần.',
    downloadSuccessNotice: 'Đã tải xong mô hình và sẵn sàng sử dụng ngoại tuyến.',
    languagesLabel: 'Ngôn ngữ',
    models: {
      'language-model': {
        title: 'Gemini Nano (LanguageModel)',
        shortTitle: 'Gemini Nano',
        subtitle: 'Hội thoại nhập vai, giải thích & tra từ ngoại tuyến',
        note: 'Mô hình đa năng chính (nặng nhất); hỗ trợ luồng Việt ↔ Anh tự động khi có Translator.',
      },
      translator: {
        title: 'Dịch Việt ↔ Anh (Translator)',
        shortTitle: 'Dịch vi ↔ en',
        subtitle: 'Dịch hai chiều nhanh & hỗ trợ song ngữ ngoại tuyến',
        note: 'Gói dịch gọn nhẹ trên máy, rất nhanh cho Việt ↔ Anh và giải thích từ vựng.',
      },
      'language-detector': {
        title: 'Nhận diện ngôn ngữ (LanguageDetector)',
        shortTitle: 'Nhận diện ngôn ngữ',
        subtitle: 'Tự động phát hiện ngôn ngữ câu nhập của người học',
        note: 'Mô hình siêu nhẹ giúp phân loại ngôn ngữ trước khi dịch hoặc phản hồi.',
      },
      summarizer: {
        title: 'Tóm tắt truyện (Summarizer)',
        shortTitle: 'Tóm tắt nhanh',
        subtitle: 'Tóm tắt nhanh nội dung truyện kể & bài đọc',
        note: 'Chuyên biệt và nhẹ hơn nhiều so với tải toàn bộ Gemini Nano 4 GB.',
      },
      writer: {
        title: 'Gợi ý viết câu (Writer)',
        shortTitle: 'Soạn thảo',
        subtitle: 'Soạn nhanh đoạn văn mẫu theo giọng điệu & độ dài',
        note: 'Adapter LoRA nhẹ hỗ trợ tạo bản nháp tiếng Anh có kiểm soát văn phong.',
      },
      rewriter: {
        title: 'Viết lại câu tự nhiên (Rewriter)',
        shortTitle: 'Viết lại văn phong',
        subtitle: 'Điều chỉnh câu mượt hơn, ngắn gọn hoặc trang trọng hơn',
        note: 'Adapter LoRA nhẹ giúp nâng cấp diễn đạt mà không cần mô hình 4 GB.',
      },
      proofreader: {
        title: 'Sửa lỗi ngữ pháp (Proofreader)',
        shortTitle: 'Soát lỗi chính tả',
        subtitle: 'Kiểm tra chính tả & ngữ pháp tiếng Anh trước khi gửi',
        note: 'Mô hình chuyên biệt sửa câu tiếng Anh trong khi giữ nguyên ý của người học.',
      },
    },
    systemModelNotes: {
      gemma4_cpu_model: {
        title: 'Gemma 4 (Hệ thống nội bộ Chrome)',
        note: 'Mô hình thế hệ mới được Chrome giữ riêng cho tính năng bảo vệ trình duyệt và lịch sử thông minh; chưa mở API cho ứng dụng web.',
      },
    },
    errors: {
      'chrome-ai.unsupported':
        'Trình duyệt hiện tại chưa hỗ trợ API {apiName} của Chrome Built-in AI.',
      'chrome-ai.unavailable':
        'Thiết bị chưa đáp ứng phần cứng hoặc dung lượng trống (~22 GB) để chạy {apiName}.',
      'chrome-ai.needs-download':
        'Mô hình {apiName} cần được tải về thiết bị trước khi sử dụng.',
      'chrome-ai.downloading':
        'Mô hình {apiName} đang được Chrome tải xuống trong nền, vui lòng đợi hoàn tất.',
      'chrome-ai.aborted':
        'Đã hủy thao tác tải hoặc xử lý Chrome Built-in AI.',
      'chrome-ai.quota-exceeded':
        'Nội dung đầu vào vượt quá giới hạn ngữ cảnh của Gemini Nano.',
      'chrome-ai.translation-failed':
        'Không thể dịch nội dung bằng Chrome Translator trên thiết bị.',
      'chrome-ai.json-parse-failed':
        'Mô hình cục bộ trả về dữ liệu chưa đúng cấu trúc, hệ thống sẽ tự dự phòng.',
      'chrome-ai.extension-popup-blocked':
        'Trình duyệt chặn tải mô hình trong ngữ cảnh hiện tại; hãy mở trong tab chính và bấm lại.',
      'chrome-ai.invalid-input':
        'Dữ liệu đầu vào cho Chrome AI chưa hợp lệ.',
      'chrome-ai.unknown':
        'Không thể thực hiện yêu cầu Chrome Built-in AI lúc này. Ứng dụng sẽ dùng AI đám mây dự phòng.',
    },
  },
  footer: {
    adminPortal: 'Cổng quản trị',
    privacyPolicy: 'Chính sách bảo mật',
    termsOfService: 'Điều khoản sử dụng',
    legalConsentPrefix: 'Khi tiếp tục, bạn đồng ý với',
    legalConsentAnd: 'và',
    legalConsentSuffix: 'của TM-Lingo.',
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
    sentenceTitle: 'Sentence Builder',
    sentenceDesc: 'Listen to the model sentence and arrange the word tiles in natural order.',
    sentencePrompt: 'Tap the word tiles in order to build the complete sentence',
    sentenceCorrect: 'Spot on! Clean grammar and natural word order.',
    sentenceWrong: 'Some words are out of place — check the highlighted positions.',
    sentenceCheck: 'Check sentence',
    sentenceHint: 'Hint next word',
    sentenceDone: 'Sentences built',
    dictationTitle: 'Dictation Practice',
    dictationDesc: 'Listen to TTS at normal or slow speed and type the exact word or sentence.',
    dictationPrompt: 'Listen closely and type what you hear',
    dictationPlaceholder: 'Type the word or sentence you heard...',
    dictationSlow: 'Slow 0.7×',
    dictationCheck: 'Check spelling',
    dictationShowHint: 'Show meaning & image hint',
    dictationHideHint: 'Hide hint',
    dictationReveal: 'Show answer',
    dictationNext: 'Next item',
    dictationWordMode: 'Word dictation',
    dictationSentenceMode: 'Sentence dictation',
    dictationExact: '100% accurate! Great listening and spelling.',
    dictationAlmost: 'Almost there — compare your words below.',
    wordSearchTitle: 'Word Search Grid',
    wordSearchDesc: 'Hunt hidden vocabulary words horizontally, vertically, or diagonally on the letter grid.',
    wordSearchPrompt: 'Tap the first letter and last letter to highlight each hidden word',
    wordSearchFound: 'Found',
    wordSearchHint: 'Hint',
    wordSearchOverTitle: 'All words found!',
    wordSearchOverBody: 'Sharp eyes and strong spelling. Try a fresh randomized grid!',
    trueFalseTitle: 'Rapid True or False',
    trueFalseDesc: 'Look at the picture, hear the word, and decide fast whether they match.',
    trueFalsePrompt: 'Do the picture and the word below match?',
    trueFalseYes: 'Match',
    trueFalseNo: 'Mismatch',
    trueFalseRight: 'Spot on! Fast recognition.',
    trueFalseOverTitle: 'Reflex round complete!',
    trueFalseOverBody: 'Your picture-word speed is getting sharper. Play again for a longer streak!',
    clozeTitle: 'Context Fill-in-the-Blank',
    clozeDesc: 'Read and listen to an example sentence with a blank and pick the right word.',
    clozePrompt: 'Listen to the sentence and choose the word that fits the blank',
    clozeCorrect: 'Great context match! Natural and accurate.',
    clozeOverTitle: 'Context round complete!',
    clozeOverBody: 'Learning words inside real sentences makes them stick. Try another round!',
    bubbleTitle: 'Audio Bubble Pop',
    bubbleDesc: 'Hear a spoken word and pop the matching picture bubble at your own gentle pace.',
    bubblePrompt: 'Listen closely and pop the matching bubble',
    bubblePopped: 'Bubbles popped',
    bubbleCorrect: 'Pop! Spot-on listening!',
    bubbleOverTitle: 'All bubbles popped!',
    bubbleOverBody: 'Great listening ears! Play another round to practice more words.',
    crosswordTitle: 'Mini Crossword',
    crosswordDesc: 'Solve intersecting Across and Down words using meaning clues, pictures, and audio.',
    crosswordPrompt: 'Pick a clue, listen or read the meaning, and fill in the intersecting letters',
    crosswordOverTitle: 'Crossword solved!',
    crosswordOverBody: 'Strong spelling and word recall. Try a fresh randomized puzzle!',
    mistakeTitle: 'Spot the Mistake',
    mistakeDesc: 'Find the misspelled or wrong-context word in a sentence and choose the right correction.',
    mistakePrompt: 'Step 1: Tap the word with an error in the sentence below',
    mistakeStepFix: 'Step 2: Pick the right correction to fix the sentence',
    mistakeFixed: 'Sharp eye! You spotted and fixed the error.',
    mistakeOverTitle: 'Editing round complete!',
    mistakeOverBody: 'Your proofreading and context accuracy keep getting stronger. Try another set!',
    connectTitle: 'Wire Match: Word & Picture',
    connectDesc: 'Drag glowing cables from English words on the left to their matching pictures on the right.',
    connectPrompt: 'Drag a wire or tap cards in turn to connect each word with its picture',
    connectMatched: 'Pairs linked',
    connectOverTitle: 'All cables connected!',
    connectOverBody: 'Sharp word-to-image matching! Play another shuffled board.',
    catchTitle: 'Sky Parachute Catcher',
    catchDesc: 'Steer the basket left and right to catch falling picture parachutes matching the target word.',
    catchCaught: 'Caught',
    catchOverTitle: 'Target goal caught!',
    catchOverBody: 'Fast reflexes and sharp listening! Play again for a bigger combo.',
    blocks3dTitle: '3D Word Island',
    blocks3dDesc: 'Orbit an interactive 3D floating island and tap the illustrated 3D toy block matching the spoken word.',
    blocks3dOverTitle: '3D Island conquered!',
    blocks3dOverBody: 'Awesome 3D exploration and listening skills! Play a fresh round.',
    fullscreenEnter: 'Fullscreen',
    fullscreenExit: 'Exit fullscreen',
    focusStage: 'Expand stage',
    inlineStage: 'Dock to page',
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
  digest: {
    parentTitle: 'Learning Progress Digest',
    studentTitle: 'Study Trends & SRS Digest',
    range7d: '7 days',
    range30d: '30 days',
    metricAll: 'Combined',
    metricLessons: 'Lessons',
    metricStories: 'Stories',
    metricWords: 'Words',
    activeDays: 'Active days',
    lessonsStories: 'Lessons & Stories',
    wordPractices: 'Word practices',
    streakAndBadges: 'Streak & Badges',
    bestStreak: 'Best',
    currentStreak: 'Current streak',
    avgPerActiveDay: 'Avg/active day',
    vsPrevPeriod: 'vs prior period',
    noChange: 'Steady',
    heatmapHeading: '30-Day Consistency Calendar',
    heatmapLess: 'Less',
    heatmapMore: 'More',
    activityMix: 'Activity mix',
    srsRetention: 'SM-2 retention',
    srsDue: 'Due today',
    srsMastered: 'Mastered',
    srsSaved: 'Notebook total',
    coachingTitleParent: 'Parent coaching note',
    coachingTitleStudent: 'Next-step study note',
    copyAction: 'Copy',
    copiedAction: 'Copied',
    exportTxtAction: 'Export .txt',
    shareAction: 'Share',
    printReportAction: 'Print / PDF',
    printModalTitle: 'Learning Digest Print Preview (A4)',
    printModalDesc:
      'Ink-friendly light layout designed for A4 printing or Save as PDF, including vector progress charts and priority review words.',
    printNowButton: 'Print / Save PDF',
    closeButton: 'Close',
    emptyTitle: 'No activity recorded in this window',
    emptyBody:
      'Complete a lesson, read a bilingual story, or review SM-2 vocabulary cards to populate this chart.',
    recentLessonsHeading: 'Recent Lesson Progress',
    priorityWordsHeading: 'Priority Vocabulary to Review',
    noRecentLessons: 'No lesson progress recorded yet.',
    noPriorityWords: 'No overdue vocabulary — great recall!',
    reportGeneratedOn: 'Generated on',
    reportPeriodLabel: 'Reporting window',
    reportLearnerLabel: 'Learner profile',
    reportLanguagesLabel: 'Learning / explanation',
    goalMetLabel: 'Daily goal met',
    selectedDayHint: 'Hover or tap any bar to inspect daily activity',
    reviewNow: 'Review SM-2',
    viewNotebook: 'Open notebook',
  },
  offline: {
    sectionTitle: 'Offline Learning & Storage',
    sectionSubtitle: 'Pre-download lessons, storybooks, and voice audio for travel without Wi-Fi.',
    managePacksButton: 'Manage offline packs',
    quickClearButton: 'Clear temp cache',
    modalTitle: 'Offline Packs & Storage Manager',
    modalDescription:
      'Download multiple lessons and illustrated stories with voice narration, inspect Cache Storage usage, and clear space safely.',
    tabDownloaded: 'Downloaded',
    tabLessons: 'Lessons',
    tabStories: 'Stories',
    storageTitle: 'Device Cache Storage Usage',
    storageQuotaUsed: 'Used of browser storage quota',
    storageTotalCached: 'Total TM-Lingo cached data',
    storageUnknownQuota: 'Estimated from browser Cache Storage',
    bucketLessons: 'Lesson packs',
    bucketStories: 'Storybooks',
    bucketTts: 'TTS voice audio',
    bucketRuntime: 'App & media cache',
    itemsUnit: 'files',
    packsUnit: 'packs',
    persistActive: 'Persistent storage active',
    persistRequest: 'Keep persistent',
    persistGranted: 'Browser granted persistent storage protection for offline data.',
    syncQueueSafeNote:
      'Clearing cache only removes downloaded assets — learner progress, stickers, and the SM-2 word notebook stay safe.',
    pendingSyncLabel: 'pending sync items',
    includeAudioToggle: 'Include offline TTS narration audio',
    includeAudioHint: 'Enables voice playback offline (adds ~200KB–1.5MB per pack)',
    downloadPack: 'Download offline',
    updatePack: 'Refresh pack',
    downloading: 'Downloading',
    downloadedBadge: 'Saved offline',
    removePack: 'Remove',
    clearTtsCache: 'Clear voice cache',
    clearRuntimeCache: 'Clear temp cache',
    clearAllPacks: 'Clear all offline caches',
    confirmClearAllTitle: 'Clear all offline packs and caches?',
    confirmClearAllDesc:
      'All downloaded lesson packs, storybooks, and cached TTS audio will be removed to free device storage. Learning progress and your vocabulary notebook are preserved.',
    confirmClearTtsTitle: 'Clear cached TTS voice audio?',
    confirmClearTtsDesc:
      'Cached voice clips will be removed to free space and will download again automatically when online.',
    confirmClearRuntimeTitle: 'Clear temporary media cache?',
    confirmClearRuntimeDesc:
      'Removes temporary runtime images and API responses while keeping your explicitly downloaded lesson and story packs intact.',
    confirmRemovePackTitle: 'Remove this offline pack?',
    confirmRemovePackDesc:
      'This pack will be deleted from local device storage. You can re-download it anytime when connected.',
    confirmAction: 'Confirm clear',
    cancelAction: 'Cancel',
    closeAction: 'Close',
    emptyDownloadedTitle: 'No offline packs saved yet',
    emptyDownloadedDesc:
      'Switch to Lessons or Stories to pre-download favorite packs before road trips or flights.',
    emptyLessonsTitle: 'No published lesson packages available.',
    emptyStoriesTitle: 'No storybooks available.',
    offlineNotice:
      'You are currently offline — downloaded packs below remain ready, while new downloads require an internet connection.',
    lessonKind: 'Lesson',
    storyKind: 'Story',
    assetsCountLabel: 'assets',
    audioClipsLabel: 'voice clips',
    saveLessonOffline: 'Save offline',
    savingLessonOffline: 'Saving',
    lessonOfflineSaved: 'Saved offline',
    refreshStats: 'Refresh',
    downloadAllAction: 'Download all',
    downloadAllLessonsAction: 'Download all lessons',
    downloadAllStoriesAction: 'Download all stories',
    allDownloadedLabel: 'All packs downloaded',
    stopDownloadAction: 'Stop',
    batchDownloadingTitle: 'Downloading all packs',
    batchCompletedNotice: 'All offline packs have been downloaded.',
    batchStoppedNotice: 'Batch download stopped — completed packs remain saved.',
    batchPartialErrorNotice: 'Some packs could not be downloaded right now. Try Download all again once your connection is stable.',
    searchPlaceholder: 'Filter lessons or stories...',
    showingItemsLabel: 'Showing',
    scrollMoreHint: 'Scroll down for more',
    loadMoreAction: 'Load more',
    noSearchMatches: 'No packs match your search.',
  },
  chromeAi: {
    sectionTitle: 'Chrome Built-in AI (On-device)',
    cardTitle: 'Chrome Built-in AI (On-device Gemini Nano)',
    cardSubtitle:
      'No API key required, completely free, and learning data never leaves your device. Supports automatic vi ↔ en translation, quick recaps, rewriting, proofreading, and offline fallback.',
    checkButton: 'Check',
    recheckButton: 'Recheck',
    checkingLabel: 'Checking Chrome Built-in AI models...',
    preferTitle: 'Prefer on-device Chrome AI (Local-first)',
    preferSubtitle:
      'Runs roleplay, translation, lookup, proofreading & summaries locally; falls back to Cloud automatically.',
    readyBadge: 'Ready',
    badgeReady: 'Ready on-device',
    badgeNeedsDownload: 'Models need download',
    badgeDownloading: 'Downloading models',
    badgeUnsupported: 'Unsupported on this device',
    downloadButton: 'Download',
    downloadPendingButton: 'Download models',
    downloadingLabel: 'Downloading...',
    downloadingModelProgress: 'Downloading {name} ({size})...',
    statusNeedsDownload: 'Downloadable',
    statusDeviceUnsupported: 'Not supported on this device',
    unavailableBadge: 'Not supported on this device',
    unsupportedBadge: 'Not supported',
    clickToDownloadHint: 'Click to download this model',
    toggleNotesLabel: 'Show model notes & system models',
    hideNotesLabel: 'Hide technical notes',
    detailsButtonLabel: 'View model details',
    detailStatusLabel: 'Device status',
    detailCategoryLabel: 'Category',
    detailSizeLabel: 'Estimated size',
    detailApiLabel: 'Web API',
    detailInternalModelLabel: 'Chrome internal model',
    detailPurposeLabel: 'Purpose & notes',
    detailTranslatorPairsLabel: 'Translator pairs',
    detailParamsLabel: 'Model parameters',
    downloadThisModelButton: 'Download this model',
    closeButton: 'Close',
    categoryFoundation: 'Foundation',
    categorySmallExpert: 'Small Expert',
    categorySystemReserved: 'Chrome Internal',
    systemModelsHeading: 'Chrome System-Reserved Models',
    systemModelsHint: 'Reserved for browser internals; no public Web API exposed yet.',
    browserUnsupportedNote:
      'Chrome Built-in AI (Gemini Nano) is not enabled in this browser. The app automatically uses cloud AI providers instead.',
    downloadSuccessNotice: 'Model downloaded and ready for offline use.',
    languagesLabel: 'Languages',
    models: {
      'language-model': {
        title: 'Gemini Nano (LanguageModel)',
        shortTitle: 'Gemini Nano',
        subtitle: 'Offline roleplay, coaching & contextual word lookup',
        note: 'Primary general-purpose model (largest footprint); pairs with Translator for automatic vi ↔ en.',
      },
      translator: {
        title: 'Vietnamese ↔ English Translator',
        shortTitle: 'Translate vi ↔ en',
        subtitle: 'Fast bidirectional on-device translation',
        note: 'Lightweight TranslateKit packs for instant bilingual translations and explanations.',
      },
      'language-detector': {
        title: 'Language Detector',
        shortTitle: 'Language Detector',
        subtitle: 'Auto-detect learner input language on-device',
        note: 'Ultra-lightweight model returning ranked language codes before translation or coaching.',
      },
      summarizer: {
        title: 'Story Summarizer',
        shortTitle: 'Quick Summary',
        subtitle: 'Quick recaps for stories & reading passages',
        note: 'Dedicated small expert model — much faster and lighter than the 4 GB LanguageModel.',
      },
      writer: {
        title: 'Writing Assistant (Writer)',
        shortTitle: 'Writer',
        subtitle: 'Draft practice examples by tone & length',
        note: 'Lightweight LoRA adapter for structured English drafting with tone and length controls.',
      },
      rewriter: {
        title: 'Sentence Polisher (Rewriter)',
        shortTitle: 'Rewriter',
        subtitle: 'Make sentences clearer, shorter, or more formal',
        note: 'Lightweight LoRA adapter for refining phrasing without loading the 4 GB foundation model.',
      },
      proofreader: {
        title: 'Grammar Proofreader',
        shortTitle: 'Proofreader',
        subtitle: 'Check English spelling & grammar before sending',
        note: 'Dedicated small expert model that fixes mistakes while preserving the learner’s voice.',
      },
    },
    systemModelNotes: {
      gemma4_cpu_model: {
        title: 'Gemma 4 (Chrome Internal System)',
        note: 'Next-generation model reserved for Chrome internal browser features (anti-scam protection, smart history). No public Web API is exposed yet.',
      },
    },
    errors: {
      'chrome-ai.unsupported':
        'This browser does not support Chrome Built-in AI ({apiName}).',
      'chrome-ai.unavailable':
        'This device does not meet hardware or free storage (~22 GB) requirements for {apiName}.',
      'chrome-ai.needs-download':
        '{apiName} must be downloaded to this device before use.',
      'chrome-ai.downloading':
        '{apiName} is currently downloading in Chrome. Please wait until it completes.',
      'chrome-ai.aborted':
        'Chrome Built-in AI download or request was canceled.',
      'chrome-ai.quota-exceeded':
        'Input exceeds Gemini Nano context window quota.',
      'chrome-ai.translation-failed':
        'On-device translation failed via Chrome Translator.',
      'chrome-ai.json-parse-failed':
        'Local model returned unstructured output; falling back automatically.',
      'chrome-ai.extension-popup-blocked':
        'Download is blocked in this surface; please trigger it from a standard browser tab.',
      'chrome-ai.invalid-input':
        'Invalid input provided to Chrome Built-in AI.',
      'chrome-ai.unknown':
        'Chrome Built-in AI could not complete this request. Cloud AI fallback will be used instead.',
    },
  },
  footer: {
    adminPortal: 'Admin Portal',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms of Service',
    legalConsentPrefix: 'By continuing, you agree to TM-Lingo’s',
    legalConsentAnd: 'and',
    legalConsentSuffix: '',
  },
};

const MESSAGE_BUNDLES: Record<string, UiMessages> = {
  vi: VI_MESSAGES,
  en: EN_MESSAGES,
};

export function getUiMessages(interfaceLocale: string): UiMessages {
  return MESSAGE_BUNDLES[interfaceLocale] ?? VI_MESSAGES;
}
