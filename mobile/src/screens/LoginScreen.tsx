import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
} from 'react-native';

import { api, setToken } from '../lib/api';

interface LoginScreenProps {
  onAuthenticated: (email: string) => void;
  onBack: () => void;
}

export default function LoginScreen({ onAuthenticated, onBack }: LoginScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!email.trim() || !password) {
      setError('Введите email и пароль');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response =
        mode === 'login'
          ? await api.login(email.trim(), password)
          : await api.register(email.trim(), password);
      await setToken(response.access_token);
      onAuthenticated(response.user.email);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось войти');
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Text style={styles.title}>{mode === 'login' ? 'Вход' : 'Регистрация'}</Text>

      <Text style={styles.label}>Email</Text>
      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="you@example.com"
        placeholderTextColor="#71717a"
      />

      <Text style={styles.label}>Пароль</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="••••••••"
        placeholderTextColor="#71717a"
      />

      {error !== null && <Text style={styles.error}>{error}</Text>}

      <TouchableOpacity style={styles.primaryButton} onPress={submit} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#12151c" />
        ) : (
          <Text style={styles.primaryButtonText}>
            {mode === 'login' ? 'Войти' : 'Создать аккаунт'}
          </Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity
        onPress={() => setMode(mode === 'login' ? 'register' : 'login')}
        style={styles.linkButton}
      >
        <Text style={styles.linkText}>
          {mode === 'login' ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={onBack} style={styles.linkButton}>
        <Text style={[styles.linkText, { color: '#a1a1aa' }]}>Назад к объявлениям</Text>
      </TouchableOpacity>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#12151c', padding: 24, justifyContent: 'center' },
  title: { color: '#fafafa', fontSize: 28, fontWeight: '800', marginBottom: 24 },
  label: {
    color: '#8E96A4',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#1c212b',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#3f3f46',
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: '#fafafa',
    marginBottom: 16,
    fontSize: 16,
  },
  error: { color: '#f87171', marginBottom: 12 },
  primaryButton: {
    backgroundColor: '#f97316',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryButtonText: { color: '#12151c', fontWeight: '700', fontSize: 16 },
  linkButton: { marginTop: 16, alignItems: 'center' },
  linkText: { color: '#f97316', fontSize: 14 },
});
