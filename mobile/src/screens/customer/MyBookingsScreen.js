import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import EmptyState from "../../components/EmptyState";
import { bookingApi } from "../../api/endpoints";
import { useAuth } from "../../context/AuthContext";
import { COLORS, SHADOW, SPACING } from "../../constants/theme";
import { useFocusEffect } from "@react-navigation/native";

const MyBookingsScreen = () => {
  const { user } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    try {
      setError("");
      const response = await bookingApi.userBookings(user.id);
      const data = response.data.data || [];
      console.log(
        "RAW DATA FROM API:",
        data.map((x) => ({
          date: x.booking_date,
          time: x.booking_time,
        })),
      );

      // 👇 ADD FUNCTION NGAY TRONG FUNCTION (HOẶC ngoài cũng được)
      const toComparable = (date, time) => {
        if (!date || !time) return 0;

        const d = new Date(date); // 🔥 FIX QUAN TRỌNG

        const [h, min] = time.slice(0, 5).split(":").map(Number);

        d.setHours(h, min, 0, 0);

        return d.getTime();
      };

      // 🔥 SORT NGAY SAU KHI FETCH
      const sorted = data.sort((a, b) => {
        return new Date(b.created_at) - new Date(a.created_at);
      });

      setBookings(sorted);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      loadBookings();
    }, [loadBookings]),
  );

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>My Bookings</Text>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      <FlatList
        data={bookings}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={loadBookings} />
        }
        ListEmptyComponent={
          <EmptyState
            title="No bookings"
            message="Book a barber from the Home tab."
          />
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.service}>{item.service_name}</Text>
              <Text style={styles.status}>{item.status}</Text>
            </View>
            <Text style={styles.meta}>Barber: {item.barber_name}</Text>
            <Text style={styles.meta}>
              {String(item.booking_date).slice(0, 10)} at{" "}
              {String(item.booking_time).slice(0, 5)}
            </Text>
            <Text style={styles.meta}>Payment: {item.payment_status}</Text>
          </View>
        )}
      />
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  header: { padding: SPACING.lg, paddingBottom: SPACING.sm },
  title: { fontSize: 26, fontWeight: "900", color: COLORS.primary },
  list: { padding: SPACING.md, gap: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    ...SHADOW,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: SPACING.sm,
  },
  service: { flex: 1, fontSize: 17, fontWeight: "900", color: COLORS.text },
  status: { color: COLORS.secondary, fontWeight: "900" },
  meta: { marginTop: 6, color: COLORS.muted },
  error: { color: COLORS.danger, marginTop: SPACING.sm },
});

export default MyBookingsScreen;
