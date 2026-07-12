import React, { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import Input from '../../components/Input';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SPACING } from '../../constants/theme';

const RegisterScreen = () => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CUSTOMER');
  const [loading, setLoading] = useState(false);

  const onSubmit = async () => {
    if (!name || !phone || !password) {
      Alert.alert('Missing information', 'Please enter name, phone, and password.');
      return;
    }

    try {
      setLoading(true);
      await register({ name, phone, password, role });
    } catch (error) {
      Alert.alert('Registration failed', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Screen>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.container}>
        <Text style={styles.title}>Create your account</Text>
        <Text style={styles.subtitle}>Choose your role and start using the booking app.</Text>

        <View style={styles.card}>
          <Input label="Name" value={name} onChangeText={setName} placeholder="Full name" />
          <Input label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="0901234567" />
          <Input label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="Password123" />

          <Text style={styles.label}>Role</Text>
          <View style={styles.roleRow}>
            {['CUSTOMER', 'BARBER'].map((item) => (
              <Pressable key={item} style={[styles.rolePill, role === item && styles.rolePillActive]} onPress={() => setRole(item)}>
                <Text style={[styles.roleText, role === item && styles.roleTextActive]}>{item}</Text>
              </Pressable>
            ))}
          </View>

          <Button title="Register" loading={loading} onPress={onSubmit} />
        </View>
      </KeyboardAvoidingView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: SPACING.lg },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.primary },
  subtitle: { marginTop: 8, marginBottom: SPACING.lg, color: COLORS.muted, fontSize: 15 },
  card: { gap: SPACING.md },
  label: { fontWeight: '700', color: COLORS.text },
  roleRow: { flexDirection: 'row', gap: SPACING.sm },
  rolePill: { flex: 1, borderWidth: 1, borderColor: COLORS.border, paddingVertical: 12, borderRadius: 12, alignItems: 'center' },
  rolePillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  roleText: { color: COLORS.muted, fontWeight: '800' },
  roleTextActive: { color: '#fff' }
});

export default RegisterScreen;
