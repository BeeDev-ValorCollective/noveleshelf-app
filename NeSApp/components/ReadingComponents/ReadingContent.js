import { View, Text, ScrollView, ActivityIndicator, StyleSheet, useWindowDimensions } from 'react-native';
import RenderHTML from 'react-native-render-html';
import { Lock } from 'lucide-react-native';
import { colors } from '../../constants/colors';
import VerificationBanner from '../VerificationBanner';
import { fonts } from '../../constants/fonts';

export default function ReadingContent({
    title,
    isBusy,
    isLocked,
    unavailableMessage = null,
    verificationMessage = null,
    content,
    themeColors,
    fontSize,
}) {
    const { width } = useWindowDimensions();

    return (
        <ScrollView
            style={[styles.contentScroll, { backgroundColor: themeColors.background }]}
            // noCopy: chapter text can't be selected/copied (web needs the
            // CSS userSelect; native Text is controlled by defaultTextProps below).
            contentContainerStyle={[styles.contentContainer, styles.noCopy]}
        >
            <Text style={[styles.itemTitle, { color: themeColors.text }]}>
                {title}
            </Text>

            {isBusy ? (
                <ActivityIndicator
                    color={colors.primary}
                    style={{ marginTop: 40 }}
                />
            ) : isLocked ? (
                <View style={styles.lockedState}>
                    <Lock color={colors.secondary} size={32} />
                    <Text style={styles.lockedText}>This chapter is locked.</Text>
                </View>
            ) : verificationMessage ? (
                <View style={styles.lockedState}>
                    <Text style={[styles.lockedText, styles.unavailableText]}>
                        {verificationMessage}
                    </Text>
                    <VerificationBanner compact />
                </View>
            ) : unavailableMessage ? (
                <View style={styles.lockedState}>
                    <Lock color={colors.secondary} size={32} />
                    <Text style={[styles.lockedText, styles.unavailableText]}>
                        {unavailableMessage}
                    </Text>
                </View>
            ) : (
                <RenderHTML
                    contentWidth={width - 40}
                    source={{ html: content || '' }}
                    defaultTextProps={{ selectable: false }}
                    baseStyle={{
                        ...styles.htmlBase,
                        color: themeColors.text,
                        fontSize,
                    }}
                    ignoredStyles={['color', 'backgroundColor']}
                />
            )}
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    contentScroll: {
        flex: 1,
    },
    contentContainer: {
        padding: 20,
        paddingBottom: 40,
    },
    // Ignored on native (no text selection there anyway once selectable=false).
    noCopy: {
        userSelect: 'none',
        WebkitUserSelect: 'none',
    },
    itemTitle: {
        color: colors.headerText,
        fontFamily: fonts.fredericka,
        fontSize: 20,
        marginBottom: 16,
    },
    htmlBase: {
        color: colors.headerText,
        fontFamily: fonts.meriendaRegular,
        fontSize: 18,
        lineHeight: 26,
    },
    lockedState: {
        alignItems: 'center',
        marginTop: 60,
        gap: 12,
    },
    lockedText: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 14,
    },
    unavailableText: {
        textAlign: 'center',
        paddingHorizontal: 20,
    },
});