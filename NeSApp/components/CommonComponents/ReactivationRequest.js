// components/CommonComponents/ReactivationRequest.js
//
// Mirrors Vite's AuthComponents/ReactivationRequest. Shown on the login
// screen when the server says the account was deactivated for not verifying
// (code: "unverified_deactivated"). Sends the request to every admin
// (auth/request-reactivation/); an admin then reactivates the account from
// the website and a new verification email goes out.
import { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import GradientButton from '../GradientButton';
import { colors } from '../../constants/colors';
import { fonts } from '../../constants/fonts';
import { ENDPOINTS } from '../../utils/api';

export default function ReactivationRequest({ email: initialEmail = '' }) {
    const [email, setEmail] = useState(initialEmail);
    const [note, setNote] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const handleSubmit = async () => {
        setError('');

        if (!email.trim()) {
            setError('Please enter your email address.');
            return;
        }

        setIsLoading(true);
        try {
            const response = await fetch(ENDPOINTS.auth.requestReactivation, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email: email.trim(), note: note.trim() }),
            });
            const data = await response.json().catch(() => ({}));

            if (response.ok) {
                setMessage(data.message || 'Thanks. An admin will review your request.');
            } else {
                setError(data.error || 'Could not send your request. Please try again.');
            }
        } catch (err) {
            console.error('Reactivation request error:', err);
            setError('Unable to connect. Please try again.');
        } finally {
            setIsLoading(false);
        }
    };

    if (message) {
        return <Text style={styles.success}>{message}</Text>;
    }

    return (
        <View style={styles.container}>
            <TextInput
                style={styles.input}
                placeholder="reader@example.com"
                placeholderTextColor={colors.secondary}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
            />

            <TextInput
                style={[styles.input, styles.noteInput]}
                placeholder="Anything you'd like the admin to know? (optional)"
                placeholderTextColor={colors.secondary}
                value={note}
                onChangeText={setNote}
                multiline
                maxLength={500}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <GradientButton
                title={isLoading ? 'Sending...' : 'Request Reactivation'}
                onPress={isLoading ? undefined : handleSubmit}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        width: '100%',
        marginTop: 16,
        gap: 10,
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
    error: {
        color: colors.secondary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textAlign: 'center',
    },
    success: {
        color: colors.tertiary,
        fontFamily: fonts.meriendaRegular,
        fontSize: 13,
        textAlign: 'center',
        marginTop: 16,
    },
});
