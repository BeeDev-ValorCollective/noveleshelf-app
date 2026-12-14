// components/SafetyComponents/ReportBookModal.js
//
// "Report this book" (Apple guideline 1.2 / Google UGC policy). Sends
// books/reader/books/<id>/report/ -- admins are notified and review reports
// in Django admin. Reasons match booksApp BookReport.REASON_CHOICES.
import { useState } from 'react';
import { Modal, View, Text, TextInput, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ENDPOINTS } from '../../utils/api';
import useAuthStore from '../../store/authStore';

const REASONS = [
    ['sexual_content', 'Sexual content beyond its rating'],
    ['violence', 'Graphic violence beyond its rating'],
    ['hate_harassment', 'Hate or harassment'],
    ['copyright', 'Plagiarism or copyright'],
    ['spam_scam', 'Spam or scam'],
    ['other', 'Something else'],
];

export default function ReportBookModal({ visible, bookId, bookTitle, onClose }) {
    const [reason, setReason] = useState('');
    const [note, setNote] = useState('');
    const [sending, setSending] = useState(false);
    const [error, setError] = useState('');
    const [done, setDone] = useState('');

    const close = () => {
        setReason('');
        setNote('');
        setError('');
        setDone('');
        onClose();
    };

    const submit = async () => {
        setError('');
        if (!reason) {
            setError('Please choose a reason.');
            return;
        }
        setSending(true);
        try {
            const { accessToken } = useAuthStore.getState();
            const response = await fetch(ENDPOINTS.reader.reportBook(bookId), {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ reason, note }),
            });
            const data = await response.json().catch(() => ({}));
            if (response.ok) {
                setDone(data.message || 'Thanks for letting us know. Our team will review this book.');
            } else {
                setError(data.error || 'Could not send your report.');
            }
        } catch (err) {
            console.error('Report book error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setSending(false);
        }
    };

    return (
        <Modal visible={visible} transparent animationType="fade" onRequestClose={close}>
            <View style={styles.overlay}>
                <View style={styles.box}>
                    <ScrollView>
                        <Text style={styles.title}>Report this book</Text>
                        {bookTitle ? <Text style={styles.subtitle}>{bookTitle}</Text> : null}

                        {done ? (
                            <>
                                <Text style={styles.done}>{done}</Text>
                                <TouchableOpacity style={styles.primaryButton} onPress={close}>
                                    <Text style={styles.primaryButtonText}>Close</Text>
                                </TouchableOpacity>
                            </>
                        ) : (
                            <>
                                <Text style={styles.label}>What's wrong with it?</Text>
                                {REASONS.map(([value, label]) => (
                                    <TouchableOpacity
                                        key={value}
                                        style={[styles.option, reason === value && styles.optionSelected]}
                                        onPress={() => setReason(value)}
                                    >
                                        <Text style={[styles.optionText, reason === value && styles.optionTextSelected]}>
                                            {label}
                                        </Text>
                                    </TouchableOpacity>
                                ))}

                                <TextInput
                                    style={styles.input}
                                    placeholder="Anything else we should know? (optional)"
                                    placeholderTextColor={colors.altfaded}
                                    value={note}
                                    onChangeText={setNote}
                                    multiline
                                    maxLength={1000}
                                />

                                {error ? <Text style={styles.error}>{error}</Text> : null}

                                <TouchableOpacity
                                    style={[styles.primaryButton, sending && styles.disabled]}
                                    onPress={submit}
                                    disabled={sending}
                                >
                                    <Text style={styles.primaryButtonText}>
                                        {sending ? 'Sending...' : 'Send report'}
                                    </Text>
                                </TouchableOpacity>
                                <TouchableOpacity onPress={close}>
                                    <Text style={styles.cancel}>Cancel</Text>
                                </TouchableOpacity>
                            </>
                        )}
                    </ScrollView>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.6)',
        justifyContent: 'center',
        padding: 20,
    },
    box: {
        backgroundColor: '#1a1c2e',
        borderRadius: 14,
        borderWidth: 1,
        borderColor: colors.secondary,
        padding: 20,
        maxHeight: '85%',
        width: '100%',
        maxWidth: 420,
        alignSelf: 'center',
    },
    title: {
        color: colors.white,
        fontFamily: fonts.fredericka,
        fontSize: 20,
        marginBottom: 4,
    },
    subtitle: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        marginBottom: 14,
    },
    label: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        marginBottom: 8,
    },
    option: {
        padding: 11,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.altfaded,
        marginBottom: 8,
    },
    optionSelected: {
        borderColor: colors.tertiary,
        borderWidth: 2,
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
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.altfaded,
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        padding: 12,
        minHeight: 70,
        textAlignVertical: 'top',
        marginTop: 4,
        marginBottom: 10,
    },
    error: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        marginBottom: 8,
    },
    done: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
        lineHeight: 21,
        marginVertical: 12,
    },
    primaryButton: {
        backgroundColor: colors.secondary,
        borderRadius: 10,
        paddingVertical: 12,
        alignItems: 'center',
        marginBottom: 10,
    },
    primaryButtonText: {
        color: colors.background,
        fontFamily: fonts.meriendaBold,
        fontSize: 14,
    },
    disabled: {
        opacity: 0.6,
    },
    cancel: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textAlign: 'center',
        textDecorationLine: 'underline',
    },
});
