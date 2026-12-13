import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './src/lib/supabase';
import { AuthenticatedShell } from './src/components/AuthenticatedShell';

WebBrowser.maybeCompleteAuthSession();

const COLORS = {
  beige: '#EDE5D8',
  olive: '#A49B78',
  brown: '#3B3028',
  white: '#FFFFFF',
};

const redirectUrl = AuthSession.makeRedirectUri({
  scheme: 'careerlyai',
  path: 'auth/callback',
});

export default function App() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(false);
  const [initializing, setInitializing] = useState(true);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setInitializing(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, currentSession) => {
        setSession(currentSession);
      },
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  const handleEmailAuth = async () => {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Missing details', 'Enter your email and password.');
      return;
    }

    if (mode === 'register' && !fullName.trim()) {
      Alert.alert('Missing details', 'Enter your full name.');
      return;
    }

    if (mode === 'register' && password.length < 6) {
      Alert.alert('Weak password', 'Password must contain at least 6 characters.');
      return;
    }

    setLoading(true);

    try {
      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });

        if (error) throw error;
      } else {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              role: 'student',
            },
          },
        });

        if (error) throw error;

        if (data.user && data.session) {
          const { error: profileError } = await supabase
            .from('profiles')
            .upsert(
              {
                id: data.user.id,
                full_name: fullName.trim(),
                email: email.trim(),
                role: 'student',
              },
              { onConflict: 'id' },
            );

          if (profileError) {
            console.warn('Profile creation:', profileError.message);
          }
        }

        if (!data.session) {
          Alert.alert(
            'Verify your email',
            'Your account has been created. Check your email to verify your account before signing in.',
          );
        }
      }
    } catch (error: any) {
      Alert.alert('Authentication failed', error.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: redirectUrl,
          skipBrowserRedirect: true,
        },
      });

      if (error) throw error;
      if (!data.url) throw new Error('Google sign-in URL was not generated.');

      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectUrl,
      );

      if (result.type !== 'success') {
        if (result.type === 'cancel') {
          Alert.alert('Cancelled', 'Google sign-in was cancelled.');
        }
        return;
      }

      const callbackUrl = new URL(result.url);
      const authError = callbackUrl.searchParams.get('error_description');

      if (authError) throw new Error(authError);

      const code = callbackUrl.searchParams.get('code');

      if (code) {
        const { data: exchangeData, error: exchangeError } =
          await supabase.auth.exchangeCodeForSession(code);

        if (exchangeError) throw exchangeError;
        if (exchangeData.session) {
          setSession(exchangeData.session);
        }
      } else {
        throw new Error('Authentication callback did not contain a valid code.');
      }
    } catch (error: any) {
      Alert.alert('Google sign-in failed', error.message || 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    const { error } = await supabase.auth.signOut();

    if (error) {
      Alert.alert('Logout failed', error.message);
      return;
    }

    setSession(null);
  };

  if (initializing) {
    return (
      <SafeAreaProvider>
        <SafeAreaView style={styles.loadingScreen} edges={['top', 'bottom', 'left', 'right']}>
          <StatusBar style="dark" hidden={false} />
          <Image source={require("./assets/careerly-opening-logo.png")} style={styles.loadingLogo} resizeMode="contain" />
          <ActivityIndicator size="large" color={COLORS.brown} />
          <Text style={styles.loadingText}>Loading CAREERLY-AI...</Text>
        </SafeAreaView>
      </SafeAreaProvider>
    );
  }

  if (session) {
    return (
      <SafeAreaProvider>
        <AuthenticatedShell session={session} onSignOut={handleLogout} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container} edges={['top', 'bottom', 'left', 'right']}>
        <StatusBar style="dark" hidden={false} />
        <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.header}>
            <Image source={require("./assets/careerly-opening-logo.png")} style={styles.headerLogo} resizeMode="contain" />
            <Text style={styles.tagline}>YOUR CAREER. YOUR FUTURE.</Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>
              {mode === 'login' ? 'Welcome Back' : 'Create Account'}
            </Text>

            <Text style={styles.description}>
              {mode === 'login'
                ? 'Sign in to continue your career journey.'
                : 'Create your student account to get started.'}
            </Text>

            {mode === 'register' && (
              <TextInput
                style={styles.input}
                placeholder="Full Name"
                placeholderTextColor="#82796F"
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
              />
            )}

            <TextInput
              style={styles.input}
              placeholder="Email Address"
              placeholderTextColor="#82796F"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />

            <View style={styles.passwordWrap}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Password"
                placeholderTextColor="#82796F"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity
                style={styles.passwordToggle}
                onPress={() => setShowPassword((prev) => !prev)}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                activeOpacity={0.7}
              >
                <Text style={styles.passwordToggleText}>
                  {showPassword ? 'Hide' : 'Show'}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.primaryButton, loading && styles.disabled]}
              onPress={handleEmailAuth}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={COLORS.white} />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {mode === 'login' ? 'SIGN IN' : 'CREATE ACCOUNT'}
                </Text>
              )}
            </TouchableOpacity>

            <View style={styles.separator}>
              <View style={styles.line} />
              <Text style={styles.orText}>OR</Text>
              <View style={styles.line} />
            </View>

            <TouchableOpacity
              style={styles.googleButton}
              onPress={handleGoogleSignIn}
              disabled={loading}
            >
              <Text style={styles.googleButtonText}>
                Continue with Google
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.switchButton}
              onPress={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setPassword('');
                setShowPassword(false);
              }}
            >
              <Text style={styles.switchText}>
                {mode === 'login'
                  ? "Don't have an account? Create one"
                  : 'Already have an account? Sign in'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.footer}>
            CAREERLY-AI  •  BUILD YOUR FUTURE
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    flex: 1,
    backgroundColor: COLORS.beige,
  },
  loadingScreen: {
    flex: 1,
    backgroundColor: COLORS.beige,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: COLORS.brown,
    marginTop: 14,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  loadingLogo: {
    width: 270,
    height: 78,
    marginBottom: 20,
  },
  headerLogo: {
    width: 270,
    height: 78,
  },
  dashboardLogo: {
    width: 280,
    height: 140,
    marginBottom: 10,
  },  header: {
    alignItems: 'center',
    marginBottom: 30,
  },
  brand: {
    fontSize: 30,
    fontWeight: '900',
    color: COLORS.brown,
    letterSpacing: 1.5,
  },
  tagline: {
    marginTop: 8,
    fontSize: 11,
    letterSpacing: 2,
    color: COLORS.olive,
    fontWeight: '700',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 22,
    padding: 24,
    elevation: 4,
  },
  heading: {
    fontSize: 27,
    fontWeight: '800',
    color: COLORS.brown,
  },
  description: {
    color: '#82796F',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
    marginBottom: 22,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: '#E3DACC',
    borderRadius: 12,
    paddingHorizontal: 15,
    marginBottom: 14,
    color: COLORS.brown,
    backgroundColor: '#FFFEFC',
  },
  passwordWrap: {
    height: 54,
    borderWidth: 1,
    borderColor: '#E3DACC',
    borderRadius: 12,
    backgroundColor: '#FFFEFC',
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    paddingLeft: 15,
    paddingRight: 10,
  },
  passwordInput: {
    flex: 1,
    height: '100%',
    color: COLORS.brown,
  },
  passwordToggle: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3EDE2',
  },
  passwordToggleText: {
    color: COLORS.brown,
    fontSize: 12,
    fontWeight: '700',
  },
  primaryButton: {
    backgroundColor: COLORS.brown,
    height: 54,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  primaryButtonText: {
    color: COLORS.white,
    fontWeight: '800',
    letterSpacing: 1,
  },
  disabled: {
    opacity: 0.6,
  },
  separator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 22,
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: '#E3DACC',
  },
  orText: {
    color: '#82796F',
    marginHorizontal: 14,
    fontSize: 12,
  },
  googleButton: {
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#D9D0C3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleButtonText: {
    color: COLORS.brown,
    fontWeight: '700',
  },
  switchButton: {
    alignItems: 'center',
    marginTop: 22,
  },
  switchText: {
    color: COLORS.olive,
    fontWeight: '700',
    fontSize: 13,
    textAlign: 'center',
  },
  footer: {
    textAlign: 'center',
    marginTop: 28,
    color: COLORS.olive,
    fontSize: 10,
    letterSpacing: 1.5,
  },
  dashboard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 25,
  },
  welcome: {
    fontSize: 32,
    fontWeight: '800',
    color: COLORS.brown,
    marginTop: 35,
  },
  userEmail: {
    color: COLORS.olive,
    marginVertical: 25,
  },
});


