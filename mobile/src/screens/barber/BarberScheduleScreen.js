import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import EmptyState from '../../components/EmptyState';
import Input from '../../components/Input';
import { bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SHADOW, SPACING } from '../../constants/theme';

const todayString = () => new Date().toISOString().slice(0, 10);

const BarberScheduleScreen = () => {
  const { user } = useAuth();
  const [booking_date, setbooking_date] = useState(todayString());
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  const todayBookings = useMemo(() => bookings.filter((item) => String(item.booking_date).slice(0, 10) === booking_date), [bookings, booking_date]);

  const loadBookings = useCallback(async () => {
    try {
      const response = await bookingApi.barberBookings(user.id);
      setBookings(response.data.data || []);
    } catch (_) {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  if (loading) {
    return <Screen style={styles.center}><ActivityIndicator size="large" color={COLORS.secondary} /></Screen>;
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Schedule</Text>
        <Input label="Date" value={booking_date} onChangeText={setbooking_date} placeholder="YYYY-MM-DD" />
      </View>
      <FlatList
        data={todayBookings}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={loadBookings} />}
        ListEmptyComponent={<EmptyState title="No bookings" message="No bookings for this date." />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.time}>{String(item.booking_time).slice(0, 5)}</Text>
              <Text style={styles.status}>{item.status}</Text>
            </View>
            <Text style={styles.customer}>{item.customer_name}</Text>
            <Text style={styles.meta}>{item.service_name} • {item.duration} min</Text>
            <Text style={styles.meta}>{item.customer_phone}</Text>
          </View>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { padding: SPACING.lg, gap: SPACING.md },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.primary },
  list: { padding: SPACING.md, gap: SPACING.md },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, padding: SPACING.md, ...SHADOW },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  time: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  status: { color: COLORS.secondary, fontWeight: '900' },
  customer: { marginTop: SPACING.sm, fontSize: 17, fontWeight: '800', color: COLORS.text },
  meta: { marginTop: 4, color: COLORS.muted }
});

export default BarberScheduleScreen;
