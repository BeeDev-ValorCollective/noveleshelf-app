// components/CommonComponents/GetTheAppBanner.js
//
// Expo WEB only, phone browsers only: offers the native app, or lets the
// reader keep going on the web. Pairs with universal / app links
// (app.json associatedDomains + intentFilters, public/.well-known/*):
// when the app IS installed, app.noveleshelf.com links (including Vite's
// sendToExpo handoff) open the app directly and this site never loads.
// So anyone seeing this banner on a phone most likely doesn't have the app.
//
// Hidden until the store URLs are set -- until the apps are live in the
// stores, EXPO_PUBLIC_APP_STORE_URL / EXPO_PUBLIC_PLAY_STORE_URL stay unset
// and nobody is pointed at the stores. Desktop browsers never see it.
import { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform, Linking } from 'react-native';
import { usePathname } from 'expo-router';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

const APP_STORE_URL = process.env.EXPO_PUBLIC_APP_STORE_URL;
const PLAY_STORE_URL = process.env.EXPO_PUBLIC_PLAY_STORE_URL;
const DISMISS_KEY = 'nes_get_app_banner_dismissed';

function getStoreUrl() {
    if (Platform.OS !== 'web' || typeof navigator === 'undefined') return null;
    const ua = navigator.userAgent || '';
    // iPadOS reports itself as Mac -- touch points tell them apart.
    const isIOS =
        /iPhone|iPad|iPod/.test(ua) ||
        (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
    if (isIOS) return APP_STORE_URL || null;
    if (/Android/.test(ua)) return PLAY_STORE_URL || null;
    return null;
}

function wasDismissed() {
    try {
        return window.localStorage.getItem(DISMISS_KEY) === '1';
    } catch {
        return false;
    }
}

export default function GetTheAppBanner() {
    const pathname = usePathname();
    const [storeUrl, setStoreUrl] = useState(null);

    useEffect(() => {
        if (!wasDismissed()) setStoreUrl(getStoreUrl());
    }, []);

    // Not over the reader -- it would cover the chapter nav row.
    if (!storeUrl || pathname?.includes('reading')) return null;

    const dismiss = () => {
        try {
            window.localStorage.setItem(DISMISS_KEY, '1');
        } catch {
            // Private mode etc. -- just hide it for this visit.
        }
        setStoreUrl(null);
    };

    return (
        <View style={styles.banner}>
            <Text style={styles.text}>Novel eShelf reads best in the app.</Text>
            <View style={styles.actions}>
                <TouchableOpacity style={styles.getButton} onPress={() => Linking.openURL(storeUrl)}>
                    <Text style={styles.getButtonText}>Get the app</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={dismiss}>
                    <Text style={styles.stayText}>Keep using the web</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    banner: {
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: 12,
        backgroundColor: '#1a1c2e',
        borderWidth: 1,
        borderColor: colors.secondary,
        borderRadius: 12,
        padding: 14,
        gap: 10,
    },
    text: {
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        flexWrap: 'wrap',
    },
    getButton: {
        backgroundColor: colors.secondary,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 8,
    },
    getButtonText: {
        color: colors.background,
        fontFamily: fonts.meriendaBold,
        fontSize: 13,
    },
    stayText: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textDecorationLine: 'underline',
    },
});
