# noveleshelf-app (NeSApp)

This repo is the reading portion of the Novel eShelf project — web or phone based reading. Minimal author, moderator, and admin functionality also lives here; the full versions of those roles live in the Vite client (`noveleshelf-client`) instead. The web-based version of this app is served via `app.noveleshelf.com`.

---

## Tech Stack
- **Framework:** Expo / React Native
- **Routing:** expo-router (file-based — filename = route, `[id].js` = dynamic route)
- **State:** Zustand, mirroring the Vite client's `authStore` shape
- **Persistence:** AsyncStorage (not `sessionStorage` — that's a web-only API)
- **Icons:** lucide-react-native
- **API calls:** plain `fetch`, using a shared `ENDPOINTS` object (`utils/api.js`) and `EXPO_PUBLIC_DB_API` base URL — see `utils/api.js` for the current list of endpoints wired up

---

## iFast Deployment:
- change env to live links
- run build
```
npx expo export --platform web --clear
```
be sure to upload entire contents of dist folder - folder for folder.

## Native Test Builds (EAS)

Run from `NeSApp`. EAS uploads the local working tree (respecting `.gitignore`), so the gitignored `.env` and `/android` / `/ios` folders are not used; each profile in `eas.json` sets the live `EXPO_PUBLIC_*` values itself.

| Profile | Platform | Distribution | Channel |
|---------|----------|--------------|---------|
| `preview` | Android tester APK | internal | `preview` |
| `testflight` | iOS TestFlight (extends `production`) | store | `preview` |
| `production` | store release | store | `production` |

```bash
npx eas-cli@latest build -p android --profile preview
npx eas-cli@latest build -p ios --profile testflight
npx eas-cli@latest submit -p ios --latest
```

- Both tester builds share the `preview` channel, so a JS-only `eas update --channel preview` reaches Android and iOS testers together. `eas update` bundles locally and reads the local `.env`, not `eas.json`, so pass the live `EXPO_PUBLIC_*` values on the command line.
- Android APKs on expo.dev expire, so the tester APK is hosted on Google Drive; replace it via Drive's Manage versions to keep the same link. Tester guide: `misc/androidTestGuide.md`.
- App icons (`app.json`, only change with a new native build): `assets/images/icon.png` is the iOS/default icon — 1024×1024 PNG with **no transparency** (Apple rejects alpha). Android uses `assets/images/adaptive-icon.png` as the adaptive foreground on `android.adaptiveIcon.backgroundColor` (`#161522`, the icon's own background); Android crops to a circle/squircle and only the center ~66% is guaranteed visible, so that file is the full design scaled to 64% and centered. Web favicon is `assets/images/favicon.png` (`web.favicon`). Source art: `misc/Teal_frame.png`; previous versions kept as `icon_old.png` / `adaptive-icon_old.png`.
- iOS: bundle ID `com.noveleshelf.app`, built and submitted to TestFlight with the `testflight` profile. The `expo-image-picker` plugin in `app.json` sets the iOS photo library permission message (`photosPermission`); without it, opening the photo picker crashes on iOS.

## Local Development

```bash
npm install
npx expo start
```

Scan the QR code and open the Expo Go app on a device to view realtime updates on phone/device. Type `w` in the terminal while the server is running to open the web version in a browser.

### Web preview dimensions
To preview at phone browser dimensions, use **418×824** (matches Melissa's iPhone) in browser dev tools' responsive mode.

### Phone connectivity for local backend testing
When testing against a local Django server from a physical device (not the web preview), Django needs to run on `0.0.0.0:8000` with the device's local network IP added to `ALLOWED_HOSTS` (IP only — no protocol, no port).

---

## Vite ↔ Expo Translation Reference

The backend calls (fetches, Zustand logic, business rules) translate directly — copy/paste. The UI/JSX layer needs translating to React Native equivalents:

| Vite | Expo/React Native |
|------|---------------------|
| `<div>` | `<View>` |
| `<p>, <h1>` | `<Text>` |
| `<img>` | `<Image>` |
| `<input>` | `<TextInput>` |
| CSS files | `StyleSheet` |
| react-router | expo-router |

---

## Architecture

### Role-based navigation
`default_login_role` from the login/`/me/` response drives which tab group the user lands in, and the role switcher in Settings (`AccountSection`) changes `currentRole` in the auth store. Each role has its own tab group under `app/(protected)/`, mapped by `getTabGroupForRole()` in `utils/roleHelpers.js`:
- `(reader-tabs)` — the primary experience, available to everyone
- `(author-tabs)`, `(free-author-tabs)`, `(moderator-tabs)`, `(admin-tabs)` — light functionality (dashboard + settings) for non-reader roles

This is a change from the original plan (app always logs in as reader only, full author/admin/mod kept strictly to web) — light in-app functionality for those roles was added since, while heavy management tools (book/chapter editing, approval queues, user management) remain Vite-only.

### Profile update
`app/(protected)/profile-update.js` is a single route shared by every role, registered on the `(protected)` Stack rather than inside a tab group, so `router.back()` returns to whichever dashboard opened it. It renders the form for `currentRole` from `components/SettingsComponents/ProfileUpdateComponents/`:

| Role | Form | Endpoint | Editable fields |
|------|------|----------|-----------------|
| reader | `UpdateReaderProfile` | `profile/update/` | username, first/last name, bio, avatar |
| admin | `UpdateAdminProfile` | `admin-profile/update/` | admin username, avatar |
| moderator | `UpdateModeratorProfile` | `moderator-profile/update/` | mod username, avatar |
| author | `UpdateAuthorProfile` | `author-profile/update/` | author username, pen name, bio, show real name, avatar |
| free_author | `UpdateFreeAuthorProfile` | `free-author-profile/update/` | author username, pen name, first/last name, bio, show real name, publicly visible, avatar |

Authors can't edit first/last name by design — it's tied to their contract. On save, each form calls `updateUser({ ...user, <role>_profile })`, which keeps `currentRole` and refreshes `currentProfile`.

### Image uploads
Use `appendImage(formData, field, asset)` from `utils/imageUpload.js` with the full expo-image-picker asset. On web it appends the asset's `File`; on native it appends `{ uri, name, type }`. Appending `{ uri, name, type }` on web sends the string `"[object Object]"`, which the server currently accepts and saves.

### Auth persistence
Access tokens last 1 day and refresh tokens 30 days; refresh tokens rotate on every use. Session logic lives in `utils/session.js`.

On startup, `app/_layout.js` calls `restoreSession()`, which reads the stored tokens and user from AsyncStorage and validates the access token with `/me/`:
- **200** — `setAuth` with the fresh user from `/me/` (so balances and profiles are current)
- **401** — refreshes via `auth/refresh/` and saves both returned tokens, then calls `/me/` again with the new access token and uses that fresh user (falls back to the cached user if that call fails, still keeping the new tokens). If the refresh token is rejected (400/401), `clearAuth()`, so `app/index.js` shows the start screen
- **5xx / network failure** — keeps the cached session so offline or a server hiccup doesn't log the user out
- The saved `current_role` is restored after `setAuth`

Because it calls `/me/` (including after a startup refresh), the daily login reward and the `login` `DailyActivity` row fire on app open, same as Vite.

**Mid-session:** `installAuthenticatedFetch()` (called at module scope in `app/_layout.js`) wraps `global.fetch`. Every request gets `X-Client-Platform` (`expo_ios`, `expo_android` or `expo_web`, stored as `DailyActivity`/`Event.platform`). When a `Bearer` request gets a 401, it refreshes once (concurrent 401s share one refresh) and retries; auth endpoints are skipped. `hooks/useShelf.js` still calls `clearAuth()` if a 401 makes it through.

**Expo → Vite handoff:** `sendToVite()` in `utils/authHandoff.js` adds `&role=<currentRole>` so Vite opens in the role the user was using here (Vite falls back to the default role if the user lacks that profile).

Whenever auth is cleared while on a protected route (expired token, logged-out deep link on web), `app/(protected)/_layout.js` redirects to the start screen (`/`). The logout button navigates to `/auth/login` itself.

A persistent `isLoading` flag plus a `setAuthReady()` action in the auth store, combined with an auth check + redirect in `app/index.js`, prevents a logout-on-reload bug that occurred when the app briefly rendered the landing page before AsyncStorage had finished rehydrating the token.

### Forgot password
The app has no reset screen. "Forgot password?" on `app/auth/login.js` opens the website's `/reset-password` page (`EXPO_PUBLIC_VITE_URL`) with `expo-web-browser`; the reset email links there too. The user resets on the website, then logs in here.

### Email verification
Unverified users can browse, shelve books and follow authors; reading chapters and earning/spending currency need a verified email (server returns 403 `verification_required`). Mirrors Vite:
- **Banner:** `components/VerificationBanner.js` (dashboard, library, shelf, and inside the reader) — verify message + Resend (`auth/resend-verification/`). Re-checks `/me/` only on screen focus and when the app returns to the foreground (no interval: each `/me/` bumps the day's `login` `DailyActivity` count). Solid dark background so it reads on light/sepia reading themes.
- **Reader:** `useReadingSession` maps a `verification_required` 403 (read or unlock, including auto-unlock) to a `verification` chapter state; `ReadingContent` shows the message + banner instead of the unlock prompt.
- **Currency:** the promo box shows the server's verify message; the Buy Quills screen (`quill-bundles.js`) shows the message + banner instead of the Purchase on Website button when unverified.
- **Held rewards:** `StreakSection` shows "N Black Ink waiting — verify your email to claim it" from reader stats' `pending_login_reward`.
- **Deactivated accounts:** login 401 with `code: "unverified_deactivated"` → "Request reactivation" → `components/CommonComponents/ReactivationRequest.js` (email + optional note → `auth/request-reactivation/`). Admins handle it from the website's admin dashboard.

### Screens built so far
- Public book search (`(reader-tabs)/search.js`) — search bar, paginated list, filter modal (genres, content ratings, relationship tags, keywords, status toggles)
- Book detail (`(reader-tabs)/book/[id].js`) — hero section, cover image, badges, description, tags, chapter list
- Shelf book detail (`(reader-tabs)/shelf/[id].js`) — same layout plus Continue Reading, for books already on the shelf

Both book detail screens check `response.ok` and show "This book isn't available" (404), "Couldn't load this book", or "Unable to connect" with a back button instead of rendering an error body.

### Shelf search and sort
The shelf (`(reader-tabs)/shelf.js`) loads the whole shelf in one request, so search and sort run on the device. It reuses the library's `SearchBar`, `OrderButton` (with a wider `style` override so longer labels fit) and `OrderModal`.

- **Search** matches book title or author name (pen name / author username), case-insensitive; no matches shows "No books match your search."
- **Sort options:** Recently read (server order: last read, then added), Least recently read (never-read books last), Recently added, Oldest added, Title A – Z, Title Z – A — uses each entry's `last_read_at` / `started_at`.
- **Default order** is a reading setting: Settings → Reading Settings → "Default shelf order" saves `shelf_sort` to the profile (`PATCH user/reading-preferences/`, same as theme and font size, via `readingSettingsStore.setShelfSort`). The shelf starts on that default every time it's focused; its own sort button is a one-off and isn't saved.

### Chapter status and hidden books
`components/ShelfComponents/ChapterList.js` (used by both book detail screens) matches each chapter to the reader's `is_unlocked` / `is_read` from the book's `reading_sequence`:

| Chapter | Shows |
|---|---|
| Read (free or paid) | Check mark + "Read" |
| Unlocked, not read | Open lock + "Unlocked" (no price) |
| Free | "Free" badge |
| Locked, book visible | Quill price |
| Locked, book hidden | "No longer available" |

When a book is hidden -- by an admin, or because its author left or deleted their account (`unlocks_available: false` from the reader book detail) -- readers who already have it keep free and unlocked chapters but can't unlock new ones:
- `components/ShelfComponents/UnavailableNotice.js` shows a banner at the top of both book detail screens (teal `#7ec8a0`, same as the COMPLETE badge).
- In the reader, `hooks/useReadingSession.js` turns a 403 `unavailable` response (from read or unlock, including auto-unlock) into an `unavailable` chapter state, and `ReadingContent` shows the server's message with a lock instead of the unlock prompt.

### Reader protection (screenshots and copying)
- `hooks/useChapterScreenProtection.js`, called from `reading.js` while the reader is focused (`expo-screen-capture`, native module — app version 1.0.1+). Android: screenshots/recordings blocked (FLAG_SECURE). iOS 13+: captures come out blank; on a screenshot the app shows a warning and reports it (`books/reader/chapters/<id>/screenshot/` → statsApp `Event` `chapter_screenshot`). Web can't block screenshots. The rest of the app can be screenshotted.
- Chapter text can't be selected/copied: `ReadingContent` sets `defaultTextProps={{ selectable: false }}` (native) and `userSelect: 'none'` (web).
- `app.json` `runtimeVersion` policy is `appVersion`, so JS updates only reach builds with the same version — don't ship native-module code to older builds via `eas update`.

### App links and "Get the app"
- `app.json`: iOS `associatedDomains` (`applinks:app.noveleshelf.com`) and Android `intentFilters` (https, `app.noveleshelf.com`, `autoVerify`). Links to app.noveleshelf.com open the app when installed (expo-router maps the path, e.g. `/handoff`, `/book/<id>`), otherwise the web app.
- Verification files: `public/.well-known/apple-app-site-association` (Team ID `QBX59923MD`) and `public/.well-known/assetlinks.json` (EAS keystore SHA-256; add the Play App Signing SHA-256 after the first Play upload). They're copied into the web export and must be served from app.noveleshelf.com as JSON with no redirects — the iFast `.htaccess` for app.noveleshelf.com forces JSON for both files and falls back to `index.html` for app routes.
- `components/CommonComponents/GetTheAppBanner.js` (root `_layout.js`): Expo **web** on phones only — "Get the app" / "Keep using the web" (dismiss remembered in localStorage), never over the reader. Hidden until `EXPO_PUBLIC_APP_STORE_URL` / `EXPO_PUBLIC_PLAY_STORE_URL` are set (commented out in `.env` until the store listings are live).

### iOS library and the shelf
The server leaves E/X books out of the iOS app's library, search, featured, author pages and rating filter (`X-Client-Platform: expo_ios`; `booksApp/platform_filters.py`). Books on the shelf stay readable everywhere. A non-owner opening an E/X book on iOS (e.g. from a link or notification) gets "This book isn't available." Android and web are unfiltered.

### Report and block
`components/SafetyComponents/` (Apple guideline 1.2 / Google UGC policy):
- `BookSafetyActions` at the bottom of `book/[id].js` and `shelf/[id].js` (hidden on your own books): **Report this book** (`ReportBookModal` — reason + note → `books/reader/books/<id>/report/`) and **Block author** (`BlockAuthorButton`, inline two-step confirm → `user/blocks/`).
- Author page: Block author at the bottom; a blocked author's page shows "You blocked this author" + Unblock (server returns `is_blocked`).
- Settings → **Blocked Authors** (`SettingsComponents/BlockedAuthorsSection.js`, reader settings): list + Unblock, refreshed on focus.
- Blocking hides the author's books/author page from that reader's library and search and unfollows them; shelf books stay. `useLibrarySearch` and the author page send the access token so the server knows who's asking.

### Account deletion
Settings → `components/SettingsComponents/DeleteAccountSection.js` (Apple 5.1.1(v)). Based on the user's profiles, not the role they're viewing as. Confirms inline ("tap again") rather than `Alert`/`window.confirm`, so it behaves the same on web and native.
- **Readers, admins, moderators:** password → `user/delete-account/`. The server anonymizes the account; the app clears auth and returns to `/`.
- **Super admins:** a note that they can't delete.
- **Authors (paid or free):** a request instead (`user/author-exit-request/`): "Stop being an author and keep my reader account" (asks paid / free / both when they have both profiles, and notes their books will be hidden from new readers) or "Delete my whole account". An admin completes it on the website. Rejoining as an author is requested from the website dashboard.

---

## Currently wired up (`utils/api.js` `ENDPOINTS`)

Groups in the Expo `ENDPOINTS` object (full URLs, built from `EXPO_PUBLIC_DB_API`):
```javascript
auth: { login, register, logout, refresh, me, updateProfile, adminProfileUpdate,
        authorProfileUpdate, freeAuthorProfileUpdate, moderatorProfileUpdate,
        createHandoffToken, exchangeHandoffToken, readingPreferencesUpdate,
        resendVerification, requestReactivation, deleteAccount, authorExitRequest }
books: { public, single, referenceData, authorDetail }
currency: { listQuillBundles, redeemPromoCode, redeemReferralCode, adminGiftCurrency, adminCreatePromoCode }
reader: { addBook, readerShelf, stats, bookDetail, chapterRead, chapterUnlock,
          chapterScreenshot, reportBook, setAutoUnlock }
blocks: { list, block, unblock }
follow: { list, status, unfollow }
pushNotifications: { token }
notifications: { list, markRead, markAllRead }
author: { stats }
admin: { listUsers }
```

Wallet balances come from every `/me/` response. When adding a screen, check `noveleshelf-server`'s READMEs for what's available before assuming something needs to be built server-side, and add new endpoints here rather than inlining URLs.

---

## Token Handling Reference

**Login (capture tokens from response):**
```javascript
const response = await fetch('http://localhost:8000/api/auth/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
});

const data = await response.json();
const accessToken = data.tokens.access;
const refreshToken = data.tokens.refresh;
```

**Store tokens (Expo — AsyncStorage/SecureStore):**
```javascript
import * as SecureStore from 'expo-secure-store';

await SecureStore.setItemAsync('access_token', accessToken);
await SecureStore.setItemAsync('refresh_token', refreshToken);
```

**Authenticated API call:**
```javascript
const accessToken = await SecureStore.getItemAsync('access_token');

const response = await fetch('http://localhost:8000/api/auth/me/', {
    headers: {
        'Authorization': `Bearer ${accessToken}`
    }
});
```

**Token refresh (access token expires in 1 day; the app does this in `utils/session.js` — save the returned `refresh` too, the old one is blacklisted):**
```javascript
const refreshToken = await SecureStore.getItemAsync('refresh_token');

const response = await fetch('http://localhost:8000/api/auth/refresh/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh: refreshToken })
});

const data = await response.json();
await SecureStore.setItemAsync('access_token', data.access);
await SecureStore.setItemAsync('refresh_token', data.refresh);
```

**Logout:**
```javascript
await SecureStore.deleteItemAsync('access_token');
await SecureStore.deleteItemAsync('refresh_token');
```

> **Note:** the actual app uses Zustand + AsyncStorage for the auth store (see Tech Stack above), not raw `SecureStore` calls scattered through components. The snippets above are kept as a quick reference for the underlying token mechanics, not a description of exactly how the code is organized — check `store/authStore.js` for the real implementation pattern.

---

## Known gaps / not yet decided

- Reader library, chapter read/unlock, and follow system are built server-side but not yet wired into this app's `ENDPOINTS` or any screen.
- Wallet balance display — data is available on every `/me/` call, no UI surfaces it yet.
- Scope of "light" author/admin/mod functionality in-app hasn't been finalized.
- **Notifications screen** (`(reader-tabs)/notifications.js`, opened from the reader dashboard bell) lists in-app notifications, but book/chapter publish events only send a push and don't create in-app rows, and the list has no `book_id`, so tapping an item doesn't navigate. Pull-to-refresh doesn't work (`ScrollView` needs a `RefreshControl`), only the newest 20 load, and the bell is only on the reader dashboard. Tapping a *push* notification does open the book (`NotificationNavigation` in `app/_layout.js`, native only).
- **Reading settings don't reset on logout.** `readingSettingsStore.hydrateFromProfile` only runs once per app session (`hydrated` flag), so if a different account logs in on the same device without restarting the app, it keeps the previous user's theme, font size and default shelf order until restart.
- **Silent fetch failures in the library.** `hooks/useLibrarySearch.js` doesn't surface errors, so a failed request shows an empty list instead of an error. (The shelf now shows "Unable to load your shelf" / "Unable to connect".)
- **Moderator username key.** `getProfileForRole()` normalizes moderators with `moderator_username`, but the serializer field is `mod_username`, so `currentProfile.username` is `null` for moderators. `ProfileSection` reads `mod_username` directly, so it isn't visible yet.

---

[← Back to Repository README](../README.md)