import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Linking,
} from 'react-native';
import { Mail, Shield, FileText } from 'lucide-react-native';
import * as WebBrowser from 'expo-web-browser';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';

// Privacy Policy and Terms live on the website (one policy covers the site,
// web app and mobile apps). Apple requires the privacy policy to be reachable
// inside the app; this section is on every role's Settings screen.
const VITE_BASE_URL = process.env.EXPO_PUBLIC_VITE_URL;

const openWebPage = async (path) => {
  try {
    await WebBrowser.openBrowserAsync(`${VITE_BASE_URL}${path}`);
  } catch (err) {
    console.error('Open web page error:', err);
  }
};

export default function ContactSection() {
  const email = process.env.EXPO_PUBLIC_INFO_EMAIL;

  const handleEmailPress = () => {
    Linking.openURL(`mailto:${email}`);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionLabel}>Contact</Text>

      <Pressable
        style={styles.contactMethod}
        onPress={handleEmailPress}
      >
        <Mail
          size={24}
          color={colors.secondary}
        />

        <View>
          <Text style={styles.contactTitle}>Email Us</Text>
          <Text style={styles.email}>{email}</Text>
        </View>
      </Pressable>

      <Pressable
        style={[styles.contactMethod, styles.linkRow]}
        onPress={() => openWebPage('/privacy')}
      >
        <Shield
          size={24}
          color={colors.secondary}
        />
        <Text style={styles.contactTitle}>Privacy Policy</Text>
      </Pressable>

      <Pressable
        style={[styles.contactMethod, styles.linkRow]}
        onPress={() => openWebPage('/terms')}
      >
        <FileText
          size={24}
          color={colors.secondary}
        />
        <Text style={styles.contactTitle}>Terms &amp; Conditions</Text>
      </Pressable>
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
  contactMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  contactTitle: {
    color: colors.white,
    fontFamily: fonts.fredericka,
    fontSize: 20,
    marginBottom: 4,
  },
  email: {
    color: colors.secondary,
    fontFamily: fonts.meriendaRegular,
    fontSize: 18,
    textDecorationLine: 'underline',
  },
  linkRow: {
    marginTop: 14,
  },
});