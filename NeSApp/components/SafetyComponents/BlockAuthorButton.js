// components/SafetyComponents/BlockAuthorButton.js
//
// Block / unblock an author (Apple guideline 1.2 / Google UGC policy).
// Blocking hides their books and author page from this reader's library,
// search and featured lists and unfollows them; books already on the shelf
// stay readable. Server: user/blocks/ (userApp/blocking.py).
// Inline two-step confirm -- no Alert / window.confirm differences between
// web and native.
//
// Props: userId (author's user id) or authorUsername; authorName for the
// copy; isBlocked to show Unblock instead; onChange(isBlockedNow).
import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ENDPOINTS } from '../../utils/api';
import useAuthStore from '../../store/authStore';

export default function BlockAuthorButton({ userId, authorUsername, authorName, isBlocked = false, onChange }) {
    const [confirming, setConfirming] = useState(false);
    const [working, setWorking] = useState(false);
    const [error, setError] = useState('');

    const name = authorName || 'this author';

    const request = async (url, options) => {
        const { accessToken } = useAuthStore.getState();
        const response = await fetch(url, {
            ...options,
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
        });
        const data = await response.json().catch(() => ({}));
        return { response, data };
    };

    const block = async () => {
        setWorking(true);
        setError('');
        try {
            const { response, data } = await request(ENDPOINTS.blocks.block, {
                method: 'POST',
                body: JSON.stringify(userId ? { user_id: userId } : { author_username: authorUsername }),
            });
            if (response.ok) {
                setConfirming(false);
                onChange?.(true, data.user_id);
            } else {
                setError(data.error || 'Could not block this author.');
            }
        } catch (err) {
            console.error('Block author error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setWorking(false);
        }
    };

    const unblock = async () => {
        if (!userId) return;
        setWorking(true);
        setError('');
        try {
            const { response, data } = await request(ENDPOINTS.blocks.unblock(userId), { method: 'DELETE' });
            if (response.ok) {
                onChange?.(false, userId);
            } else {
                setError(data.error || 'Could not unblock this author.');
            }
        } catch (err) {
            console.error('Unblock author error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setWorking(false);
        }
    };

    if (isBlocked) {
        return (
            <View>
                <TouchableOpacity onPress={unblock} disabled={working}>
                    <Text style={styles.link}>{working ? 'Unblocking...' : `Unblock ${name}`}</Text>
                </TouchableOpacity>
                {error ? <Text style={styles.error}>{error}</Text> : null}
            </View>
        );
    }

    if (!confirming) {
        return (
            <TouchableOpacity onPress={() => setConfirming(true)}>
                <Text style={styles.link}>Block author</Text>
            </TouchableOpacity>
        );
    }

    return (
        <View style={styles.confirmBox}>
            <Text style={styles.confirmText}>
                Block {name}? You won't see their books or author page in your library or search,
                and you'll stop following them. Books already on your shelf stay there.
            </Text>
            {error ? <Text style={styles.error}>{error}</Text> : null}
            <View style={styles.confirmActions}>
                <TouchableOpacity style={[styles.dangerButton, working && styles.disabled]} onPress={block} disabled={working}>
                    <Text style={styles.dangerButtonText}>{working ? 'Blocking...' : 'Yes, block'}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setConfirming(false)}>
                    <Text style={styles.cancel}>Cancel</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    link: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textDecorationLine: 'underline',
    },
    confirmBox: {
        borderWidth: 1,
        borderColor: colors.secondary,
        borderRadius: 10,
        padding: 12,
        gap: 10,
        marginTop: 6,
    },
    confirmText: {
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        lineHeight: 20,
    },
    confirmActions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
    },
    dangerButton: {
        backgroundColor: colors.secondary,
        borderRadius: 10,
        paddingHorizontal: 14,
        paddingVertical: 9,
    },
    dangerButtonText: {
        color: colors.background,
        fontFamily: fonts.meriendaBold,
        fontSize: 13,
    },
    disabled: {
        opacity: 0.6,
    },
    cancel: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textDecorationLine: 'underline',
    },
    error: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 12,
        marginTop: 4,
    },
});
