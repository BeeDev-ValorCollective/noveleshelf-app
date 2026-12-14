// components/VerificationBanner.js
//
// Mirrors Vite's VerificationBanner: shown while the user's email isn't
// verified, with a Resend button. Unverified users can browse, shelve books
// and follow authors, but reading and earning/spending currency need a
// verified email (server/utils/verification.py).
//
// Unlike Vite (which polls /me/ on an interval), this re-checks /me/ only when
// the screen gains focus or the app returns to the foreground -- people verify
// in their email app and switch back. Each /me/ call bumps the day's 'login'
// DailyActivity count, so frequent polling would inflate stats.
import { useState, useCallback, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Mail } from 'lucide-react-native';
import { colors } from '../constants/colors';
import { fonts } from '../constants/fonts';
import { ENDPOINTS } from '../utils/api';
import useAuthStore from '../store/authStore';

export default function VerificationBanner({ compact = false }) {
    const user = useAuthStore((state) => state.user);
    const accessToken = useAuthStore((state) => state.accessToken);

    const [sending, setSending] = useState(false);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');

    const isUnverified = Boolean(user) && !user.is_verified;

    const checkVerified = useCallback(async () => {
        const state = useAuthStore.getState();
        if (!state.user || state.user.is_verified || !state.accessToken) return;

        try {
            const response = await fetch(ENDPOINTS.auth.me, {
                headers: { Authorization: `Bearer ${state.accessToken}` },
            });
            if (response.ok) {
                const data = await response.json();
                if (data.is_verified) {
                    useAuthStore.getState().updateUser({ ...state.user, ...data });
                }
            }
        } catch {
            // silent fail -- same as Vite; the next focus/foreground retries
        }
    }, []);

    // Re-check when this screen gains focus...
    useFocusEffect(
        useCallback(() => {
            checkVerified();
        }, [checkVerified])
    );

    // ...and when the app comes back to the foreground.
    useEffect(() => {
        const subscription = AppState.addEventListener('change', (next) => {
            if (next === 'active') checkVerified();
        });
        return () => subscription.remove();
    }, [checkVerified]);

    if (!isUnverified) return null;

    const handleResend = async () => {
        setSending(true);
        setError('');
        try {
            const response = await fetch(ENDPOINTS.auth.resendVerification, {
                method: 'POST',
                headers: { Authorization: `Bearer ${accessToken}` },
            });
            if (response.ok) {
                setSent(true);
            } else {
                setError('Failed to resend. Please try again.');
            }
        } catch {
            setError('Something went wrong. Please try again.');
        } finally {
            setSending(false);
        }
    };

    return (
        <View style={[styles.banner, compact && styles.bannerCompact]}>
            <View style={styles.row}>
                <Mail color={colors.tertiary} size={18} />
                <Text style={styles.text}>
                    {sent
                        ? 'Verification email sent! Please check your inbox (and spam folder).'
                        : 'Please verify your email to read and use Ink and Quills. Check your inbox and spam folder.'}
                </Text>
            </View>

            {!sent && (
                <TouchableOpacity
                    style={[styles.button, sending && styles.buttonDisabled]}
                    onPress={handleResend}
                    disabled={sending}
                >
                    <Text style={styles.buttonText}>
                        {sending ? 'Sending...' : 'Resend email'}
                    </Text>
                </TouchableOpacity>
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    banner: {
        width: '100%',
        padding: 12,
        marginBottom: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.tertiary,
        // Solid dark background so the white text stays readable inside the
        // reader on light/sepia reading themes too.
        backgroundColor: '#1a1c2e',
        gap: 10,
    },
    bannerCompact: {
        marginHorizontal: 0,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },
    text: {
        flex: 1,
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 12,
        lineHeight: 18,
    },
    button: {
        alignSelf: 'flex-start',
        paddingHorizontal: 14,
        paddingVertical: 8,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: colors.tertiary,
    },
    buttonDisabled: {
        opacity: 0.6,
    },
    buttonText: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaBold,
        fontSize: 12,
    },
    error: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 12,
    },
});
