// components/SettingsComponents/BlockedAuthorsSection.js
//
// Settings → Blocked authors: everyone this reader blocked, with Unblock.
// Server: GET user/blocks/, DELETE user/blocks/<user_id>/ (userApp/blocking.py).
// Refreshes each time Settings is focused, so blocks made elsewhere show up.
import { useCallback, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ENDPOINTS } from '../../utils/api';
import useAuthStore from '../../store/authStore';

export default function BlockedAuthorsSection() {
    const [blocked, setBlocked] = useState([]);
    const [loading, setLoading] = useState(true);
    const [workingId, setWorkingId] = useState(null);
    const [error, setError] = useState('');

    const authHeaders = () => {
        const { accessToken } = useAuthStore.getState();
        return { Authorization: `Bearer ${accessToken}` };
    };

    const load = async () => {
        setError('');
        try {
            const response = await fetch(ENDPOINTS.blocks.list, { headers: authHeaders() });
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                setBlocked(data.blocked || []);
            } else {
                setError("Couldn't load your blocked authors.");
            }
        } catch (err) {
            console.error('Blocked authors fetch error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    useFocusEffect(
        useCallback(() => {
            load();
            // eslint-disable-next-line react-hooks/exhaustive-deps
        }, [])
    );

    const unblock = async (userId) => {
        setWorkingId(userId);
        setError('');
        try {
            const response = await fetch(ENDPOINTS.blocks.unblock(userId), {
                method: 'DELETE',
                headers: authHeaders(),
            });
            if (response.ok) {
                setBlocked((prev) => prev.filter((row) => row.user_id !== userId));
            } else {
                setError('Could not unblock this author.');
            }
        } catch (err) {
            console.error('Unblock author error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setWorkingId(null);
        }
    };

    return (
        <View style={styles.container}>
            <Text style={styles.sectionLabel}>Blocked Authors</Text>

            {loading ? (
                <ActivityIndicator color={colors.primary} />
            ) : blocked.length === 0 ? (
                <Text style={styles.note}>You haven't blocked anyone.</Text>
            ) : (
                blocked.map((row) => (
                    <View key={row.user_id} style={styles.row}>
                        <Text style={styles.name} numberOfLines={1}>
                            {row.names.join(' / ')}
                        </Text>
                        <TouchableOpacity
                            style={[styles.unblockButton, workingId === row.user_id && styles.disabled]}
                            onPress={() => unblock(row.user_id)}
                            disabled={workingId === row.user_id}
                        >
                            <Text style={styles.unblockText}>
                                {workingId === row.user_id ? 'Unblocking...' : 'Unblock'}
                            </Text>
                        </TouchableOpacity>
                    </View>
                ))
            )}

            {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.secondary,
        gap: 10,
    },
    sectionLabel: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 22,
        marginBottom: 2,
    },
    note: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 12,
    },
    name: {
        flex: 1,
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
    },
    unblockButton: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.tertiary,
    },
    unblockText: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
    },
    disabled: {
        opacity: 0.6,
    },
    error: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
    },
});
