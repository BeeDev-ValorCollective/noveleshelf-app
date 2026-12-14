// utils/api.js

const DB_API = process.env.EXPO_PUBLIC_DB_API;
const DB_MEDIA = process.env.EXPO_PUBLIC_DB_MEDIA;

export const getMediaUrl = (path) => {
  if (!path) {
    return null;
  }

  if (
    path.startsWith('http://') ||
    path.startsWith('https://')
  ) {
    return path;
  }

  const cleanBase = DB_MEDIA.endsWith('/')
    ? DB_MEDIA.slice(0, -1)
    : DB_MEDIA;

  const cleanPath = path.startsWith('/')
    ? path
    : `/${path}`;

  return `${cleanBase}${cleanPath}`;
};

export const ENDPOINTS = {

  // Auth
  auth: {
    login: `${DB_API}auth/login/`,
    register: `${DB_API}auth/register/`,
    logout: `${DB_API}auth/logout/`,
    refresh: `${DB_API}auth/refresh/`,
    me: `${DB_API}auth/me/`,
    updateProfile: `${DB_API}user/profile/update/`,
    adminProfileUpdate: `${DB_API}user/admin-profile/update/`,
    authorProfileUpdate: `${DB_API}user/author-profile/update/`,
    freeAuthorProfileUpdate: `${DB_API}user/free-author-profile/update/`,
    moderatorProfileUpdate: `${DB_API}user/moderator-profile/update/`,
    createHandoffToken: `${DB_API}auth/create-handoff-token/`,
    exchangeHandoffToken: `${DB_API}auth/exchange-handoff-token/`,
    readingPreferencesUpdate: `${DB_API}user/reading-preferences/`,
    resendVerification: `${DB_API}auth/resend-verification/`,
    requestReactivation: `${DB_API}auth/request-reactivation/`,
    deleteAccount: `${DB_API}user/delete-account/`,
    authorExitRequest: `${DB_API}user/author-exit-request/`,
  },

  // Books
  books: {
    public: `${DB_API}books/public/books/`,
    single: (id) => `${DB_API}books/public/books/${id}/`,
    referenceData: `${DB_API}books/public/books/reference-data/`,
    authorDetail: (username) => `${DB_API}public/authors/${username}/`,
  },

  // Currency
  currency: {
    listQuillBundles: `${DB_API}currency/quills/bundles/`,
    redeemPromoCode: `${DB_API}currency/promo/redeem/`,
    redeemReferralCode: `${DB_API}currency/referral/redeem/`,
    adminGiftCurrency: `${DB_API}currency/admin/gift/`,
    adminCreatePromoCode: `${DB_API}currency/promo/admin/create/`,
  },

  // Reader
  reader: {
    addBook: `${DB_API}books/reader/library/`,
    readerShelf: `${DB_API}books/reader/library/`,
    stats: `${DB_API}books/reader/stats/`,
    bookDetail: (id) => `${DB_API}books/reader/library/book/${id}/`,
    chapterRead: (chapterId) => `${DB_API}books/reader/chapters/${chapterId}/read/`,
    chapterUnlock: (chapterId) => `${DB_API}books/reader/chapters/${chapterId}/unlock/`,
    chapterScreenshot: (chapterId) => `${DB_API}books/reader/chapters/${chapterId}/screenshot/`,
    reportBook: (bookId) => `${DB_API}books/reader/books/${bookId}/report/`,
    setAutoUnlock: (bookId) =>
      `${DB_API}books/reader/library/book/${bookId}/auto-unlock/`,
  },

  // Blocking authors (Settings → Blocked authors, author + book screens)
  blocks: {
    list: `${DB_API}user/blocks/`,
    block: `${DB_API}user/blocks/`,
    unblock: (userId) => `${DB_API}user/blocks/${userId}/`,
  },

  // Follow Authors
  follow: {
    list: `${DB_API}follow/reader/following/`,
    status: (profileType, profileId) =>
      `${DB_API}follow/reader/following/status/${profileType}/${profileId}/`,
    unfollow: (followId) =>
      `${DB_API}follow/reader/following/${followId}/`,
  },
  
    // Push Notifications
  pushNotifications: {
    token: `${DB_API}push-token/`,
  },

  notifications: {
  list: `${DB_API}notifications/my-notifications/`,
  markRead: `${DB_API}notifications/mark-read/`,
  markAllRead: `${DB_API}notifications/mark-all-read/`,
},

  // Author
  author: {
    stats:  (profileType) => `${DB_API}follow/author/stats/?profile_type=${profileType}`,
  },

  // Admin
  admin: {
    listUsers: `${DB_API}admin/users/list/`,
  },

};