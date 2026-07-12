import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import Screen from '../../components/Screen';
import EmptyState from '../../components/EmptyState';
import Button from '../../components/Button';
import { bookingApi } from '../../api/endpoints';
import { useAuth } from '../../context/AuthContext';
import { COLORS, SHADOW, SPACING } from '../../constants/theme';

const BookingManagementScreen = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadBookings = useCallback(async () => {
    try {
      const response = await bookingApi.barberBookings(user.id);
      setBookings(response.data.data || []);
    } catch (error) {
      Alert.alert('Error', error.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const updateStatus = async (id, status) => {
    try {
      setUpdatingId(id);
      await bookingApi.updateStatus(id, status);
      await loadBookings();
    } catch (error) {
      Alert.alert('Update failed', error.message);
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <Screen style={styles.center}><ActivityIndicator size="large" color={COLORS.secondary} /></Screen>;
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Manage Bookings</Text>
      </View>
      <FlatList
        data={bookings}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={false} onRefresh={loadBookings} />}
        ListEmptyComponent={<EmptyState title="No bookings" message="Bookings will appear here." />}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.customer}>{item.customer_name}</Text>
              <Text style={styles.status}>{item.status}</Text>
            </View>
            <Text style={styles.meta}>{item.service_name}</Text>
            <Text style={styles.meta}>{String(item.booking_date).slice(0, 10)} at {String(item.booking_time).slice(0, 5)}</Text>
            <View style={styles.actions}>
              <Button title="Complete" loading={updatingId === item.id} disabled={item.status === 'COMPLETED'} onPress={() => updateStatus(item.id, 'COMPLETED')} />
              <Button title="Cancel" variant="outline" disabled={item.status === 'CANCELLED'} onPress={() => updateStatus(item.id, 'CANCELLED')} />
            </View>
          </View>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { padding: SPACING.lg, paddingBottom: SPACING.sm },
  title: { fontSize: 26, fontWeight: '900', color: COLORS.primary },
  list: { padding: SPACING.md, gap: SPACING.md },
  card: { backgroundColor: COLORS.surface, borderRadius: 16, padding: SPACING.md, gap: SPACING.sm, ...SHADOW },
  row: { flexDirection: 'row', justifyContent: 'space-between', gap: SPACING.sm },
  customer: { flex: 1, fontSize: 17, fontWeight: '900', color: COLORS.text },
  status: { color: COLORS.secondary, fontWeight: '900' },
  meta: { color: COLORS.muted },
  actions: { marginTop: SPACING.sm, gap: SPACING.sm }
});

export default BookingManagementScreen;
