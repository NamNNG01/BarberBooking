import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING } from '../../constants/theme';

const LoginScreen = ({ navigation }) => {
  const { login } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!phone || !password) {
      Alert.alert('Missing information', 'Please enter phone and password.');
      return;
    }

    try {
      setLoading(true);
      await login({ phone, password });
    } catch (error) {
      Alert.alert('Login failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Barber Booking</Text>
          <Text style={styles.subtitle}>Book premium haircut appointments easily.</Text>
        </View>

        <View style={styles.card}>
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="0901234567" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Your password" />
          <Button title="Login" loading={loading} onPress={onSubmit} />
          <Button title="Create account" variant="outline" onPress={() => navigation.navigate('Register')} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: SPACING.lg },
  header: { marginBottom: SPACING.xl },
  title: { fontSize: 32, fontWeight: '900', color: COLORS.primary },
  subtitle: { marginTop: 8, color: COLORS.muted, fontSize: 16 },
  card: { gap: SPACING.md }
});

export default LoginScreen;
