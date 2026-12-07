
import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';

import useAuthStore from '../../store/authStore';
import GradientButton from '../../components/GradientButton';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import PasswordInput from '../../components/CommonComponents/PasswordInput';
import ReactivationRequest from '../../components/CommonComponents/ReactivationRequest';

import {
  getTabGroupForRole,
  getDashboardRouteForRole,
} from '../../utils/roleHelpers';

const DB_API = process.env.EXPO_PUBLIC_DB_API;
const VITE_BASE_URL = process.env.EXPO_PUBLIC_VITE_URL;

// The app has no reset screen of its own -- password resets happen on the
// website (Vite /reset-password), which also handles the emailed link.
const openForgotPassword = async () => {
  try {
    await WebBrowser.openBrowserAsync(`${VITE_BASE_URL}/reset-password`);
  } catch (err) {
    console.error('Open forgot password page error:', err);
  }
};

export default function Login() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  // Deactivated for not verifying -> offer "Request reactivation" (matches Vite).
  const [isUnverifiedDeactivated, setIsUnverifiedDeactivated] = useState(false);
  const [showReactivation, setShowReactivation] = useState(false);

  const handleSubmit = async () => {
    setError('');
    setIsUnverifiedDeactivated(false);
    setShowReactivation(false);

    try {
      const response = await fetch(DB_API + 'auth/login/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      console.log('API URL:', DB_API);
      console.log('Login response:', JSON.stringify(data, null, 2));

      if (response.ok) {
        // Save authentication before navigating.
        await setAuth(
          data.user,
          data.tokens.access,
          data.tokens.refresh
        );

        // Determine the user's default login role.
        const role = data.user.default_login_role || 'reader';

        // Get the correct route group and dashboard.
        const tabGroup = getTabGroupForRole(role);
        const dashboardRoute = getDashboardRouteForRole(role);

        // Navigate to the dashboard for that role.
        router.replace(
          `/(protected)/${tabGroup}/${dashboardRoute}`
        );
      } else {
        setError(data.error || 'Login failed');
        setIsUnverifiedDeactivated(data.code === 'unverified_deactivated');
      }
    } catch (err) {
      console.error('Login error:', err);
      setError('Something went wrong. Please try again.');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome Back</Text>
      <Text style={styles.subtitle}>
        Continue your reading journey
      </Text>

      <TextInput
        style={styles.input}
        placeholder="reader@example.com"
        placeholderTextColor={colors.secondary}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <PasswordInput
        style={[styles.input, { marginBottom: 0 }]}
        containerStyle={{ marginBottom: 16 }}
        placeholder="••••••••"
        placeholderTextColor={colors.secondary}
        value={password}
        onChangeText={setPassword}
        iconColor={colors.secondary}
      />

      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : null}

      <GradientButton
        title="Sign In"
        onPress={handleSubmit}
      />

      {isUnverifiedDeactivated && !showReactivation && (
        <TouchableOpacity onPress={() => setShowReactivation(true)}>
          <Text style={styles.forgot}>Request reactivation</Text>
        </TouchableOpacity>
      )}

      {isUnverifiedDeactivated && showReactivation && (
        <ReactivationRequest email={email} />
      )}

      <TouchableOpacity
        onPress={openForgotPassword}
      >
        <Text style={styles.forgot}>
          Forgot password?
        </Text>
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => router.push('/auth/register')}
      >
        <Text style={styles.signup}>
          Don't have an account?{' '}
          <Text style={styles.signupLink}>
            Sign up
          </Text>
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    color: colors.white,
    fontSize: 28,
    fontFamily: fonts.fredericka,
    marginBottom: 8,
  },
  subtitle: {
    color: colors.secondary,
    fontSize: 16,
    fontFamily: fonts.meriendaRegular,
    fontStyle: 'italic',
    marginBottom: 32,
  },
  input: {
    width: '100%',
    backgroundColor: '#1a1c2e',
    color: colors.white,
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    fontFamily: fonts.meriendaRegular,
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  error: {
    color: colors.primary,
    marginBottom: 16,
    fontFamily: fonts.meriendaRegular,
  },
  forgot: {
    color: colors.secondary,
    marginTop: 16,
    fontFamily: fonts.meriendaRegular,
  },
  signup: {
    color: colors.white,
    marginTop: 16,
    fontFamily: fonts.meriendaRegular,
  },
  signupLink: {
    color: colors.primary,
    fontFamily: fonts.meriendaRegular,
  },
  divider: {
    color: colors.secondary,
    marginTop: 24,
    marginBottom: 16,
    fontFamily: fonts.meriendaRegular,
  },
  socialContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  socialButton: {
    backgroundColor: '#1a1c2e',
    padding: 12,
    borderRadius: 8,
    width: 120,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.secondary,
  },
  socialText: {
    color: colors.white,
    fontFamily: fonts.meriendaRegular,
  },
});
