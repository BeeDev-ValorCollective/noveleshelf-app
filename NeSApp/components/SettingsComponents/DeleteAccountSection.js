// components/SettingsComponents/DeleteAccountSection.js
//
// Account deletion -- Apple requires apps that allow sign-up to let users
// delete their account in the app (Guideline 5.1.1(v)). Mirrors Vite's
// ProfileComponents/DeleteAccountSection. Server: userApp/account_deletion.py
// (deletion anonymizes the account).
//  - Readers, admins, moderators: instant, password-confirmed.
//  - Super admins: can't delete (keeps at least one admin).
//  - Authors (paid or free): by request -- stop being an author and keep the
//    reader account, or delete the whole account once their author business
//    is wrapped up.
// Based on the user's profiles, not the role they're currently viewing as.
// Uses an inline confirm (no window.confirm / Alert differences on web vs native).
import { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ENDPOINTS } from '../../utils/api';
import useAuthStore from '../../store/authStore';

const AUTHOR_REASON =
    "Author accounts can't be deleted instantly. We first need to wrap up your " +
    "author business with us (your books, readers who've purchased your chapters, " +
    'and any earnings owed to you). Send a request and our team will contact you to finish it.';

// Client decision (Dec 8): leaving always hides the author's books.
const BOOKS_HIDDEN_NOTE =
    'Your books will be hidden from new readers. Readers who already have them ' +
    "keep the chapters they've unlocked.";

export default function DeleteAccountSection() {
    const router = useRouter();
    const user = useAuthStore((state) => state.user);
    const accessToken = useAuthStore((state) => state.accessToken);

    const [isOpen, setIsOpen] = useState(false);
    const [password, setPassword] = useState('');
    const [note, setNote] = useState('');
    const [requestType, setRequestType] = useState('leave_platform');
    // Only asked when they have both a paid and a free author profile.
    const [authorType, setAuthorType] = useState('');
    const [confirmStep, setConfirmStep] = useState(false);
    const [isWorking, setIsWorking] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    if (!user) return null;

    const isSuperAdmin = Boolean(user.admin_profile?.is_super_admin);
    const isAuthor = Boolean(user.author_profile || user.free_author_profile);
    const hasBothAuthorProfiles = Boolean(user.author_profile && user.free_author_profile);

    const postJson = async (url, body) => {
        const response = await fetch(url, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${accessToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        });
        const data = await response.json().catch(() => ({}));
        return { response, data };
    };

    const close = () => {
        setIsOpen(false);
        setConfirmStep(false);
        setPassword('');
        setError('');
    };

    const handleDelete = async () => {
        setError('');
        if (!password) {
            setError('Please enter your password to confirm.');
            return;
        }
        // Two taps: first shows the final "are you sure", second deletes.
        if (!confirmStep) {
            setConfirmStep(true);
            return;
        }

        setIsWorking(true);
        try {
            const { response, data } = await postJson(ENDPOINTS.auth.deleteAccount, { password });
            if (response.ok) {
                await useAuthStore.getState().clearAuth();
                router.replace('/');
            } else {
                setConfirmStep(false);
                setError(data.error || 'Could not delete your account.');
            }
        } catch (err) {
            console.error('Delete account error:', err);
            setConfirmStep(false);
            setError('Unable to connect. Please try again.');
        } finally {
            setIsWorking(false);
        }
    };

    const handleAuthorRequest = async () => {
        setError('');
        if (!password) {
            setError('Please enter your password to confirm.');
            return;
        }
        if (requestType === 'leave_platform' && hasBothAuthorProfiles && !authorType) {
            setError('Please choose which author profile you are leaving.');
            return;
        }

        setIsWorking(true);
        try {
            const { response, data } = await postJson(ENDPOINTS.auth.authorExitRequest, {
                password,
                request_type: requestType,
                author_type:
                    requestType === 'leave_platform' && hasBothAuthorProfiles
                        ? authorType
                        : undefined,
                note,
            });
            if (response.ok) {
                setSuccess(data.message || 'Your request has been sent.');
                setPassword('');
                setNote('');
            } else {
                setError(data.error || 'Could not send your request.');
            }
        } catch (err) {
            console.error('Author exit request error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setIsWorking(false);
        }
    };

    const renderOption = (value, label, selected = requestType, onSelect = setRequestType) => (
        <TouchableOpacity
            key={value}
            style={[styles.option, selected === value && styles.optionSelected]}
            onPress={() => onSelect(value)}
        >
            <Text style={[styles.optionText, selected === value && styles.optionTextSelected]}>
                {label}
            </Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.sectionLabel}>
                {isAuthor ? 'Leave or Delete Account' : 'Delete Account'}
            </Text>

            {isSuperAdmin ? (
                <Text style={styles.note}>
                    Super admin accounts can't be deleted. Another super admin must be assigned first.
                </Text>
            ) : !isOpen ? (
                <TouchableOpacity style={styles.openButton} onPress={() => setIsOpen(true)}>
                    <Text style={styles.openButtonText}>
                        {isAuthor ? 'Leave as an author or delete my account' : 'Delete my account'}
                    </Text>
                </TouchableOpacity>
            ) : success ? (
                <Text style={styles.success}>{success}</Text>
            ) : isAuthor ? (
                <View style={styles.form}>
                    <Text style={styles.note}>{AUTHOR_REASON}</Text>

                    {renderOption('leave_platform', 'Stop being an author and keep my reader account')}
                    {requestType === 'leave_platform' && (
                        <Text style={styles.note}>{BOOKS_HIDDEN_NOTE}</Text>
                    )}
                    {renderOption('delete_account', 'Delete my whole account')}

                    {requestType === 'leave_platform' && hasBothAuthorProfiles && (
                        <View style={styles.subChoice}>
                            <Text style={styles.note}>Which author profile are you leaving?</Text>
                            {renderOption('paid', 'My paid author profile', authorType, setAuthorType)}
                            {renderOption('free', 'My free author profile', authorType, setAuthorType)}
                            {renderOption('both', 'Both', authorType, setAuthorType)}
                        </View>
                    )}

                    <TextInput
                        style={[styles.input, styles.noteInput]}
                        placeholder="Anything you'd like us to know? (optional)"
                        placeholderTextColor={colors.secondary}
                        value={note}
                        onChangeText={setNote}
                        multiline
                        maxLength={1000}
                    />
                    <TextInput
                        style={styles.input}
                        placeholder="Your password"
                        placeholderTextColor={colors.secondary}
                        value={password}
                        onChangeText={setPassword}
                        secureTextEntry
                        autoCapitalize="none"
                    />

                    {error ? <Text style={styles.error}>{error}</Text> : null}

                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[styles.dangerButton, isWorking && styles.disabled]}
                            onPress={handleAuthorRequest}
                            disabled={isWorking}
                        >
                            <Text style={styles.dangerButtonText}>
                                {isWorking ? 'Sending...' : 'Send request'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={close}>
                            <Text style={styles.cancel}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            ) : (
                <View style={styles.form}>
                    <Text style={styles.note}>
                        Deleting your account is permanent and can't be undone. You will lose:
                    </Text>
                    <Text style={styles.bullet}>• Your shelf and reading history</Text>
                    <Text style={styles.bullet}>• Any unspent Quills, Black Ink and Gold Ink in your wallet</Text>
                    <Text style={styles.bullet}>• Your profile and login</Text>
                    <Text style={styles.note}>
                        Reviews and comments you've posted stay up but no longer show your name.
                    </Text>

                    <TextInput
                        style={styles.input}
                        placeholder="Enter your password to confirm"
                        placeholderTextColor={colors.secondary}
                        value={password}
                        onChangeText={(value) => {
                            setPassword(value);
                            setConfirmStep(false);
                        }}
                        secureTextEntry
                        autoCapitalize="none"
                    />

                    {confirmStep ? (
                        <Text style={styles.error}>
                            Are you sure? Tap again to permanently delete your account.
                        </Text>
                    ) : null}
                    {error ? <Text style={styles.error}>{error}</Text> : null}

                    <View style={styles.actions}>
                        <TouchableOpacity
                            style={[styles.dangerButton, isWorking && styles.disabled]}
                            onPress={handleDelete}
                            disabled={isWorking}
                        >
                            <Text style={styles.dangerButtonText}>
                                {isWorking
                                    ? 'Deleting...'
                                    : confirmStep
                                        ? 'Yes, delete my account'
                                        : 'Permanently delete my account'}
                            </Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={close}>
                            <Text style={styles.cancel}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        paddingVertical: 16,
        borderBottomWidth: 1,
        borderBottomColor: colors.secondary,
    },
    sectionLabel: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 22,
        marginBottom: 12,
    },
    form: {
        gap: 10,
    },
    note: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        lineHeight: 20,
    },
    bullet: {
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        marginLeft: 6,
    },
    openButton: {
        alignSelf: 'flex-start',
        paddingHorizontal: 14,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.secondary,
    },
    openButtonText: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
    },
    option: {
        padding: 12,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.secondary,
    },
    optionSelected: {
        borderWidth: 2,
        borderColor: colors.tertiary,
    },
    optionText: {
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
    },
    optionTextSelected: {
        color: colors.tertiary,
    },
    input: {
        backgroundColor: '#1a1c2e',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.secondary,
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        paddingHorizontal: 14,
        paddingVertical: 12,
    },
    noteInput: {
        minHeight: 80,
        textAlignVertical: 'top',
    },
    actions: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 16,
        flexWrap: 'wrap',
    },
    dangerButton: {
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 10,
        backgroundColor: colors.secondary,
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
        fontSize: 13,
    },
    success: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        lineHeight: 20,
    },
    subChoice: {
        gap: 8,
        marginLeft: 16,
    },
});
