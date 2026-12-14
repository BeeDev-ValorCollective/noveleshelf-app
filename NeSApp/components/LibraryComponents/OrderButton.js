import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

// `style` is optional and merged last -- the shelf uses it to allow a wider
// button for longer labels ("Least recently read"); the library doesn't pass it.
export default function OrderButton({ label, onPress, style }) {
    return (
        <TouchableOpacity style={[styles.orderButton, style]} onPress={onPress}>
            <Text style={styles.orderButtonText} numberOfLines={1}>
                {label}
            </Text>
            <ChevronDown color={colors.primary} size={16} />
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    orderButton: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#1a1c2e',
        borderRadius: 10,
        paddingHorizontal: 10,
        paddingVertical: 10,
        borderWidth: 1,
        borderColor: colors.secondary,
        gap: 4,
        maxWidth: 110,
    },
    orderButtonText: {
        color: colors.white,
        fontFamily: fonts.meriendaRegular,
        fontSize: 12,
        flexShrink: 1,
    },
});