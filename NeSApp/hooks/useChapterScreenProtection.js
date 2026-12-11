// hooks/useChapterScreenProtection.js
//
// Screenshot protection for the reader, active only while the reading
// screen is focused (the rest of the app can be screenshotted, e.g. to
// share a shelf or book page).
//  - Android: blocks screenshots and screen recording (FLAG_SECURE via
//    expo-screen-capture) -- the captured image comes out black / the OS
//    shows "can't take screenshot".
//  - iOS: expo-screen-capture 8 also prevents screenshots (iOS 13+) and
//    recordings (iOS 11+) -- the capture comes out blank. The OS still
//    tells us a screenshot was attempted, so we show a gentle warning and
//    report it to the server
//    (books/reader/chapters/<id>/screenshot/ -> statsApp Event
//    'chapter_screenshot', reviewed by admins in Django admin).
//  - Web: nothing can block screenshots in a browser. Copying is blocked
//    separately in ReadingContent.
// Native module: needs a native build that includes expo-screen-capture
// (app version 1.0.1+). Don't ship this to older builds via eas update.
import { useCallback, useRef } from 'react';
import { Alert, Platform } from 'react-native';
import { useFocusEffect } from 'expo-router';
import * as ScreenCapture from 'expo-screen-capture';
import { ENDPOINTS } from '../utils/api';
import useAuthStore from '../store/authStore';

const PROTECTION_KEY = 'reader';

export default function useChapterScreenProtection(chapterId) {
    // Ref so the screenshot listener reports whichever chapter is open now
    // without re-subscribing on every page turn.
    const chapterIdRef = useRef(chapterId);
    chapterIdRef.current = chapterId;

    useFocusEffect(
        useCallback(() => {
            if (Platform.OS === 'web') return undefined;

            ScreenCapture.preventScreenCaptureAsync(PROTECTION_KEY).catch((err) =>
                console.error('preventScreenCapture error:', err)
            );

            // iOS only: on Android FLAG_SECURE stops the screenshot outright,
            // and its screenshot listener would need extra media permissions.
            let subscription = null;
            if (Platform.OS === 'ios') {
                subscription = ScreenCapture.addScreenshotListener(() => {
                    Alert.alert(
                        'Screenshots not allowed',
                        "Chapters are protected for our authors. Please don't screenshot or share chapter pages."
                    );

                    const currentChapterId = chapterIdRef.current;
                    if (!currentChapterId) return;
                    const { accessToken } = useAuthStore.getState();
                    fetch(ENDPOINTS.reader.chapterScreenshot(currentChapterId), {
                        method: 'POST',
                        headers: { Authorization: `Bearer ${accessToken}` },
                    }).catch((err) => console.error('Screenshot report error:', err));
                });
            }

            return () => {
                subscription?.remove();
                ScreenCapture.allowScreenCaptureAsync(PROTECTION_KEY).catch((err) =>
                    console.error('allowScreenCapture error:', err)
                );
            };
        }, [])
    );
}
