import React, { useState, useEffect, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Platform,
  FlatList,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
} from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { loadData, saveData } from "@/lib/masterDataStorage";
import { fetchDirectForCreateOrder } from "@/lib/masterDataApi";
import { getApiUrl } from "@/lib/query-client";
import { useAuth } from "@/context/AuthContext";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";

const TCL_GREEN = "#0A6B3C";
const TCL_GREEN_LIGHT = "#E6F4ED";
const TCL_GREEN_DARK = "#085530";
const GRAY_50 = "#F9FAFB";
const GRAY_100 = "#F3F4F6";
const GRAY_200 = "#E5E7EB";
const GRAY_300 = "#D1D5DB";
const GRAY_400 = "#9CA3AF";
const GRAY_500 = "#6B7280";
const GRAY_700 = "#374151";
const GRAY_900 = "#111827";
const DANGER = "#DC2626";
const LOCAL_INV_KEY = "@tcl_local_inv_no";

interface StoreItem {
  storeid: string;
  storename: string;
  shortcode?: string;
}

interface PartyItem {
  id: string;
  name: string;
  cityname?: string;
  bazarname?: string;
  address?: string;
  phone?: string;
  partystoreid?: string;
}

interface GoodsAgencyItem {
  id: string | number;
  agency_name: string;
  city?: string;
}

interface PackageItem {
  package_id: string;
  package_title: string;
  order_isactive?: string;
  package_type?: string;
}

interface BookItem {
  bookid: string;
  bookcode: string;
  bookname: string;
  allprices?: string;
  group_id?: string;
  order_allowed?: string;
}

interface CartItem {
  bookid: string;
  bookcode: string;
  bookname: string;
  quantity: number;
  price: number;
  discountPct: number;
}

interface VisitData {
  visit_id: string;
  routeid: string;
  cityids?: string;
  routes?: string;
}

function getProxyBaseUrl(): string {
  if (Platform.OS === "web" && typeof window !== "undefined") {
    const origin = window.location.origin;
    if (origin.includes(":8081")) {
      return origin.replace(":8081", ":5000");
    }
    return getApiUrl().replace(/\/$/, "");
  }
  return getApiUrl().replace(/\/$/, "");
}

function parsePrice(allprices: string | undefined, packageId: string): number {
  if (!allprices) return 0;
  const parts = allprices.split(",");
  for (const part of parts) {
    const [pid, priceStr] = part.split(":");
    if (pid === packageId) {
      return parseFloat(priceStr) || 0;
    }
  }
  if (parts.length > 0) {
    const [, priceStr] = parts[0].split(":");
    return parseFloat(priceStr) || 0;
  }
  return 0;
}

async function getNextLocalInvNo(): Promise<number> {
  try {
    const val = await AsyncStorage.getItem(LOCAL_INV_KEY);
    const next = val ? parseInt(val) + 1 : 1;
    await AsyncStorage.setItem(LOCAL_INV_KEY, String(next));
    return next;
  } catch {
    return 1;
  }
}

export default function CreateOrderScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const userId = user?.username || "";
  if (!userId) {
    console.warn("[CreateOrder] No employee ID found - user not logged in properly");
  }

  const [stores, setStores] = useState<StoreItem[]>([]);
  const [parties, setParties] = useState<PartyItem[]>([]);
  const [agencies, setAgencies] = useState<GoodsAgencyItem[]>([]);
  const [packages, setPackages] = useState<PackageItem[]>([]);
  const [items, setItems] = useState<BookItem[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [loadingLabel, setLoadingLabel] = useState("Loading master data...");

  const [visitData, setVisitData] = useState<VisitData | null>(null);
  const [visitLoading, setVisitLoading] = useState(false);
  const [selectedParty, setSelectedParty] = useState<PartyItem | null>(null);
  const [selectedAgency, setSelectedAgency] = useState<GoodsAgencyItem | null>(null);
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [selectedPackage, setSelectedPackage] = useState<PackageItem | null>(null);
  const [selectedDeliveryStore, setSelectedDeliveryStore] = useState<StoreItem | null>(null);
  const [localInvNo, setLocalInvNo] = useState(0);
  const [remarks, setRemarks] = useState("");
  const [specialRemarks, setSpecialRemarks] = useState("");
  const [specialPrice, setSpecialPrice] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [addItemQty, setAddItemQty] = useState("1");

  const [showPartyPicker, setShowPartyPicker] = useState(false);
  const [showAgencyPicker, setShowAgencyPicker] = useState(false);
  const [showPackagePicker, setShowPackagePicker] = useState(false);
  const [showItemPicker, setShowItemPicker] = useState(false);
  const [showDeliveryStorePicker, setShowDeliveryStorePicker] = useState(false);
  const [searchText, setSearchText] = useState("");

  const orderDate = new Date().toISOString().replace("T", " ").substring(0, 19);

  useEffect(() => {
    (async () => {
      try {
        setLoadingLabel("Loading master data...");
        const [storesData, partiesData, agenciesData, packagesData, itemsData] = await Promise.all([
          loadData<StoreItem[]>("stores"),
          loadData<PartyItem[]>("parties"),
          loadData<GoodsAgencyItem[]>("goodsAgency"),
          loadData<PackageItem[]>("packages"),
          loadData<BookItem[]>("items"),
        ]);

        const hasEssentialData = (partiesData?.length ?? 0) > 0 && (itemsData?.length ?? 0) > 0;

        if (hasEssentialData) {
          setStores(storesData || []);
          setParties(partiesData || []);
          setAgencies(agenciesData || []);
          const activePackages = (packagesData || []).filter(
            (p) => p.order_isactive === "1" || !p.order_isactive
          );
          setPackages(activePackages);
          setItems(itemsData || []);
        } else {
          setLoadingLabel("Fetching data from server...");
          const fallback = await fetchDirectForCreateOrder(userId || "1013");
          setStores(fallback.stores || []);
          setParties(fallback.parties || []);
          setAgencies(fallback.goodsAgency || []);
          const activePackages = (fallback.packages || []).filter(
            (p: any) => p.order_isactive === "1" || !p.order_isactive
          );
          setPackages(activePackages);
          setItems(fallback.items || []);

          const savePromises: Promise<void>[] = [];
          if (fallback.stores.length > 0) savePromises.push(saveData("stores", fallback.stores));
          if (fallback.parties.length > 0) savePromises.push(saveData("parties", fallback.parties));
          if (fallback.goodsAgency.length > 0) savePromises.push(saveData("goodsAgency", fallback.goodsAgency));
          if (fallback.packages.length > 0) savePromises.push(saveData("packages", fallback.packages));
          if (fallback.items.length > 0) savePromises.push(saveData("items", fallback.items));
          Promise.all(savePromises).catch((e) => console.warn("[CreateOrder] Failed to cache fallback data:", e));
        }

        const invNo = await getNextLocalInvNo();
        setLocalInvNo(invNo);
      } catch (e) {
        console.error("Error loading master data:", e);
      } finally {
        setDataLoading(false);
      }
    })();
  }, []);

  const fetchVisit = useCallback(async () => {
    if (!userId) {
      Alert.alert("Error", "Employee ID not found. Please log in again.");
      return;
    }
    setVisitLoading(true);
    console.log(`[CreateOrder] Fetching visit for employee ID: ${userId}`);
    try {
      let url: string;
      if (Platform.OS === "web") {
        const base = getProxyBaseUrl();
        url = `${base}/api/tcl/visits?userid=${userId}`;
      } else {
        url = `https://www.hisaab.org/tclorder_apis/taj_api.php?getVisits=1&userid=${userId}`;
      }
      const res = await fetch(url);
      if (!res.ok) {
        Alert.alert("Error", `Visit API returned status ${res.status}`);
        return;
      }
      const text = await res.text();
      if (text && text.trim()) {
        const data = JSON.parse(text);
        const arr = Array.isArray(data) ? data : data.data || [];
        if (arr.length > 0) {
          setVisitData(arr[0]);
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        } else {
          Alert.alert("No Visit", "No active visit found for this employee.");
        }
      } else {
        Alert.alert("No Visit", "Empty response from visit API.");
      }
    } catch (e: any) {
      Alert.alert("Error", "Failed to fetch visit: " + (e.message || ""));
    } finally {
      setVisitLoading(false);
    }
  }, [userId]);

  const addItem = useCallback((item: BookItem) => {
    setShowItemPicker(false);
    setSearchText("");
    const qty = parseInt(addItemQty) || 1;
    const existing = cart.findIndex((c) => c.bookid === item.bookid);
    if (existing >= 0) {
      const updated = [...cart];
      updated[existing].quantity += qty;
      setCart(updated);
    } else {
      const price = selectedPackage
        ? parsePrice(item.allprices, selectedPackage.package_id)
        : 0;
      setCart((prev) => [
        ...prev,
        {
          bookid: item.bookid,
          bookcode: item.bookcode,
          bookname: item.bookname,
          quantity: qty,
          price,
          discountPct: 0,
        },
      ]);
    }
    setAddItemQty("1");
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }, [cart, selectedPackage, addItemQty]);

  const updateQty = (idx: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((_, i) => i !== idx));
    } else {
      const updated = [...cart];
      updated[idx].quantity = qty;
      setCart(updated);
    }
  };

  const updateDiscountPct = (idx: number, pct: number) => {
    const updated = [...cart];
    updated[idx].discountPct = isNaN(pct) ? 0 : Math.min(100, Math.max(0, pct));
    setCart(updated);
  };

  const grossTotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
  const discountTotal = cart.reduce((s, i) => s + (i.price * i.quantity * i.discountPct / 100), 0);
  const netTotal = grossTotal - discountTotal;

  const handleSubmit = async () => {
    if (!userId) return Alert.alert("Error", "Employee ID not found. Please log in again.");
    if (!selectedParty) return Alert.alert("Required", "Please select a party");
    if (!selectedPackage) return Alert.alert("Required", "Please select a package");
    if (cart.length === 0) return Alert.alert("Required", "Please add at least one item");

    setSubmitting(true);
    try {
      const orderData: Record<string, string> = {
        partyid: selectedParty.id,
        package_id: selectedPackage.package_id,
        employeeid: userId,
        storeid: selectedDeliveryStore ? selectedDeliveryStore.storeid : "0",
        goodsagency_id: selectedAgency ? String(selectedAgency.id) : "0",
        remarks: remarks,
        booking_type: "2",
        countryid: "1",
        localinvno: String(localInvNo),
        isandroid: "1",
        dallor_rate: "0",
        delivery_party: "0",
        deal_id: "0",
        is_po: "0",
        fk_po_id: "0",
        isreoder: "0",
        istrade: "0",
      };

      if (visitData) {
        orderData.visitid = visitData.visit_id;
        orderData.routeid = visitData.routeid;
      }
      if (deliveryAddress) {
        orderData.delivery_address = deliveryAddress;
      }
      if (specialRemarks) {
        orderData.special_remarks = specialRemarks;
      }
      if (specialPrice) {
        orderData.special_price = specialPrice;
      }

      const itemsPayload = cart.map((c) => ({
        bookid: c.bookid,
        qty: c.quantity,
        price: c.price,
        bookcode: c.bookcode,
        discount_pct: c.discountPct,
      }));
      orderData.items = JSON.stringify(itemsPayload);

      let res: Response;
      if (Platform.OS === "web") {
        const base = getProxyBaseUrl();
        const url = `${base}/api/tcl/upload-order`;
        res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(orderData),
        });
      } else {
        const url = "https://www.hisaab.org/tclorder_apis/taj_api.php?postOrderZ=1";
        const formData = new FormData();
        for (const [key, value] of Object.entries(orderData)) {
          formData.append(key, value);
        }
        res = await fetch(url, {
          method: "POST",
          body: formData,
        });
      }

      const responseText = await res.text();
      let result: any;
      try {
        result = JSON.parse(responseText);
      } catch {
        result = { status: "unknown", raw: responseText };
      }

      if (result.status === "success" || result.status === "unknown") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        Alert.alert("Success", "Order submitted successfully!", [
          { text: "OK", onPress: () => router.back() },
        ]);
      } else {
        Alert.alert(
          "Order Submitted",
          `Server response: ${result.data || result.raw || JSON.stringify(result)}`,
          [{ text: "OK", onPress: () => router.back() }]
        );
      }
    } catch (e: any) {
      Alert.alert("Error", e.message || "Failed to submit order");
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    Alert.alert("Reset", "Clear all fields?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reset",
        style: "destructive",
        onPress: () => {
          setVisitData(null);
          setSelectedParty(null);
          setSelectedAgency(null);
          setSelectedPackage(null);
          setSelectedDeliveryStore(null);
          setDeliveryAddress("");
          setRemarks("");
          setSpecialRemarks("");
          setSpecialPrice("");
          setCart([]);
          setAddItemQty("1");
        },
      },
    ]);
  };

  const hasMasterData = parties.length > 0 && items.length > 0;

  if (dataLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={TCL_GREEN} size="large" />
        <Text style={styles.loadingText}>{loadingLabel}</Text>
      </View>
    );
  }

  if (!hasMasterData) {
    return (
      <View style={styles.loadingContainer}>
        <Feather name="alert-circle" size={40} color={GRAY_400} />
        <Text style={styles.loadingText}>Master data not available</Text>
        <Text style={[styles.loadingText, { fontSize: 12, marginTop: -4 }]}>
          Please sync data from the home screen first
        </Text>
        <Pressable
          style={[styles.submitBtn, { paddingHorizontal: 24, marginTop: 12 }]}
          onPress={() => router.back()}
        >
          <Text style={styles.submitText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ padding: 12, paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.visitRow}>
          <Pressable
            style={[styles.visitBtn, visitLoading && { opacity: 0.6 }]}
            onPress={fetchVisit}
            disabled={visitLoading}
          >
            {visitLoading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Feather name="map-pin" size={14} color="#fff" />
                <Text style={styles.visitBtnText}>Visit</Text>
              </>
            )}
          </Pressable>
          <View style={styles.visitIdBox}>
            <Text style={styles.visitIdText}>
              {visitData ? visitData.visit_id : "—"}
            </Text>
            {visitData?.routes && (
              <Text style={styles.visitRouteText}>{visitData.routes}</Text>
            )}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.fieldLabel}>Party</Text>
          <Pressable
            style={[styles.selector, selectedParty && styles.selectorActive]}
            onPress={() => { setSearchText(""); setShowPartyPicker(true); }}
          >
            <View style={{ flex: 1 }}>
              <Text style={selectedParty ? styles.selectorValue : styles.selectorPlaceholder}>
                {selectedParty ? selectedParty.name : "Search Party"}
              </Text>
              {selectedParty?.cityname && (
                <Text style={styles.selectorSub}>{selectedParty.cityname}</Text>
              )}
            </View>
            <Feather name="search" size={16} color={GRAY_400} />
          </Pressable>

          <Text style={styles.fieldLabel}>Goods Agency</Text>
          <Pressable
            style={[styles.selector, selectedAgency && styles.selectorActive]}
            onPress={() => { setSearchText(""); setShowAgencyPicker(true); }}
          >
            <Text style={selectedAgency ? styles.selectorValue : styles.selectorPlaceholder}>
              {selectedAgency ? selectedAgency.agency_name : "Select Agency"}
            </Text>
            <Feather name="chevron-down" size={16} color={GRAY_400} />
          </Pressable>

          <Text style={styles.fieldLabel}>Delivery Address</Text>
          <TextInput
            style={styles.remarksInput}
            value={deliveryAddress}
            onChangeText={setDeliveryAddress}
            placeholder="Enter delivery address..."
            placeholderTextColor={GRAY_400}
          />

          <Text style={styles.fieldLabel}>Package</Text>
          <Pressable
            style={[styles.selector, selectedPackage && styles.selectorActive]}
            onPress={() => { setSearchText(""); setShowPackagePicker(true); }}
          >
            <Text style={selectedPackage ? styles.selectorValue : styles.selectorPlaceholder}>
              {selectedPackage ? selectedPackage.package_title : "Select Package"}
            </Text>
            <Feather name="chevron-down" size={16} color={GRAY_400} />
          </Pressable>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Add Item</Text>
          <View style={styles.addItemRow}>
            <Pressable
              style={[styles.itemSearchBtn, { flex: 1 }]}
              onPress={() => { setSearchText(""); setShowItemPicker(true); }}
            >
              <Feather name="search" size={14} color={GRAY_500} />
              <Text style={styles.itemSearchText}>Search Item...</Text>
            </Pressable>
            <TextInput
              style={styles.qtyInput}
              value={addItemQty}
              onChangeText={setAddItemQty}
              keyboardType="numeric"
              placeholder="QTY"
              placeholderTextColor={GRAY_400}
            />
            <Pressable
              style={styles.addBtn}
              onPress={() => { setSearchText(""); setShowItemPicker(true); }}
            >
              <Feather name="plus" size={16} color="#fff" />
              <Text style={styles.addBtnText}>ADD</Text>
            </Pressable>
          </View>

          <View style={styles.specialRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabelSmall}>Special Remarks</Text>
              <TextInput
                style={styles.smallInput}
                value={specialRemarks}
                onChangeText={setSpecialRemarks}
                placeholder="Remarks..."
                placeholderTextColor={GRAY_400}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.fieldLabelSmall}>Special Price</Text>
              <TextInput
                style={styles.smallInput}
                value={specialPrice}
                onChangeText={setSpecialPrice}
                placeholder="Price..."
                placeholderTextColor={GRAY_400}
                keyboardType="numeric"
              />
            </View>
          </View>
        </View>

        <View style={styles.dateRow}>
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>Date</Text>
            <Text style={styles.dateValue}>{orderDate}</Text>
          </View>
          <View style={styles.dateBox}>
            <Text style={styles.dateLabel}>ID</Text>
            <Text style={styles.dateValue}>{localInvNo}</Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.itemsHeader}>
            <Text style={styles.sectionTitle}>Items ({cart.length})</Text>
          </View>

          {cart.length === 0 ? (
            <View style={styles.emptyItems}>
              <Feather name="package" size={28} color={GRAY_300} />
              <Text style={styles.emptyText}>No items added</Text>
            </View>
          ) : (
            <>
              <View style={styles.tableHeader}>
                <Text style={[styles.thText, { flex: 2.5 }]}>ITEM NAME</Text>
                <Text style={[styles.thText, { width: 55 }]}>PRICE</Text>
                <Text style={[styles.thText, { width: 50 }]}>QTY</Text>
                <Text style={[styles.thText, { width: 40 }]}>%age</Text>
                <Text style={[styles.thText, { width: 60 }]}>TOTAL</Text>
                <View style={{ width: 24 }} />
              </View>
              {cart.map((item, idx) => {
                const itemTotal = item.price * item.quantity;
                const discountAmt = itemTotal * item.discountPct / 100;
                const lineTotal = itemTotal - discountAmt;
                return (
                  <View key={item.bookid} style={[styles.tableRow, idx % 2 === 0 && styles.tableRowAlt]}>
                    <View style={{ flex: 2.5 }}>
                      <Text style={styles.itemCode}>{item.bookcode}</Text>
                      <Text style={styles.itemName} numberOfLines={1}>{item.bookname}</Text>
                    </View>
                    <Text style={styles.priceCell}>{item.price > 0 ? item.price.toFixed(0) : "0"}</Text>
                    <TextInput
                      style={styles.qtyCell}
                      value={String(item.quantity)}
                      onChangeText={(t) => {
                        const n = parseInt(t) || 0;
                        if (n <= 0) return;
                        updateQty(idx, n);
                      }}
                      keyboardType="numeric"
                      selectTextOnFocus
                    />
                    <TextInput
                      style={styles.pctCell}
                      value={item.discountPct > 0 ? String(item.discountPct) : ""}
                      onChangeText={(t) => updateDiscountPct(idx, parseFloat(t) || 0)}
                      keyboardType="numeric"
                      placeholder="0"
                      placeholderTextColor={GRAY_400}
                      selectTextOnFocus
                    />
                    <Text style={styles.totalCell}>{lineTotal.toFixed(0)}</Text>
                    <Pressable onPress={() => updateQty(idx, 0)} hitSlop={8} style={{ width: 24, alignItems: "center" }}>
                      <Feather name="trash-2" size={13} color={DANGER} />
                    </Pressable>
                  </View>
                );
              })}
            </>
          )}
        </View>

        {cart.length > 0 && (
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Gross Amount</Text>
              <Text style={styles.summaryValue}>Rs. {grossTotal.toLocaleString("en-PK")}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Discount</Text>
              <Text style={[styles.summaryValue, { color: DANGER }]}>
                - Rs. {discountTotal.toLocaleString("en-PK")}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.grandTotalRow]}>
              <Text style={styles.grandTotalLabel}>Net Amount</Text>
              <Text style={styles.grandTotalValue}>
                Rs. {netTotal.toLocaleString("en-PK")}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.card}>
          <View style={styles.empIdRow}>
            <Feather name="user" size={14} color={TCL_GREEN} />
            <Text style={styles.empIdLabel}>Employee ID:</Text>
            <Text style={styles.empIdValue}>{userId}</Text>
          </View>

          <Text style={styles.fieldLabel}>Want to add Remarks?</Text>
          <TextInput
            style={styles.remarksInput}
            value={remarks}
            onChangeText={setRemarks}
            placeholder="Order remarks..."
            placeholderTextColor={GRAY_400}
            multiline
            numberOfLines={2}
          />

          <Text style={styles.fieldLabel}>Delivery</Text>
          <Pressable
            style={[styles.selector, selectedDeliveryStore && styles.selectorActive]}
            onPress={() => { setSearchText(""); setShowDeliveryStorePicker(true); }}
          >
            <Text style={selectedDeliveryStore ? styles.selectorValue : styles.selectorPlaceholder}>
              {selectedDeliveryStore ? selectedDeliveryStore.storename : "Select Delivery Store"}
            </Text>
            <Feather name="chevron-down" size={16} color={GRAY_400} />
          </Pressable>
        </View>

        <View style={styles.actionRow}>
          <Pressable style={styles.resetBtn} onPress={handleReset}>
            <Feather name="refresh-cw" size={16} color={TCL_GREEN} />
            <Text style={styles.resetText}>RESET</Text>
          </Pressable>
          <Pressable
            style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={submitting}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Feather name="check-circle" size={16} color="#fff" />
                <Text style={styles.submitText}>FINALIZE</Text>
              </>
            )}
          </Pressable>
        </View>
      </ScrollView>

      <PickerModal
        visible={showPartyPicker}
        title="Search Party"
        data={parties}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClose={() => setShowPartyPicker(false)}
        renderItem={(item: PartyItem) => ({
          title: `${item.id}_${item.name}`,
          sub: [item.cityname, item.bazarname].filter(Boolean).join(" - "),
        })}
        onSelect={(item: PartyItem) => { setSelectedParty(item); setShowPartyPicker(false); setDeliveryAddress(item.address ? item.address.trim() : ""); }}
        filterFn={(item: PartyItem, q: string) =>
          item.name.toLowerCase().includes(q) ||
          (item.cityname || "").toLowerCase().includes(q) ||
          String(item.id).includes(q)
        }
        insets={insets}
        showCount
      />

      <PickerModal
        visible={showPackagePicker}
        title="Select Package"
        data={packages}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClose={() => setShowPackagePicker(false)}
        renderItem={(item: PackageItem) => ({
          title: item.package_title,
          sub: item.package_type || "",
        })}
        onSelect={(item: PackageItem) => {
          setSelectedPackage(item);
          setShowPackagePicker(false);
          if (cart.length > 0) {
            setCart((prev) =>
              prev.map((c) => {
                const bookItem = items.find((b) => b.bookid === c.bookid);
                const newPrice = bookItem ? parsePrice(bookItem.allprices, item.package_id) : c.price;
                return { ...c, price: newPrice };
              })
            );
          }
        }}
        filterFn={(item: PackageItem, q: string) =>
          item.package_title.toLowerCase().includes(q)
        }
        insets={insets}
      />

      <PickerModal
        visible={showAgencyPicker}
        title="Select Goods Agency"
        data={agencies.filter((a) => Number(a.id) > 0)}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClose={() => setShowAgencyPicker(false)}
        renderItem={(item: GoodsAgencyItem) => ({
          title: item.agency_name,
          sub: item.city || "",
        })}
        onSelect={(item: GoodsAgencyItem) => { setSelectedAgency(item); setShowAgencyPicker(false); }}
        filterFn={(item: GoodsAgencyItem, q: string) =>
          item.agency_name.toLowerCase().includes(q)
        }
        insets={insets}
      />

      <PickerModal
        visible={showItemPicker}
        title="Add Item"
        data={items}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClose={() => setShowItemPicker(false)}
        renderItem={(item: BookItem) => {
          const price = selectedPackage ? parsePrice(item.allprices, selectedPackage.package_id) : 0;
          return {
            title: `${item.bookcode} - ${item.bookname}`,
            sub: price > 0 ? `Rs. ${price}` : "",
          };
        }}
        onSelect={(item: BookItem) => addItem(item)}
        filterFn={(item: BookItem, q: string) =>
          item.bookcode.toLowerCase().includes(q) ||
          item.bookname.toLowerCase().includes(q)
        }
        insets={insets}
        showCount
      />

      <PickerModal
        visible={showDeliveryStorePicker}
        title="Select Delivery Store"
        data={stores}
        searchText={searchText}
        onSearchChange={setSearchText}
        onClose={() => setShowDeliveryStorePicker(false)}
        renderItem={(item: StoreItem) => ({
          title: item.storename,
          sub: item.shortcode || "",
        })}
        onSelect={(item: StoreItem) => { setSelectedDeliveryStore(item); setShowDeliveryStorePicker(false); }}
        filterFn={(item: StoreItem, q: string) =>
          item.storename.toLowerCase().includes(q) ||
          (item.shortcode || "").toLowerCase().includes(q)
        }
        insets={insets}
      />
    </KeyboardAvoidingView>
  );
}

function PickerModal<T>({
  visible,
  title,
  data,
  searchText,
  onSearchChange,
  onClose,
  renderItem,
  onSelect,
  filterFn,
  insets,
  showCount,
}: {
  visible: boolean;
  title: string;
  data: T[];
  searchText: string;
  onSearchChange: (t: string) => void;
  onClose: () => void;
  renderItem: (item: T) => { title: string; sub: string };
  onSelect: (item: T) => void;
  filterFn: (item: T, query: string) => boolean;
  insets: { top: number; bottom: number };
  showCount?: boolean;
}) {
  const q = searchText.toLowerCase().trim();
  const filtered = q.length >= 2 ? data.filter((item) => filterFn(item, q)) : data.slice(0, 100);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet">
      <View style={[modalStyles.container, { paddingTop: Platform.OS === "web" ? 67 : insets.top + 10 }]}>
        <View style={modalStyles.header}>
          <Text style={modalStyles.title}>{title}</Text>
          {showCount && (
            <Text style={modalStyles.count}>{filtered.length} results</Text>
          )}
          <Pressable onPress={onClose} hitSlop={10}>
            <Feather name="x" size={22} color={GRAY_500} />
          </Pressable>
        </View>
        <View style={modalStyles.searchRow}>
          <Feather name="search" size={16} color={GRAY_400} />
          <TextInput
            style={modalStyles.searchInput}
            placeholder="Type to search..."
            value={searchText}
            onChangeText={onSearchChange}
            placeholderTextColor={GRAY_400}
            autoFocus
          />
          {!!searchText && (
            <Pressable onPress={() => onSearchChange("")} hitSlop={8}>
              <Feather name="x-circle" size={16} color={GRAY_400} />
            </Pressable>
          )}
        </View>
        <FlatList
          data={filtered}
          keyExtractor={(_, idx) => String(idx)}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 20 }}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={30}
          maxToRenderPerBatch={30}
          windowSize={5}
          renderItem={({ item }) => {
            const { title: t, sub } = renderItem(item);
            return (
              <Pressable style={modalStyles.item} onPress={() => onSelect(item)}>
                <Text style={modalStyles.itemTitle}>{t}</Text>
                {!!sub && <Text style={modalStyles.itemSub}>{sub}</Text>}
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View style={modalStyles.empty}>
              <Text style={modalStyles.emptyText}>
                {q.length < 2 ? "Type at least 2 characters to search" : "No results found"}
              </Text>
            </View>
          }
        />
      </View>
    </Modal>
  );
}

const modalStyles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: GRAY_200,
  },
  title: { fontSize: 17, fontWeight: "700" as const, color: GRAY_900, flex: 1 },
  count: { fontSize: 12, color: GRAY_500, marginRight: 12 },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    margin: 12,
    backgroundColor: GRAY_50,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: GRAY_200,
  },
  searchInput: { flex: 1, fontSize: 14, color: GRAY_900 },
  item: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: GRAY_100 },
  itemTitle: { fontSize: 14, fontWeight: "500" as const, color: GRAY_900 },
  itemSub: { fontSize: 12, color: GRAY_500, marginTop: 2 },
  empty: { paddingTop: 40, alignItems: "center" },
  emptyText: { fontSize: 13, color: GRAY_400 },
});

const styles = StyleSheet.create({
  scroll: { flex: 1, backgroundColor: "#F5F5F5" },
  loadingContainer: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F5F5F5", gap: 12 },
  loadingText: { fontSize: 14, color: GRAY_500 },

  visitRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  visitBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: TCL_GREEN,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
  },
  visitBtnText: { color: "#fff", fontSize: 14, fontWeight: "700" as const },
  visitIdBox: {
    flex: 1,
    backgroundColor: "#fff",
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderColor: GRAY_200,
  },
  visitIdText: { fontSize: 16, fontWeight: "700" as const, color: GRAY_900 },
  visitRouteText: { fontSize: 11, color: GRAY_500, marginTop: 2 },

  dateRow: { flexDirection: "row", gap: 8, marginBottom: 10 },
  dateBox: {
    flex: 1,
    backgroundColor: TCL_GREEN,
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  dateLabel: { color: "#fff", fontSize: 10, fontWeight: "600" as const, opacity: 0.8 },
  dateValue: { color: "#fff", fontSize: 13, fontWeight: "700" as const, marginTop: 2 },

  card: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: GRAY_200,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" as const, color: GRAY_900, marginBottom: 8 },

  fieldLabel: { fontSize: 12, fontWeight: "600" as const, color: GRAY_700, marginTop: 10, marginBottom: 6 },
  fieldLabelSmall: { fontSize: 11, fontWeight: "600" as const, color: GRAY_700, marginBottom: 4 },
  selector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1.5,
    borderColor: GRAY_200,
    borderRadius: 8,
    padding: 12,
    backgroundColor: GRAY_50,
  },
  selectorActive: { borderColor: TCL_GREEN, backgroundColor: TCL_GREEN_LIGHT },
  selectorValue: { fontSize: 13, fontWeight: "500" as const, color: GRAY_900 },
  selectorPlaceholder: { fontSize: 13, color: GRAY_400 },
  selectorSub: { fontSize: 11, color: GRAY_500, marginTop: 2 },

  remarksInput: {
    borderWidth: 1.5,
    borderColor: GRAY_200,
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: GRAY_900,
    backgroundColor: GRAY_50,
    minHeight: 40,
    textAlignVertical: "top",
  },

  addItemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  itemSearchBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: GRAY_200,
    borderRadius: 8,
    padding: 10,
    backgroundColor: GRAY_50,
  },
  itemSearchText: { fontSize: 13, color: GRAY_400 },
  qtyInput: {
    width: 55,
    borderWidth: 1.5,
    borderColor: GRAY_200,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    fontWeight: "700" as const,
    color: GRAY_900,
    textAlign: "center",
    backgroundColor: GRAY_50,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: TCL_GREEN,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addBtnText: { color: "#fff", fontSize: 13, fontWeight: "700" as const },

  specialRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 10,
  },
  smallInput: {
    borderWidth: 1,
    borderColor: GRAY_200,
    borderRadius: 6,
    padding: 8,
    fontSize: 12,
    color: GRAY_900,
    backgroundColor: GRAY_50,
  },

  itemsHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 },

  emptyItems: { alignItems: "center", paddingVertical: 20, gap: 8 },
  emptyText: { fontSize: 13, color: GRAY_400 },

  tableHeader: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: TCL_GREEN,
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginBottom: 4,
  },
  thText: { color: "#fff", fontSize: 9, fontWeight: "700" as const, textAlign: "center" },

  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: GRAY_100,
  },
  tableRowAlt: { backgroundColor: TCL_GREEN_LIGHT },

  itemCode: { fontSize: 11, fontWeight: "700" as const, color: TCL_GREEN_DARK },
  itemName: { fontSize: 9, color: GRAY_500, marginTop: 1 },
  priceCell: { width: 55, fontSize: 12, fontWeight: "500" as const, color: GRAY_900, textAlign: "center" },
  qtyCell: {
    width: 50,
    borderWidth: 1,
    borderColor: GRAY_200,
    borderRadius: 4,
    paddingHorizontal: 4,
    paddingVertical: 2,
    fontSize: 13,
    fontWeight: "700" as const,
    color: GRAY_900,
    textAlign: "center",
    backgroundColor: "#fff",
  },
  pctCell: {
    width: 40,
    borderWidth: 1,
    borderColor: GRAY_200,
    borderRadius: 4,
    paddingHorizontal: 3,
    paddingVertical: 2,
    fontSize: 12,
    color: GRAY_900,
    textAlign: "center",
    backgroundColor: "#fff",
  },
  totalCell: { width: 60, fontSize: 12, fontWeight: "600" as const, color: GRAY_900, textAlign: "center" },

  summaryCard: {
    backgroundColor: "#fff",
    borderRadius: 10,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: TCL_GREEN,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  summaryLabel: { fontSize: 13, color: GRAY_500 },
  summaryValue: { fontSize: 13, color: GRAY_900, fontWeight: "500" as const },
  grandTotalRow: { borderTopWidth: 1, borderTopColor: GRAY_200, paddingTop: 8, marginTop: 4, marginBottom: 0 },
  grandTotalLabel: { fontSize: 15, fontWeight: "700" as const, color: GRAY_900 },
  grandTotalValue: { fontSize: 16, fontWeight: "700" as const, color: TCL_GREEN },

  empIdRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: TCL_GREEN_LIGHT,
    borderRadius: 6,
  },
  empIdLabel: { fontSize: 12, color: GRAY_700, fontWeight: "600" as const },
  empIdValue: { fontSize: 14, fontWeight: "700" as const, color: TCL_GREEN_DARK },

  actionRow: { flexDirection: "row", gap: 10, marginTop: 4, marginBottom: 20 },
  resetBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    flex: 1,
    backgroundColor: "#fff",
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: TCL_GREEN,
  },
  resetText: { fontSize: 14, fontWeight: "700" as const, color: TCL_GREEN },
  submitBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    flex: 2,
    backgroundColor: TCL_GREEN,
    paddingVertical: 14,
    borderRadius: 10,
  },
  submitText: { color: "#fff", fontSize: 14, fontWeight: "700" as const },
});
