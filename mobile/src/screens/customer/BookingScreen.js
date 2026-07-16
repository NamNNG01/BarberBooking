import React, { useEffect, useMemo, useState } from "react";
import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { Linking } from "react-native";
import * as ExpoLinking from "expo-linking";
import * as WebBrowser from "expo-web-browser";

import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  Modal,
  View,
} from "react-native";
import Screen from "../../components/Screen";
import Button from "../../components/Button";
import Input from "../../components/Input";
import { bookingApi, paymentApi, serviceApi } from "../../api/endpoints";
import { COLORS, SHADOW, SPACING } from "../../constants/theme";
WebBrowser.maybeCompleteAuthSession();

const todayString = () => new Date().toISOString().slice(0, 10);
const normalizeTime = (t) => (t ? t.slice(0, 5) : "");

// Format date to readable format: "Mon, May 23, 2026"
const formatDateDisplay = (dateStr) => {
  const date = new Date(dateStr + "T00:00:00");
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const BookingScreen = ({ route, navigation }) => {
  useEffect(() => {
    console.log("APP URL =", ExpoLinking.createURL("payment-result"));
  }, []);
  const [showDatePicker, setShowDatePicker] = useState(false);

  const formatDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  };
  const { barber } = route.params;
  const [booking_date, setbooking_date] = useState(todayString());
  const [services, setServices] = useState([]);
  const [slots, setSlots] = useState([]);
  const [occupiedSlots, setOccupiedSlots] = useState([]);
  const [selectedService, setSelectedService] = useState(null);
  const [showServiceDropdown, setShowServiceDropdown] = useState(false);
  const [selectedTime, setSelectedTime] = useState(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("CASH");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = useMemo(
    () =>
      selectedService && selectedTime && booking_date && selectedPaymentMethod,
    [selectedService, selectedTime, booking_date, selectedPaymentMethod],
  );

  useEffect(() => {
    loadInitial();
  }, []);

  useEffect(() => {
    loadSlots();
  }, [booking_date]);
  useFocusEffect(
    useCallback(() => {
      loadSlots();
    }, [booking_date]),
  );

  useEffect(() => {
    const sub = ExpoLinking.addEventListener("url", ({ url }) => {
      console.log("RETURN URL:", url);

      const parsed = ExpoLinking.parse(url);

      const params = parsed.queryParams;

      console.log(params);

      if (params.success === "true") {
        Alert.alert("Success", "Booking confirmed");

        navigation.navigate("CustomerTabs", {
          screen: "MyBookings",
        });
      } else {
        Alert.alert("Payment failed", params.reason || "Payment failed");

        loadSlots();
      }
    });

    return () => sub.remove();
  }, []);

  const loadInitial = async () => {
    try {
      const response = await serviceApi.list();
      setServices(response.data.data || []);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  const loadSlots = async () => {
    try {
      console.log("Loading slots...", barber.id, booking_date);

      // Load available slots
      const response = await bookingApi.availableSlots(barber.id, booking_date);

      console.log("SLOTS RESPONSE:", JSON.stringify(response.data, null, 2));

      // Load occupied slots to mark them as disabled
      try {
        const occupiedResponse = await bookingApi.getOccupiedSlots(
          barber.id,
          booking_date,
        );
        console.log("OCCUPIED SLOTS:", occupiedResponse.data);
        console.log("===== DEBUG OCCUPIED RAW =====");
        console.log(occupiedResponse.data);
        console.log(
          "occupied_slots:",
          occupiedResponse.data.data?.occupied_slots,
        );
        console.log("===============================");
        setOccupiedSlots(
          (occupiedResponse.data.data?.occupied_slots || []).map((t) =>
            t.substring(0, 5),
          ),
        );
      } catch (occupiedError) {
        console.log(
          "Warning: Could not load occupied slots",
          occupiedError.message,
        );
        setOccupiedSlots([]);
      }

      setSlots(response.data.data || []);
      setSelectedTime(null);
    } catch (error) {
      console.log("LOAD SLOT ERROR:", error.response?.data || error.message);
      setSlots([]);
      setOccupiedSlots([]);
    }
  };

  const submitBooking = async () => {
    if (!canSubmit) return;

    try {
      setSubmitting(true);

      // STEP 1: create booking
      const response = await bookingApi.create({
        barber_id: barber.id,
        service_id: selectedService.id,
        booking_date,
        booking_time: selectedTime,
        payment_method: selectedPaymentMethod,
      });

      const booking = response.data.data;

      console.log("BOOKING CREATED:", booking);

      // STEP 2: if VNPAY -> create payment URL
      if (selectedPaymentMethod === "VNPAY") {
        const paymentRes = await paymentApi.createVNPayUrl(booking.id);

        console.log("PAYMENT RESPONSE:", paymentRes.data);

        const paymentUrl = paymentRes.data.data.paymentUrl;

        if (!paymentUrl) {
          throw new Error("VNPay URL not generated");
        }

        // STEP 3: open VNPay page
        const redirectUrl = ExpoLinking.createURL("payment-result");

        const result = await WebBrowser.openAuthSessionAsync(
          paymentUrl,
          redirectUrl,
        );

        console.log("PAYMENT RESULT:", result);

        if (result.type === "success") {
          const parsed = ExpoLinking.parse(result.url);

          console.log(parsed);

          const params = parsed.queryParams || {};

          if (params.success === "true") {
            Alert.alert("Success", "Booking confirmed");

            navigation.reset({
              index: 0,
              routes: [
                {
                  name: "CustomerTabs",
                  state: {
                    routes: [
                      {
                        name: "MyBookings",
                      },
                    ],
                  },
                },
              ],
            });

            return;
          }

          Alert.alert("Payment failed", params.reason || "Payment failed");

          loadSlots();
        }

        return;
        console.log("REDIRECT:", redirectUrl);

        await WebBrowser.openAuthSessionAsync(paymentUrl, redirectUrl);
        return;
      }

      Alert.alert("Booked", "Booking confirmed");

      navigation.navigate("CustomerTabs", {
        screen: "MyBookings",
      });
    } catch (error) {
      console.log(error.response?.data || error.message);

      Alert.alert(
        "Booking failed",
        error.response?.data?.message || error.message,
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Screen style={styles.center}>
        <ActivityIndicator size="large" color={COLORS.secondary} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.card}>
          <Text style={styles.title}>{barber.name}</Text>
          <Text style={styles.meta}>
            {barber.tier} • Rating {Number(barber.rating || 0).toFixed(1)}
          </Text>
        </View>

        <Pressable
          onPress={() => setShowDatePicker(true)}
          style={styles.datePickerButton}
        >
          <Text style={styles.datePickerLabel}>📅 Select Booking Date</Text>
          <Text style={styles.datePickerValue}>
            {formatDateDisplay(booking_date)}
          </Text>
        </Pressable>

        {showDatePicker && (
          <DateTimePicker
            value={new Date(booking_date)}
            mode="date"
            display="default"
            minimumDate={new Date()}
            onChange={(event, date) => {
              setShowDatePicker(false);
              if (date) {
                const formatted = formatDate(date);
                setbooking_date(formatted);
              }
            }}
          />
        )}

        <Text style={styles.sectionTitle}>Choose service</Text>
        <Text>Total services: {services.length}</Text>
        <Pressable
          style={styles.dropdown}
          onPress={() => setShowServiceDropdown(true)}
        >
          <Text
            style={[
              styles.dropdownText,
              !selectedService && styles.placeholder,
            ]}
          >
            {selectedService
              ? `${selectedService.name} - ${Number(
                  selectedService.price,
                ).toLocaleString()} VND (${selectedService.duration} min)`
              : "Select a service"}
          </Text>

          <Text style={styles.arrow}>⌄</Text>
        </Pressable>
        <Text style={styles.sectionTitle}>Choose time</Text>
        <View style={styles.slotGrid}>
          {slots.map((slot) => {
            // Check if this slot is occupied (already booked)
            const isOccupied = occupiedSlots
              .map(normalizeTime)
              .includes(normalizeTime(slot.time));
            const isDisabled = !slot.available || isOccupied;

            return (
              <Pressable
                key={slot.time}
                disabled={isDisabled}
                style={[
                  styles.slot,
                  isDisabled && styles.slotDisabled,
                  selectedTime === slot.time &&
                    !isDisabled &&
                    styles.slotSelected,
                ]}
                onPress={() => !isDisabled && setSelectedTime(slot.time)}
              >
                <Text
                  style={[
                    styles.slotText,
                    isDisabled && styles.slotTextDisabled,
                    selectedTime === slot.time &&
                      !isDisabled &&
                      styles.slotTextSelected,
                  ]}
                >
                  {slot.time}
                </Text>
                {isOccupied && <Text style={styles.slotBooked}>Booked</Text>}
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.sectionTitle}>Payment Method</Text>
        <View style={styles.paymentMethodContainer}>
          <Pressable
            style={[
              styles.paymentMethod,
              selectedPaymentMethod === "CASH" && styles.paymentMethodSelected,
            ]}
            onPress={() => setSelectedPaymentMethod("CASH")}
          >
            <Text
              style={[
                styles.paymentMethodText,
                selectedPaymentMethod === "CASH" &&
                  styles.paymentMethodTextSelected,
              ]}
            >
              💵 CASH
            </Text>
            <Text style={styles.paymentMethodDesc}>Pay at shop</Text>
          </Pressable>

          <Pressable
            style={[
              styles.paymentMethod,
              selectedPaymentMethod === "VNPAY" && styles.paymentMethodSelected,
            ]}
            onPress={() => setSelectedPaymentMethod("VNPAY")}
          >
            <Text
              style={[
                styles.paymentMethodText,
                selectedPaymentMethod === "VNPAY" &&
                  styles.paymentMethodTextSelected,
              ]}
            >
              💳 VNPAY
            </Text>
            <Text style={styles.paymentMethodDesc}>Online payment</Text>
          </Pressable>
        </View>
        <Modal visible={showServiceDropdown} transparent animationType="fade">
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowServiceDropdown(false)}
          >
            <Pressable
              style={styles.dropdownMenu}
              onPress={(e) => e.stopPropagation()}
            >
              <Text style={styles.dropdownTitle}>Choose service</Text>

              <FlatList
                data={services}
                keyExtractor={(item) => item.id.toString()}
                renderItem={({ item }) => (
                  <Pressable
                    style={[
                      styles.option,
                      selectedService?.id === item.id && styles.optionSelected,
                    ]}
                    onPress={() => {
                      setSelectedService(item);
                      setShowServiceDropdown(false);
                    }}
                  >
                    <Text style={styles.optionName}>{item.name}</Text>

                    <Text style={styles.optionInfo}>
                      {Number(item.price).toLocaleString()} VND
                      {" • "}
                      {item.duration} min
                    </Text>
                  </Pressable>
                )}
              />
            </Pressable>
          </Pressable>
        </Modal>
        <Button
          title="Confirm booking"
          loading={submitting}
          disabled={!canSubmit}
          onPress={submitBooking}
        />
      </ScrollView>
    </Screen>
  );
};

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  container: { padding: SPACING.lg, gap: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 16,
    padding: SPACING.md,
    ...SHADOW,
  },
  title: { fontSize: 22, fontWeight: "900", color: COLORS.primary },
  meta: { marginTop: 4, color: COLORS.muted },
  datePickerButton: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: COLORS.secondary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: SPACING.md,
    ...SHADOW,
  },
  datePickerLabel: {
    fontSize: 14,
    fontWeight: "600",
    color: COLORS.muted,
    marginBottom: 6,
  },
  datePickerValue: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.primary,
  },
  dropdown: {
    backgroundColor: COLORS.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    ...SHADOW,
  },

  dropdownText: {
    flex: 1,
    fontSize: 15,
    fontWeight: "700",
    color: COLORS.text,
  },

  placeholder: {
    color: COLORS.muted,
  },

  arrow: {
    fontSize: 20,
    fontWeight: "900",
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.35)",
    justifyContent: "center",
    padding: 24,
  },

  dropdownMenu: {
    backgroundColor: "#fff",
    borderRadius: 18,
    maxHeight: 400,
    padding: 16,
  },

  dropdownTitle: {
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 12,
  },

  option: {
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
  },

  optionSelected: {
    backgroundColor: "#FEF3C7",
  },

  optionName: {
    fontSize: 16,
    fontWeight: "800",
  },

  optionInfo: {
    marginTop: 4,
    color: COLORS.muted,
    fontSize: 13,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "900",
    color: COLORS.text,
    marginTop: SPACING.sm,
  },
  serviceCard: {
    width: 150,
    padding: 12,
    marginRight: 12,
    borderRadius: 12,
    justifyContent: "center",
  },
  dropdownContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: "hidden",
  },
  selected: { borderColor: COLORS.secondary, backgroundColor: "#FFFBEB" },
  serviceName: { fontWeight: "900", color: COLORS.text },
  slotGrid: { flexDirection: "row", flexWrap: "wrap", gap: SPACING.sm },
  slot: {
    width: "30%",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingVertical: 12,
    alignItems: "center",
    backgroundColor: COLORS.surface,
  },
  slotSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  slotDisabled: { backgroundColor: "#F3F4F6", opacity: 0.5 },
  slotText: { fontWeight: "800", color: COLORS.text },
  slotTextSelected: { color: "#fff" },
  slotTextDisabled: { color: COLORS.muted },
  slotBooked: {
    fontSize: 10,
    marginTop: 4,
    color: "#EF4444",
    fontWeight: "600",
  },
  paymentMethodContainer: { flexDirection: "row", gap: SPACING.md },
  paymentMethod: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: COLORS.border,
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    alignItems: "center",
  },
  paymentMethodSelected: {
    borderColor: COLORS.secondary,
    backgroundColor: "#FFFBEB",
  },
  paymentMethodText: { fontWeight: "900", fontSize: 16, color: COLORS.text },
  paymentMethodTextSelected: { color: COLORS.primary },
  paymentMethodDesc: {
    marginTop: SPACING.xs,
    fontSize: 12,
    color: COLORS.muted,
  },
});

export default BookingScreen;
