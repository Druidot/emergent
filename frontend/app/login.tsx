import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  KeyboardAvoidingView, Platform, ActivityIndicator, ScrollView, Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../src/context/AuthContext';
import { useTheme } from '../src/context/ThemeContext';
import { LogIn, UserPlus } from 'lucide-react-native';
import { useRouter } from 'expo-router';

const BIRD_LOGO = 'https://static.prod-images.emergentagent.com/jobs/7e45ec06-7110-4a9e-b81c-678ad3ea7cdc/images/4fdc84ea76fcb67ebc5adf4d911b42ef02e23bc6ab289fdb1943ad5f3181de28.png';

export default function LoginScreen() {
  const { login, register } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required');
      return;
    }
    setLoading(true);
    setError('');
    const err = isRegister
      ? await register(email, password, name)
      : await login(email, password);
    if (err) setError(err);
    setLoading(false);
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.logoContainer}>
            <Image source={{ uri: BIRD_LOGO }} style={styles.logoImage} resizeMode="contain" />
            <Text style={[styles.appTitle, { color: colors.textPrimary }]}>AI Secretary</Text>
            <Text style={[styles.appVersion, { color: colors.textSecondary }]}>v9.0</Text>
          </View>

          <View style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.formTitle, { color: colors.textPrimary }]}>
              {isRegister ? 'Create Account' : 'Sign In'}
            </Text>

            {isRegister && (
              <TextInput
                testID="register-name-input"
                style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="Full Name"
                placeholderTextColor={colors.textSecondary}
                value={name}
                onChangeText={setName}
              />
            )}

            <TextInput
              testID="auth-email-input"
              style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="Email"
              placeholderTextColor={colors.textSecondary}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
            />

            <TextInput
              testID="auth-password-input"
              style={[styles.input, { backgroundColor: colors.surfaceElevated, color: colors.textPrimary, borderColor: colors.border }]}
              placeholder="Password"
              placeholderTextColor={colors.textSecondary}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            {error ? <Text style={[styles.errorText, { color: colors.danger }]}>{error}</Text> : null}

            <TouchableOpacity
              testID="auth-submit-btn"
              onPress={handleSubmit}
              disabled={loading}
              style={[styles.submitBtn, { backgroundColor: loading ? colors.border : colors.accent }]}
            >
              {loading ? (
                <ActivityIndicator size="small" color="#FFF" />
              ) : (
                <>
                  {isRegister ? <UserPlus size={18} color="#FFF" /> : <LogIn size={18} color="#FFF" />}
                  <Text style={styles.submitText}>{isRegister ? 'Create Account' : 'Sign In'}</Text>
                </>
              )}
            </TouchableOpacity>

            <TouchableOpacity testID="auth-toggle-btn" onPress={() => { setIsRegister(!isRegister); setError(''); }}>
              <Text style={[styles.toggleText, { color: colors.accent }]}>
                {isRegister ? 'Already have an account? Sign In' : "Don't have an account? Register"}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={[styles.demoBox, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <Text style={[styles.demoTitle, { color: colors.textSecondary }]}>Demo Credentials</Text>
            <Text style={[styles.demoText, { color: colors.textSecondary }]}>admin@secretary.ai / admin123</Text>
          </View>

          <TouchableOpacity testID="privacy-policy-link" onPress={() => router.push('/privacy')} style={styles.privacyLink}>
            <Text style={[styles.privacyText, { color: colors.textSecondary }]}>Privacy Policy</Text>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: 24 },
  logoContainer: { alignItems: 'center', marginBottom: 32, gap: 8 },
  logoImage: { width: 80, height: 80, borderRadius: 16 },
  appTitle: { fontSize: 28, fontWeight: '800' },
  appVersion: { fontSize: 14, fontFamily: 'monospace' },
  formCard: { borderWidth: 1, borderRadius: 16, padding: 24, marginBottom: 16 },
  formTitle: { fontSize: 20, fontWeight: '700', marginBottom: 16, textAlign: 'center' },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 12 },
  errorText: { fontSize: 13, marginBottom: 8, textAlign: 'center' },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 12, marginBottom: 12 },
  submitText: { color: '#FFF', fontWeight: '700', fontSize: 16 },
  toggleText: { textAlign: 'center', fontSize: 14, fontWeight: '600' },
  demoBox: { borderWidth: 1, borderRadius: 12, padding: 12, alignItems: 'center' },
  demoTitle: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  demoText: { fontSize: 13, fontFamily: 'monospace', marginTop: 4 },
  privacyLink: { marginTop: 16, alignItems: 'center' },
  privacyText: { fontSize: 13, textDecorationLine: 'underline' },
});
