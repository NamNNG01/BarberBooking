import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import Button from '../../components/Button';
import { barberApi } from '../../api/endpoints';
import { COLORS, SHADOW, SPACING } from '../../constants/theme';

const BarberDetailScreen = ({ navigation, route }) => {
  const { barber_id } = route.params;
  const [barber, setBarber] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const response = await barberApi.detail(barber_id);
        setBarber(response.data.data);
      } catch (error) {
        Alert.alert('Error', error.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [barber_id]);

  if (loading) {
    return <Screen style={styles.center}><ActivityIndicator size="large" color={COLORS.secondary} /></Screen>;
  }

  if (!barber) {
    return <Screen style={styles.center}><Text>Barber not found.</Text></Screen>;
  }

  return (
    <Screen>
      <View style={styles.container}>
        <View style={styles.card}>
          <View style={styles.avatar}><Text style={styles.avatarText}>{barber.name?.charAt(0) || 'B'}</Text></View>
          <Text style={styles.name}>{barber.name}</Text>
          <Text style={styles.phone}>{barber.phone}</Text>
          <View style={styles.statsRow}>
            <View style={styles.stat}><Text style={styles.statValue}>{Number(barber.rating || 0).toFixed(1)}</Text><Text style={styles.statLabel}>Rating</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>{barber.experience || 0}</Text><Text style={styles.statLabel}>Years</Text></View>
            <View style={styles.stat}><Text style={styles.statValue}>{barber.tier}</Text><Text style={styles.statLabel}>Tier</Text></View>
          </View>
        </View>
        <Button title="Book appointment" onPress={() => navigation.navigate('Booking', { barber })} />
      </View>
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  container: { flex: 1, padding: SPACING.lg, gap: SPACING.lg },
  card: { backgroundColor: COLORS.surface, borderRadius: 20, padding: SPACING.lg, alignItems: 'center', ...SHADOW },
  avatar: { width: 92, height: 92, borderRadius: 46, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  avatarText: { color: '#fff', fontSize: 36, fontWeight: '900' },
  name: { fontSize: 24, fontWeight: '900', color: COLORS.text },
  phone: { marginTop: 4, color: COLORS.muted },
  statsRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.lg },
  stat: { flex: 1, backgroundColor: COLORS.background, borderRadius: 14, padding: SPACING.md, alignItems: 'center' },
  statValue: { fontWeight: '900', color: COLORS.primary },
  statLabel: { marginTop: 4, color: COLORS.muted, fontSize: 12 }
});

export default BarberDetailScreen;
