export type Locale = 'ko' | 'en' | 'jp'

export type TranslationKeys = {
    save: string
    cancel: string
    delete: string
    rename: string
    download: string
    upload: string
    preview: string
    email: string
    password: string
    name: string
    logout: string

    login: string
    loginSubtitle: string
    loginLoading: string
    register: string
    registerSubtitle: string
    registerLoading: string
    confirmPassword: string
    noAccount: string
    hasAccount: string
    namePlaceholder: string

    myPage: string
    myStorage: string

    heroTagline: string
    heroTitle1: string
    heroTitle2: string
    heroDescription: string
    heroCtaPrimary: string
    heroCtaSecondary: string

    featuresSectionTitle: string
    featuresSectionSubtitle: string
    featureUnlimitedTitle: string
    featureUnlimitedDesc: string
    featureSecurityTitle: string
    featureSecurityDesc: string
    featureSpeedTitle: string
    featureSpeedDesc: string
    featureFolderTitle: string
    featureFolderDesc: string
    featureSearchTitle: string
    featureSearchDesc: string
    featureMobileTitle: string
    featureMobileDesc: string

    ctaTitle: string
    ctaDescription: string
    ctaButton: string

    footerCopyright: string

    authLayoutDescription: string

    home: string
    emptyFolder: string
    dropFiles: string
    zoomIn: string
    zoomOut: string
    deselect: string
    selectedCount: (count: number) => string
    exportZip: string
    deleteFile: string
    deleteConfirmTitle: string
    deleteConfirmDescription: (name: string) => string
    renameTitle: string
    newName: string
    newFolder: string
    newFolderTitle: string
    folderName: string

    detailTitle: string
    detailType: string
    detailFolder: string
    detailFileType: (ext: string) => string
    detailSize: string
    detailCreated: string
    detailModified: string

    columnName: string
    columnSize: string
    columnModified: string

    profileEdit: string
    profileEditDesc: string

    folderCreated: string
    renameSuccess: string
    deleteSuccess: string
    deleting: (current: number, total: number) => string
    deletePartialFail: (failed: number, total: number) => string
    uploadSuccess: string

    errorFileTooLarge: string
    errorQuotaExceeded: string
    errorDuplicateFile: string
    errorFolderNameDuplicate: string
    errorCircularRef: string
    errorAssetNotFound: string
    errorFolderNotFound: string
    errorInvalidMimeType: string
    errorUnknown: string
    errorFileEmpty: string
    errorBlockedExtension: string
    errorNetwork: string
    errorUnauthorized: string
    errorAllTiersFailed: string
    errorUploadEventFailed: string

    errorLoginFailed: string
    errorRegisterFailed: string

    togglePublic: string
    publicFile: string
    privateFile: string

    sortByName: string
    sortByDate: string
    sortBySize: string
    ascending: string
    descending: string

    filterAll: string
    filterImages: string
    filterDocuments: string
    filterVideo: string
    filterAudio: string

    previousPage: string
    nextPage: string

    moveSuccess: string

    goToTop: string
    close: string
    loading: string
    retry: string
    loadError: string
    loadErrorDescription: string
    errorPageTitle: string
    notFoundTitle: string
    goHome: string
    language: string
    accountMenu: string
    theme: string
    themeLight: string
    themeDark: string
    themeSystem: string
    themeCycleLabel: (current: string, next: string) => string
    folders: string
    openFolderTree: string
    breadcrumbLabel: string
    gridView: string
    listView: string
    sort: string
    filter: string
    storageUsage: string
    pagination: string
    selectItem: (name: string) => string
    uploadingStatus: string
    uploadFailedStatus: string
    uploadPending: string
    clearCompleted: string
    removeUploadItem: (name: string) => string
    uploadSummary: (finished: number, total: number, failed: number) => string
    visibilityUpdated: string
}
