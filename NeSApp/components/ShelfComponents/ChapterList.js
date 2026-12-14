import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { CheckCircle, LockOpen } from 'lucide-react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { formatPublishedDate } from '../../utils/formatDate';

// Shared between shelf/[id] (already-on-shelf reading list) and book/[id]
// (pre-shelf browsing). `disabled` covers the book/[id] case where the
// reader isn't logged in or hasn't added the book to their shelf yet —
// rows render with the same badges/cost but don't navigate.
//
// `readingSequence` (from the reader book detail) carries this reader's
// is_unlocked / is_read per chapter, so a row can show a check mark (read)
// or "Unlocked" instead of the Quill price. `unlocksAvailable` is false for
// hidden books: locked chapters show "No longer available" instead of a price.
export default function ChapterList({
    chapters,
    onChapterPress,
    disabled = false,
    readingSequence = [],
    unlocksAvailable = true,
}) {
    if (!chapters?.length) {
        return null;
    }

    const statusById = {};
    (readingSequence || []).forEach((item) => {
        if (item.type === 'chapter') {
            statusById[item.id] = {
                isUnlocked: Boolean(item.is_unlocked),
                isRead: Boolean(item.is_read),
            };
        }
    });

    const renderChapterStatus = (chapter) => {
        const { isUnlocked = false, isRead = false } =
            statusById[chapter.id] || {};

        if (isRead) {
            return (
                <View style={styles.statusRow}>
                    <CheckCircle color={colors.tertiary} size={16} />
                    <Text style={styles.statusRead}>Read</Text>
                </View>
            );
        }

        if (chapter.is_free || chapter.unlock_cost <= 0) {
            return null;
        }

        if (isUnlocked) {
            return (
                <View style={styles.statusRow}>
                    <LockOpen color={colors.faded} size={14} />
                    <Text style={styles.statusUnlocked}>Unlocked</Text>
                </View>
            );
        }

        if (!unlocksAvailable) {
            return (
                <Text style={styles.statusUnavailable}>
                    No longer available
                </Text>
            );
        }

        return (
            <Text style={styles.chapterCost}>
                {chapter.unlock_cost} 🪶
            </Text>
        );
    };

    return (
        <View style={styles.section}>
            <Text style={styles.sectionTitle}>Chapters</Text>

            {chapters.map((chapter) => (
                <TouchableOpacity
                    key={chapter.id}
                    style={[styles.chapterRow, disabled && styles.chapterRowDisabled]}
                    onPress={() => onChapterPress(chapter)}
                    disabled={disabled}
                >
                    <Text style={styles.chapterNumber}>
                        Ch. {chapter.chapter_number}
                    </Text>

                    <View style={styles.chapterInfo}>
                        <Text style={styles.chapterTitle} numberOfLines={1}>
                            {chapter.display_title ??
                                chapter.title ??
                                `Chapter ${chapter.chapter_number}`}
                        </Text>

                        <View style={styles.metaRow}>
                            {chapter.word_count > 0 && (
                                <Text style={styles.metaText}>
                                    {chapter.word_count.toLocaleString()} words
                                </Text>
                            )}

                            {chapter.is_free && (
                                <View style={[styles.badge, styles.badgeFree]}>
                                    <Text
                                        style={[
                                            styles.badgeText,
                                            styles.badgeTextFree,
                                        ]}
                                    >
                                        Free
                                    </Text>
                                </View>
                            )}

                            {chapter.is_new && (
                                <View style={[styles.badge, styles.badgeNew]}>
                                    <Text
                                        style={[
                                            styles.badgeText,
                                            styles.badgeTextNew,
                                        ]}
                                    >
                                        New
                                    </Text>
                                </View>
                            )}

                            {chapter.is_final && (
                                <View
                                    style={[styles.badge, styles.badgeFinal]}
                                >
                                    <Text
                                        style={[
                                            styles.badgeText,
                                            styles.badgeTextFinal,
                                        ]}
                                    >
                                        Final
                                    </Text>
                                </View>
                            )}
                        </View>

                        {chapter.published_at && (
                            <Text style={styles.chapterPublishedDate}>
                                Published{' '}
                                {formatPublishedDate(chapter.published_at)}
                            </Text>
                        )}
                    </View>

                    {renderChapterStatus(chapter)}
                </TouchableOpacity>
            ))}
        </View>
    );
}

const styles = StyleSheet.create({
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        color: colors.primary,
        fontFamily: fonts.meriendaBold,
        fontSize: 13,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 10,
    },
    chapterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#2a2c3e',
        gap: 12,
    },
    chapterRowDisabled: {
        opacity: 0.55,
    },
    chapterNumber: {
        color: colors.primary,
        fontFamily: fonts.meriendaBold,
        fontSize: 12,
        width: 40,
    },
    chapterInfo: {
        flex: 1,
    },
    chapterTitle: {
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
    },
    metaRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginTop: 4,
        flexWrap: 'wrap',
    },
    metaText: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 11,
    },
    badge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    badgeFree: {
        backgroundColor: colors.chapterFree,
    },
    badgeNew: {
        backgroundColor: colors.chapterNew,
    },
    badgeFinal: {
        backgroundColor: colors.chapterFinal,
    },
    badgeText: {
        fontFamily: fonts.meriendaBold,
        fontSize: 9,
        textTransform: 'uppercase',
    },
    badgeTextFree: {
        color: colors.tertiary,
    },
    badgeTextNew: {
        color: colors.altTertiary,
    },
    badgeTextFinal: {
        color: colors.secondary,
    },
    chapterPublishedDate: {
        color: colors.primary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 11,
        marginTop: 2,
    },
    chapterCost: {
        color: colors.primary,
        fontFamily: fonts.meriendaBold,
        fontSize: 13,
    },
    statusRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    statusRead: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaBold,
        fontSize: 11,
    },
    statusUnlocked: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 11,
    },
    statusUnavailable: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 11,
        maxWidth: 90,
        textAlign: 'right',
    },
});