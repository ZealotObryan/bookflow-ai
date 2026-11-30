import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Redirect, router } from "expo-router";
import { AppScreen, Card, Field, Heading, InlineMessage, LoadingScreen, PrimaryButton, formatMoney } from "@/src/components/ui";
import { useAuth } from "@/src/auth/AuthProvider";
import type { AvailabilityResponse, AvailabilitySlot, Booking, Customer, Service } from "@/src/auth/types";
import { colors } from "@/src/theme";

function makeIdempotencyKey() {
  return `mobile-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function businessDate(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function dateLabel(date: Date, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: timezone,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(date);
}

function timeLabel(value: string, timezone: string) {
  return new Intl.DateTimeFormat(undefined, {
    timeZone: timezone,
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

export default function NewBookingScreen() {
  const { user, activeBusiness, request } = useAuth();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [newCustomer, setNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerPhone, setNewCustomerPhone] = useState("");
  const [newCustomerEmail, setNewCustomerEmail] = useState("");
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [slots, setSlots] = useState<AvailabilitySlot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<AvailabilitySlot | null>(null);
  const [notes, setNotes] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(makeIdempotencyKey);
  const [loading, setLoading] = useState(true);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(false);
  const submissionLock = useRef(false);
  const [error, setError] = useState("");
  const [availabilityError, setAvailabilityError] = useState("");

  const days = useMemo(() => Array.from({ length: 7 }, (_, index) => {
    const day = new Date();
    day.setDate(day.getDate() + index);
    day.setHours(12, 0, 0, 0);
    return day;
  }), []);

  const loadOptions = useCallback(async () => {
    if (!activeBusiness) return;
    setLoading(true);
    setError("");
    try {
      const [customerRows, serviceRows] = await Promise.all([
        request<Customer[]>(`/businesses/${activeBusiness.id}/customers`),
        request<Service[]>(`/businesses/${activeBusiness.id}/services`),
      ]);
      setCustomers(customerRows);
      setServices(serviceRows.filter((item) => item.status === "active"));
      setSelectedCustomerId((current) => current || customerRows[0]?.id || "");
      setSelectedServiceId((current) => current || serviceRows.find((item) => item.status === "active")?.id || "");
      if (customerRows.length === 0) setNewCustomer(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Booking options could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [activeBusiness, request]);

  useEffect(() => { void loadOptions(); }, [loadOptions]);

  const loadAvailability = useCallback(async () => {
    if (!activeBusiness || !selectedServiceId) {
      setSlots([]);
      return;
    }
    setAvailabilityLoading(true);
    setAvailabilityError("");
    setSelectedSlot(null);
    try {
      const day = businessDate(selectedDate, activeBusiness.timezone);
      const result = await request<AvailabilityResponse>(
        `/businesses/${activeBusiness.id}/availability?service_id=${selectedServiceId}&date=${day}&slot_interval_minutes=15`,
      );
      setSlots(result.slots);
    } catch (cause) {
      setAvailabilityError(cause instanceof Error ? cause.message : "Availability could not be loaded.");
      setSlots([]);
    } finally {
      setAvailabilityLoading(false);
    }
  }, [activeBusiness, request, selectedServiceId, selectedDate]);

  useEffect(() => { void loadAvailability(); }, [loadAvailability]);

  const visibleCustomers = customers.filter((customer) =>
    customer.display_name.toLowerCase().includes(customerSearch.toLowerCase())
    || (customer.phone_e164 ?? "").includes(customerSearch),
  );

  async function createBooking() {
    if (submissionLock.current || !activeBusiness || !selectedServiceId || !selectedSlot) return;
    if (!newCustomer && !selectedCustomerId) {
      setError("Choose a customer before creating the booking.");
      return;
    }
    if (newCustomer && newCustomerName.trim().length < 2) {
      setError("Enter the customer's name.");
      return;
    }
    if (newCustomer && newCustomerPhone.trim().length < 7) {
      setError("Enter a valid customer phone number, including the country code.");
      return;
    }

    submissionLock.current = true;
    setSaving(true);
    setError("");
    try {
      let customerId = selectedCustomerId;
      if (newCustomer) {
        const createdCustomer = await request<Customer>(`/businesses/${activeBusiness.id}/customers`, {
          method: "POST",
          body: JSON.stringify({
            display_name: newCustomerName.trim(),
            phone_e164: newCustomerPhone.trim(),
            email: newCustomerEmail.trim() || null,
          }),
        });
        customerId = createdCustomer.id;
        setCustomers((current) => [createdCustomer, ...current]);
        setSelectedCustomerId(createdCustomer.id);
        setNewCustomer(false);
      }

      const booking = await request<Booking>(`/businesses/${activeBusiness.id}/bookings`, {
        method: "POST",
        body: JSON.stringify({
          customer_id: customerId,
          idempotency_key: idempotencyKey,
          notes: notes.trim() || null,
          segments: [{
            service_id: selectedServiceId,
            employee_id: selectedSlot.employee_id,
            starts_at: selectedSlot.starts_at,
          }],
        }),
      });

      setCreated(true);
      Alert.alert(
        "Booking created",
        `${booking.booking_reference} is on a 10-minute hold. Confirm it from your Bookings screen before the hold expires.`,
        [{ text: "View bookings", onPress: () => router.replace("/(tabs)/bookings") }],
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The booking could not be created.");
    } finally {
      submissionLock.current = false;
      setSaving(false);
    }
  }

  if (!user) return <Redirect href="/sign-in" />;
  if (!activeBusiness) return <Redirect href="/business-select" />;
  if (loading) return <LoadingScreen label="Preparing booking options…" />;

  const selectedService = services.find((item) => item.id === selectedServiceId);

  return (
    <AppScreen>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}><Text style={styles.back}>‹ Back</Text></Pressable>
        <Heading title="New booking" subtitle={activeBusiness.name} />
      </View>
      {error ? <InlineMessage>{error}</InlineMessage> : null}

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>1. Customer</Text>
          {customers.length > 0 ? (
            <Text onPress={() => {
              setNewCustomer((value) => !value);
              setError("");
            }} style={styles.switch}>{newCustomer ? "Choose existing" : "Add new customer"}</Text>
          ) : null}
        </View>
        {newCustomer ? (
          <Card>
            <Field label="Customer name" value={newCustomerName} onChangeText={(value) => { setNewCustomerName(value); setIdempotencyKey(makeIdempotencyKey()); }} placeholder="Full name" autoCapitalize="words" />
            <Field label="Phone number" value={newCustomerPhone} onChangeText={(value) => { setNewCustomerPhone(value); setIdempotencyKey(makeIdempotencyKey()); }} placeholder="+265…" keyboardType="phone-pad" />
            <Field label="Email (optional)" value={newCustomerEmail} onChangeText={(value) => { setNewCustomerEmail(value); setIdempotencyKey(makeIdempotencyKey()); }} placeholder="customer@example.com" keyboardType="email-address" />
          </Card>
        ) : (
          <>
            <TextInput value={customerSearch} onChangeText={setCustomerSearch} placeholder="Search customers" placeholderTextColor={colors.textMuted} style={styles.search} />
            <View style={styles.customerList}>
              {visibleCustomers.slice(0, 8).map((customer) => (
                <Pressable key={customer.id} onPress={() => { setSelectedCustomerId(customer.id); setIdempotencyKey(makeIdempotencyKey()); }} style={[styles.customerOption, selectedCustomerId === customer.id && styles.selectedOption]}>
                  <Text style={[styles.customerName, selectedCustomerId === customer.id && styles.selectedText]}>{customer.display_name}</Text>
                  <Text style={[styles.customerPhone, selectedCustomerId === customer.id && styles.selectedText]}>{customer.phone_e164 || customer.email || "No contact details"}</Text>
                </Pressable>
              ))}
              {visibleCustomers.length === 0 ? <Text style={styles.helper}>No matching customers. Add them as a new customer.</Text> : null}
            </View>
          </>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>2. Service</Text>
        <View style={styles.options}>
          {services.map((service) => (
            <Pressable key={service.id} onPress={() => { setSelectedServiceId(service.id); setIdempotencyKey(makeIdempotencyKey()); }} style={[styles.serviceOption, selectedServiceId === service.id && styles.selectedOption]}>
              <Text style={[styles.customerName, selectedServiceId === service.id && styles.selectedText]}>{service.name}</Text>
              <Text style={[styles.customerPhone, selectedServiceId === service.id && styles.selectedText]}>{service.duration_minutes} min · {formatMoney(service.price_amount, activeBusiness.currency)}</Text>
            </Pressable>
          ))}
          {services.length === 0 ? <InlineMessage tone="info">Create an active service on the BookFlow website before taking bookings.</InlineMessage> : null}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>3. Date</Text>
        <View style={styles.days}>
          {days.map((day) => {
            const active = businessDate(day, activeBusiness.timezone) === businessDate(selectedDate, activeBusiness.timezone);
            return (
              <Pressable key={businessDate(day, activeBusiness.timezone)} onPress={() => { setSelectedDate(day); setIdempotencyKey(makeIdempotencyKey()); }} style={[styles.day, active && styles.dayActive]}>
                <Text style={[styles.dayText, active && styles.selectedText]}>{dateLabel(day, activeBusiness.timezone)}</Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>4. Available time</Text>
        {availabilityLoading ? <Text style={styles.helper}>Checking live availability…</Text> : null}
        {availabilityError ? <InlineMessage>{availabilityError}</InlineMessage> : null}
        {!availabilityLoading && slots.length === 0 && !availabilityError ? (
          <Card><Text style={styles.helper}>No available times for this service on this date. Try another day.</Text></Card>
        ) : null}
        <View style={styles.slots}>
          {slots.slice(0, 24).map((slot, index) => {
            const active = selectedSlot?.starts_at === slot.starts_at && selectedSlot?.employee_id === slot.employee_id;
            return (
              <Pressable key={`${slot.starts_at}-${slot.employee_id ?? index}`} onPress={() => { setSelectedSlot(slot); setIdempotencyKey(makeIdempotencyKey()); }} style={[styles.slot, active && styles.slotActive]}>
                <Text style={[styles.slotTime, active && styles.selectedText]}>{timeLabel(slot.starts_at, activeBusiness.timezone)}</Text>
                {slot.employee_name ? <Text style={[styles.slotEmployee, active && styles.selectedText]}>{slot.employee_name}</Text> : null}
              </Pressable>
            );
          })}
        </View>
        {slots.length > 24 ? <Text style={styles.helper}>Showing the first 24 available times.</Text> : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>5. Notes (optional)</Text>
        <TextInput value={notes} onChangeText={setNotes} placeholder="Add any useful details for the team…" placeholderTextColor={colors.textMuted} multiline onChangeText={(value) => { setNotes(value); setIdempotencyKey(makeIdempotencyKey()); }} style={styles.notes} />
      </View>

      {selectedService && selectedSlot ? (
        <Card style={styles.summary}>
          <Text style={styles.summaryTitle}>Booking summary</Text>
          <Text style={styles.summaryLine}>{selectedService.name} · {selectedService.duration_minutes} minutes</Text>
          <Text style={styles.summaryLine}>{dateLabel(selectedDate, activeBusiness.timezone)} · {timeLabel(selectedSlot.starts_at, activeBusiness.timezone)}</Text>
          {selectedSlot.employee_name ? <Text style={styles.summaryLine}>{selectedSlot.employee_name}</Text> : null}
          <Text style={styles.summaryPrice}>{formatMoney(selectedService.price_amount, activeBusiness.currency)}</Text>
        </Card>
      ) : null}

      <PrimaryButton
        title={created ? "Booking created" : "Create booking hold"}
        onPress={() => void createBooking()}
        loading={saving}
        disabled={created || !selectedServiceId || !selectedSlot || (!newCustomer && !selectedCustomerId) || (newCustomer && (!newCustomerName.trim() || !newCustomerPhone.trim()))}
      />
      <Text style={styles.footer}>BookFlow checks availability again on the server when you submit. The appointment is only confirmed after you confirm the hold.</Text>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 12 },
  back: { color: colors.success, fontWeight: "800", fontSize: 14 },
  section: { gap: 11 },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  sectionTitle: { color: colors.text, fontSize: 16, fontWeight: "900" },
  switch: { color: colors.success, fontSize: 12, fontWeight: "800" },
  search: { backgroundColor: "#FFFFFF", borderColor: colors.border, borderWidth: 1, borderRadius: 13, minHeight: 48, paddingHorizontal: 14, color: colors.text },
  customerList: { gap: 8 },
  customerOption: { borderWidth: 1, borderColor: colors.border, backgroundColor: "#FFFFFF", borderRadius: 13, padding: 12, gap: 3 },
  serviceOption: { borderWidth: 1, borderColor: colors.border, backgroundColor: "#FFFFFF", borderRadius: 13, padding: 12, gap: 4, minWidth: "47%", flexGrow: 1 },
  selectedOption: { backgroundColor: colors.forest, borderColor: colors.forest },
  customerName: { color: colors.text, fontSize: 13, fontWeight: "800" },
  customerPhone: { color: colors.textMuted, fontSize: 11 },
  selectedText: { color: "#FFFFFF" },
  helper: { color: colors.textMuted, fontSize: 12, lineHeight: 18 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  days: { flexDirection: "row", gap: 7 },
  day: { flex: 1, minHeight: 55, borderWidth: 1, borderColor: colors.border, backgroundColor: "#FFFFFF", borderRadius: 12, paddingHorizontal: 4, alignItems: "center", justifyContent: "center" },
  dayActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  dayText: { color: colors.text, fontSize: 10, fontWeight: "800", textAlign: "center" },
  slots: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: { minWidth: "30%", flexGrow: 1, borderWidth: 1, borderColor: colors.border, backgroundColor: "#FFFFFF", borderRadius: 12, padding: 10, alignItems: "center", gap: 3 },
  slotActive: { backgroundColor: colors.forest, borderColor: colors.forest },
  slotTime: { color: colors.text, fontSize: 13, fontWeight: "900" },
  slotEmployee: { color: colors.textMuted, fontSize: 9, textAlign: "center" },
  notes: { minHeight: 88, textAlignVertical: "top", backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: colors.border, borderRadius: 13, padding: 13, color: colors.text },
  summary: { borderColor: colors.forest, borderWidth: 1.5 },
  summaryTitle: { color: colors.forest, fontSize: 14, fontWeight: "900" },
  summaryLine: { color: colors.textMuted, fontSize: 12 },
  summaryPrice: { color: colors.forest, fontSize: 19, fontWeight: "900" },
  footer: { color: colors.textMuted, fontSize: 11, lineHeight: 17, textAlign: "center" },
});
