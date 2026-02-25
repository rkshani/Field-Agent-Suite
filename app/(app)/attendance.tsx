import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as Haptics from "expo-haptics";
import { MockAPI, AttendanceRecord } from "@/lib/mockApi";
import { Card } from "@/components/ui/Card";
import { PrimaryButton } from "@/components/ui/PrimaryButton";
import Colors from "@/constants/colors";

export default function AttendanceScreen() {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = Location.useForegroundPermissions();
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [address, setAddress] = useState("");
  const [gettingLocation, setGettingLocation] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [history, setHistory] = useState<AttendanceRecord[]>([]);
  const [todayRecord, setTodayRecord] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    MockAPI.attendance.getHistory().then((data) => {
      setHistory(data);
      const today = new Date().toISOString().split("T")[0];
      const record = data.find((r) => r.date === today) || null;
      setTodayRecord(record);
    });
  }, []);

  const getLocation = async () => {
    if (!permission?.granted) {
      const result = await requestPermission();
      if (!result.granted) {
        Alert.alert("Permission Required", "Location permission is needed for attendance.");
        return;
      }
    }
    setGettingLocation(true);
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      setLocation(loc);
      const [geo] = await Location.reverseGeocodeAsync({ latitude: loc.coords.latitude, longitude: loc.coords.longitude });
      const addr = [geo.name, geo.street, geo.district, geo.city].filter(Boolean).join(", ");
      setAddress(addr);
    } catch (e) {
      Alert.alert("Error", "Could not get location. Please try again.");
    } finally {
      setGettingLocation(false);
    }
  };

  const handleSubmit = async () => {
    if (!location) {
      Alert.alert("No Location", "Please capture your location first.");
      return;
    }
    setSubmitting(true);
    try {
      const record = await MockAPI.attendance.submitAttendance(
        location.coords.latitude,
        location.coords.longitude,
        address
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setTodayRecord(record);
      setHistory((prev) => [record, ...prev]);
      Alert.alert("Attendance Submitted", `Checked in at ${record.checkInTime}\n${address}`);
    } catch (e: any) {
      Alert.alert("Error", e.message);
    } finally {
      setSubmitting(false);
    }
  };

  const bottomInset = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={{ paddingBottom: bottomInset + 20 }} showsVerticalScrollIndicator={false}>
      <View style={styles.header}>
        <View style={styles.headerIcon}>
          <Feather name="map-pin" size={28} color={Colors.white} />
        </View>
        <Text style={styles.headerTitle}>Remote Attendance</Text>
        <Text style={styles.headerSubtitle}>
          {new Date().toLocaleDateString("en-PK", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </Text>
      </View>

      <View style={{ padding: 16, gap: 14 }}>
        {todayRecord ? (
          <Card>
            <View style={styles.checkedInBanner}>
              <Feather name="check-circle" size={22} color={Colors.accent} />
              <View>
                <Text style={styles.checkedInTitle}>Attendance Marked</Text>
                <Text style={styles.checkedInTime}>Checked in at {todayRecord.checkInTime}</Text>
              </View>
            </View>
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={14} color={Colors.gray400} />
              <Text style={styles.locationText}>{todayRecord.address}</Text>
            </View>
            <View style={styles.coordsRow}>
              <Text style={styles.coordsText}>Lat: {todayRecord.latitude.toFixed(4)}</Text>
              <Text style={styles.coordsText}>Lng: {todayRecord.longitude.toFixed(4)}</Text>
            </View>
          </Card>
        ) : (
          <Card>
            <Text style={styles.cardTitle}>Mark Attendance</Text>
            <Pressable
              style={({ pressed }) => [styles.locationCapture, location && styles.locationCaptured, { opacity: pressed ? 0.85 : 1 }]}
              onPress={getLocation}
              disabled={gettingLocation}
            >
              {gettingLocation ? (
                <ActivityIndicator color={Colors.accent} />
              ) : (
                <Feather name="navigation" size={22} color={location ? Colors.accent : Colors.gray400} />
              )}
              <View style={{ flex: 1 }}>
                <Text style={[styles.locationCaptureTitle, location && { color: Colors.accent }]}>
                  {gettingLocation ? "Getting Location..." : location ? "Location Captured" : "Capture Current Location"}
                </Text>
                {location && <Text style={styles.locationAddr}>{address || `${location.coords.latitude.toFixed(4)}, ${location.coords.longitude.toFixed(4)}`}</Text>}
              </View>
              {!gettingLocation && <Feather name={location ? "check-circle" : "chevron-right"} size={18} color={location ? Colors.accent : Colors.gray300} />}
            </Pressable>

            {location && (
              <View style={styles.coordsBox}>
                <View style={styles.coordItem}>
                  <Text style={styles.coordLabel}>Latitude</Text>
                  <Text style={styles.coordValue}>{location.coords.latitude.toFixed(6)}</Text>
                </View>
                <View style={styles.coordItem}>
                  <Text style={styles.coordLabel}>Longitude</Text>
                  <Text style={styles.coordValue}>{location.coords.longitude.toFixed(6)}</Text>
                </View>
                <View style={styles.coordItem}>
                  <Text style={styles.coordLabel}>Accuracy</Text>
                  <Text style={styles.coordValue}>{location.coords.accuracy?.toFixed(0)}m</Text>
                </View>
              </View>
            )}

            <View style={{ marginTop: 14 }}>
              <PrimaryButton
                title="Submit Attendance"
                onPress={handleSubmit}
                loading={submitting}
                disabled={!location}
              />
            </View>
          </Card>
        )}

        <Text style={styles.sectionTitle}>Attendance History</Text>
        {history.map((record) => (
          <Card key={record.id} padding={14}>
            <View style={styles.historyRow}>
              <View style={[styles.historyStatus, { backgroundColor: record.status === "present" ? Colors.accentLight : "#FEE2E2" }]}>
                <Feather name={record.status === "present" ? "check" : "x"} size={14} color={record.status === "present" ? Colors.accent : Colors.danger} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.historyDate}>{new Date(record.date).toLocaleDateString("en-PK", { weekday: "short", day: "numeric", month: "short" })}</Text>
                <Text style={styles.historyAddr}>{record.address}</Text>
              </View>
              <Text style={styles.historyTime}>{record.checkInTime}</Text>
            </View>
          </Card>
        ))}

        {history.length === 0 && (
          <View style={styles.empty}>
            <Feather name="calendar" size={48} color={Colors.gray300} />
            <Text style={styles.emptyText}>No attendance records</Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: Colors.gray50 },
  header: { backgroundColor: Colors.primary, padding: 24, alignItems: "center", gap: 8 },
  headerIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center", marginBottom: 4 },
  headerTitle: { color: Colors.white, fontSize: 20, fontWeight: "700", fontFamily: "Poppins_700Bold" },
  headerSubtitle: { color: "rgba(255,255,255,0.6)", fontSize: 13, fontFamily: "Poppins_400Regular", textAlign: "center" },
  cardTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginBottom: 14 },
  checkedInBanner: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 12 },
  checkedInTitle: { fontSize: 15, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold" },
  checkedInTime: { fontSize: 13, color: Colors.accent, fontFamily: "Poppins_500Medium" },
  locationRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  locationText: { fontSize: 13, color: Colors.gray600, fontFamily: "Poppins_400Regular", flex: 1 },
  coordsRow: { flexDirection: "row", gap: 16, marginTop: 8 },
  coordsText: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  locationCapture: { flexDirection: "row", alignItems: "center", gap: 14, borderWidth: 1.5, borderColor: Colors.gray200, borderRadius: 12, padding: 16, backgroundColor: Colors.gray50, marginBottom: 12 },
  locationCaptured: { borderColor: Colors.accent, backgroundColor: Colors.accentLight },
  locationCaptureTitle: { fontSize: 14, fontWeight: "600", color: Colors.gray600, fontFamily: "Poppins_600SemiBold" },
  locationAddr: { fontSize: 12, color: Colors.accent, fontFamily: "Poppins_400Regular", marginTop: 3 },
  coordsBox: { flexDirection: "row", backgroundColor: Colors.gray50, borderRadius: 10, padding: 12 },
  coordItem: { flex: 1, alignItems: "center" },
  coordLabel: { fontSize: 11, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
  coordValue: { fontSize: 12, fontWeight: "600", color: Colors.gray700, fontFamily: "Poppins_600SemiBold", marginTop: 3 },
  sectionTitle: { fontSize: 16, fontWeight: "700", color: Colors.gray900, fontFamily: "Poppins_700Bold", marginTop: 4 },
  historyRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  historyStatus: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
  historyDate: { fontSize: 13, fontWeight: "600", color: Colors.gray900, fontFamily: "Poppins_600SemiBold" },
  historyAddr: { fontSize: 12, color: Colors.gray400, fontFamily: "Poppins_400Regular", marginTop: 2 },
  historyTime: { fontSize: 13, fontWeight: "600", color: Colors.gray600, fontFamily: "Poppins_600SemiBold" },
  empty: { alignItems: "center", justifyContent: "center", paddingTop: 40, gap: 12 },
  emptyText: { fontSize: 15, color: Colors.gray400, fontFamily: "Poppins_400Regular" },
});
