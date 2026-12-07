import { View, Text, StyleSheet } from 'react-native';
import { Lock } from 'lucide-react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

// Shown at the top of the book detail screens (shelf/[id] and book/[id]) when
// the book has been hidden (`unlocks_available === false` from the reader
// book detail). Readers who already have it keep free + unlocked chapters.

// Same teal as the COMPLETE badge in BookHero / BookDetailHero.
const NOTICE_COLOR = '#7ec8a0';

export default function UnavailableNotice() {
    return (
        <View style={styles.notice}>
            <Lock color={NOTICE_COLOR} size={18} style={styles.icon} />
            <View style={styles.textWrap}>
                <Text style={styles.title}>
                    This book is no longer available.
                </Text>
                <Text style={styles.body}>
                    You can still read any chapters you've already unlocked
                    or that are free.
                </Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    notice: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 10,
        padding: 12,
        marginBottom: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: NOTICE_COLOR,
        backgroundColor: '#7ec8a01a',
    },
    icon: {
        marginTop: 2,
    },
    textWrap: {
        flex: 1,
    },
    title: {
        color: NOTICE_COLOR,
        fontFamily: fonts.meriendaBold,
        fontSize: 13,
        marginBottom: 2,
    },
    body: {
        color: colors.faded,
        fontFamily: fonts.meriendaRegular,
        fontSize: 12,
        lineHeight: 18,
    },
});
