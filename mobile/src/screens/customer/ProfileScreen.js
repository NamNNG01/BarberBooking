import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import Button from '../../components/Button';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SHADOW, SPACING } from '../../constants/theme';

const ProfileScreen = () => {
  const { user, logout } = useAuth();

  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{user?.name?.charAt(0) || 'U'}</Text></View>
          <Text style={styles.name}>{user?.name}</Text>
          <Text style={styles.meta}>{user?.phone}</Text>
          <Text style={styles.badge}>{user?.role}</Text>
        </View>
        <Button title="Logout" variant="outline" onPress={logout} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, padding: SPACING.lg, gap: SPACING.lg },
  card: { backgroundColor: COLORS.surface, borderRadius: 20, padding: SPACING.lg, alignItems: 'center', ...SHADOW },
  avatar: { width: 88, height: 88, borderRadius: 44, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  avatarText: { fontSize: 34, fontWeight: '900', color: '#fff' },
  name: { fontSize: 24, fontWeight: '900', color: COLORS.text },
  meta: { marginTop: 6, color: COLORS.muted },
  badge: { marginTop: SPACING.md, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, backgroundColor: '#FFFBEB', color: COLORS.secondary, fontWeight: '900' }
});

export default ProfileScreen;
