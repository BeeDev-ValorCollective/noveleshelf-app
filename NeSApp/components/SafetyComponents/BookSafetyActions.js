// components/SafetyComponents/BookSafetyActions.js
//
// "Report this book" + "Block author" row at the bottom of the book detail
// and shelf book screens. Hidden on the reader's own books.
import { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import ReportBookModal from './ReportBookModal';
import BlockAuthorButton from './BlockAuthorButton';

export default function BookSafetyActions({ book, isOwnBook }) {
    const [reportOpen, setReportOpen] = useState(false);
    const [blockedMessage, setBlockedMessage] = useState('');

    if (!book || isOwnBook) return null;

    const authorName = book.author?.display_name;

    return (
        <View style={styles.container}>
            {blockedMessage ? (
                <Text style={styles.blocked}>{blockedMessage}</Text>
            ) : null}

            <View style={styles.row}>
                <TouchableOpacity onPress={() => setReportOpen(true)}>
                    <Text style={styles.link}>Report this book</Text>
                </TouchableOpacity>

                {book.author?.user_id && !blockedMessage ? (
                    <BlockAuthorButton
                        userId={book.author.user_id}
                        authorName={authorName}
                        onChange={(nowBlocked) => {
                            if (nowBlocked) {
                                setBlockedMessage(
                                    `You blocked ${authorName || 'this author'}. Their books won't appear in your library or search. Unblock them anytime in Settings.`
                                );
                            }
                        }}
                    />
                ) : null}
            </View>

            <ReportBookModal
                visible={reportOpen}
                bookId={book.id}
                bookTitle={book.title}
                onClose={() => setReportOpen(false)}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: 'rgba(255,255,255,0.1)',
        gap: 10,
    },
    row: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 20,
        alignItems: 'flex-start',
    },
    link: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textDecorationLine: 'underline',
    },
    blocked: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        lineHeight: 20,
    },
});
