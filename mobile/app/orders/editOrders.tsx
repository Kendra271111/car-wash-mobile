import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  FlatList,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useCartStore } from "@/cart/cartStore";
import orderController from "@/controllers/orderController";
import serviceController from "@/controllers/serviceController";
import vehicleController from "@/controllers/vehicleController";
import customerController from "@/controllers/customerController";
import staffController from "@/controllers/staffController";

const { height } = Dimensions.get("window");

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Waiting" },
  { value: "PROCESSING", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

type Props = {
  visible: boolean;
  orderId: number | string | null;
  onClose: () => void;
  onSuccess?: () => void;
  canDelete?: boolean;
};

export default function EditOrderModal({
  visible,
  orderId,
  onClose,
  onSuccess,
  canDelete = false,
}: Props) {
  const [fetching, setFetching] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  const [form, setForm] = useState({
    vehicleId: "",
    customerId: "",
    staffId: "",
    status: "PENDING",
    note: "",
  });

  const [picker, setPicker] = useState<{
    type: "vehicle" | "customer" | "staff" | "service" | "status" | null;
    index?: number;
  }>({ type: null });

  const cartItems = useCartStore((s) => s.items);
  const setItems = useCartStore((s) => s.setItems);
  const addEmptyItem = useCartStore((s) => s.addEmptyItem);
  const selectService = useCartStore((s) => s.selectService);
  const updateQuantity = useCartStore((s) => s.updateQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const clearCart = useCartStore((s) => s.clearCart);
  const setServiceOptions = useCartStore((s) => s.setServiceOptions);
  const totalAmount = useCartStore((s) => s.totalAmount);
  const totalItems = useCartStore((s) => s.totalItems);
  const totalDuration = useCartStore((s) => s.totalDuration);

  useEffect(() => {
    if (!visible || !orderId) return;

    let cancelled = false;

    const load = async () => {
      setFetching(true);
      setError(null);
      setSuccess(false);

      try {
        const [vehicleData, customerData, staffData, serviceData, order] =
          await Promise.all([
            vehicleController.fetchVehicles(),
            customerController.fetchCustomers(),
            staffController.getStaff(),
            serviceController.fetchServices(),
            orderController.fetchOrderById(orderId),
          ]);

        if (cancelled) return;

        setVehicles(Array.isArray(vehicleData) ? vehicleData : []);
        setCustomers(Array.isArray(customerData) ? customerData : []);
        setStaffList(
          Array.isArray(staffData)
            ? staffData.filter((s: any) => s.isActive !== false)
            : []
        );
        setServices(Array.isArray(serviceData) ? serviceData : []);
        setServiceOptions(Array.isArray(serviceData) ? serviceData : []);

        setForm({
          vehicleId: String(order.vehicleId || ""),
          customerId: String(order.customerId || ""),
          staffId: order.staffId ? String(order.staffId) : "",
          status: order.status || "PENDING",
          note: order.note || "",
        });

        if (order.order_items?.length) {
          setItems(
            order.order_items.map((item: any) => ({
              serviceId: item.serviceId,
              service: item.service?.name || `Service #${item.serviceId}`,
              duration: Number(item.duration || 0),
              price: Number(item.price || 0),
              quantity: Number(item.qty || 1),
              subtotal: Number(item.subtotal || 0),
              empty: false,
            }))
          );
        } else {
          clearCart();
        }
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message ||
              err?.message ||
              "Failed to load order."
          );
        }
      } finally {
        if (!cancelled) setFetching(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [visible, orderId]);

  const updateField = (key: string, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleClose = () => {
    clearCart();
    onClose();
  };

  const handleSubmit = async () => {
    const validItems = cartItems.filter(
    (i): i is typeof i & { serviceId: number } =>
        !i.empty && typeof i.serviceId === "number"
    );  
    
    if (!form.vehicleId || !form.customerId) {
      setError("Please select vehicle and customer.");
      return;
    }
    if (validItems.length === 0) {
      setError("Please add at least one service.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await orderController.updateOrder(orderId, {
        vehicleId: Number(form.vehicleId),
        customerId: Number(form.customerId),
        staffId: form.staffId ? Number(form.staffId) : null,
        status: form.status as any,
        note: form.note,
        items: validItems.map((item) => ({
            serviceId: item.serviceId,
            duration: Number(item.duration),
            amount: item.subtotal,
            price: item.price,
            qty: item.quantity,
            subtotal: item.subtotal,
        })),
    });

      setSuccess(true);
      setTimeout(() => {
        clearCart();
        onSuccess?.();
        onClose();
      }, 1000);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update order."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    Alert.alert("Delete Order", "Delete this order permanently?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setLoading(true);
          try {
            await orderController.deleteOrder(orderId);
            clearCart();
            onSuccess?.();
            onClose();
          } catch (err: any) {
            setError(
              err?.response?.data?.message ||
                err?.message ||
                "Failed to delete order."
            );
            setLoading(false);
          }
        },
      },
    ]);
  };

  const getLabel = (type: string, id: string) => {
    if (!id) return null;
    if (type === "vehicle") {
      const v = vehicles.find((x) => String(x.id) === id);
      return v ? `${v.name} - ${v.plateNumber}` : id;
    }
    if (type === "customer") {
      const c = customers.find((x) => String(x.id) === id);
      return c?.name || id;
    }
    if (type === "staff") {
      const s = staffList.find((x) => String(x.id) === id);
      return s?.name || id;
    }
    if (type === "status") {
      return STATUS_OPTIONS.find((s) => s.value === id)?.label || id;
    }
    return id;
  };

  const pickerData =
    picker.type === "status"
      ? STATUS_OPTIONS
      : picker.type === "vehicle"
        ? vehicles
        : picker.type === "customer"
          ? customers
          : picker.type === "staff"
            ? staffList
            : services;

  return (
    <>
      <Modal visible={visible} transparent animationType="fade" onRequestClose={handleClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1"
        >
          <View className="flex-1 items-center justify-center">
            <BlurView intensity={40} tint="dark" className="absolute inset-0" />
            <Pressable className="absolute inset-0 bg-black/40" onPress={handleClose} />

            <View
              className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
              style={{ maxHeight: height * 0.9 }}
            >
              <View className="flex-row items-center justify-between border-b border-slate-800 px-4 py-3">
                <View>
                  <Text className="text-lg font-bold text-white">Edit Order</Text>
                  <Text className="text-xs text-slate-400">Order #{orderId}</Text>
                </View>
                <Pressable onPress={handleClose} className="p-1">
                  <MaterialIcons name="close" size={24} color="#94a3b8" />
                </Pressable>
              </View>

              {fetching ? (
                <View className="items-center py-16">
                  <ActivityIndicator size="large" color="#14b8a6" />
                </View>
              ) : (
                <ScrollView
                  contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                >
                  {success && (
                    <Banner type="success" text="Order updated successfully!" />
                  )}
                  {error && <Banner type="error" text={error} />}

                  <Text className="mb-3 text-base font-semibold text-white">
                    Order Details
                  </Text>

                  <SelectRow
                    label="Vehicle"
                    value={getLabel("vehicle", form.vehicleId)}
                    placeholder="Select vehicle"
                    onPress={() => setPicker({ type: "vehicle" })}
                  />
                  <SelectRow
                    label="Customer"
                    value={getLabel("customer", form.customerId)}
                    placeholder="Select customer"
                    onPress={() => setPicker({ type: "customer" })}
                  />
                  <SelectRow
                    label="Staff"
                    value={getLabel("staff", form.staffId)}
                    placeholder="Select staff"
                    onPress={() => setPicker({ type: "staff" })}
                  />
                  <SelectRow
                    label="Status"
                    value={getLabel("status", form.status)}
                    placeholder="Select status"
                    onPress={() => setPicker({ type: "status" })}
                  />

                  <View className="mb-2 mt-2 flex-row items-center justify-between">
                    <Text className="text-base font-semibold text-white">
                      Services
                    </Text>
                    <Pressable
                      onPress={addEmptyItem}
                      className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-3 py-2"
                    >
                      <MaterialIcons name="add" size={18} color="#fff" />
                      <Text className="text-sm font-semibold text-white">Add</Text>
                    </Pressable>
                  </View>

                  {cartItems.length === 0 ? (
                    <Text className="mb-4 py-4 text-center text-sm text-slate-500">
                      No services yet. Tap Add to include one.
                    </Text>
                  ) : (
                    <View className="mb-4" style={{ gap: 10 }}>
                      {cartItems.map((item, index) => (
                        <View
                          key={index}
                          className="rounded-xl border border-slate-800 bg-slate-950 p-3"
                        >
                          {item.empty ? (
                            <Pressable
                              onPress={() =>
                                setPicker({ type: "service", index })
                              }
                              className="flex-row items-center justify-between rounded-lg border border-slate-700 px-3 py-2.5"
                            >
                              <Text className="text-slate-500">
                                Select a service...
                              </Text>
                              <MaterialIcons
                                name="keyboard-arrow-down"
                                size={20}
                                color="#64748b"
                              />
                            </Pressable>
                          ) : (
                            <>
                              <View className="mb-2 flex-row items-center justify-between">
                                <Text className="flex-1 font-medium text-white">
                                  {item.service}
                                </Text>
                                <Pressable onPress={() => removeItem(index)}>
                                  <MaterialIcons
                                    name="delete"
                                    size={20}
                                    color="#f87171"
                                  />
                                </Pressable>
                              </View>

                              <View className="mb-2 flex-row justify-between">
                                <Text className="text-sm text-slate-400">
                                  {item.duration} min · ${item.price.toFixed(2)}
                                </Text>
                                <Text className="text-sm font-semibold text-white">
                                  ${item.subtotal.toFixed(2)}
                                </Text>
                              </View>

                              <View className="flex-row items-center gap-3">
                                <Pressable
                                  onPress={() =>
                                    updateQuantity(index, item.quantity - 1)
                                  }
                                  className="h-8 w-8 items-center justify-center rounded-lg bg-slate-800"
                                >
                                  <MaterialIcons
                                    name="remove"
                                    size={18}
                                    color="#fff"
                                  />
                                </Pressable>
                                <Text className="w-8 text-center text-white">
                                  {item.quantity}
                                </Text>
                                <Pressable
                                  onPress={() =>
                                    updateQuantity(index, item.quantity + 1)
                                  }
                                  className="h-8 w-8 items-center justify-center rounded-lg bg-slate-800"
                                >
                                  <MaterialIcons
                                    name="add"
                                    size={18}
                                    color="#fff"
                                  />
                                </Pressable>
                              </View>
                            </>
                          )}
                        </View>
                      ))}
                    </View>
                  )}

                  <Text className="mb-1.5 text-sm text-slate-400">
                    Notes (optional)
                  </Text>
                  <TextInput
                    className="mb-4 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                    placeholder="Add any notes..."
                    placeholderTextColor="#64748b"
                    value={form.note}
                    onChangeText={(v) => updateField("note", v)}
                  />

                  <View className="mb-5 flex-row justify-between border-t border-slate-800 pt-4">
                    <Stat label="Items" value={String(totalItems())} />
                    <Stat label="Duration" value={`${totalDuration()} min`} />
                    <Stat
                      label="Total"
                      value={`$${totalAmount().toFixed(2)}`}
                      highlight
                    />
                  </View>

                  <Pressable
                    onPress={handleSubmit}
                    disabled={loading || success}
                    className={`mb-2 items-center rounded-xl py-3.5 ${
                      loading || success ? "bg-indigo-500/50" : "bg-indigo-500"
                    }`}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="font-semibold text-white">
                        Update Order
                      </Text>
                    )}
                  </Pressable>

                  {canDelete && (
                    <Pressable
                      onPress={handleDelete}
                      disabled={loading}
                      className="mb-2 items-center rounded-xl border border-red-500/40 bg-red-500/10 py-3"
                    >
                      <Text className="font-semibold text-red-400">
                        Delete Order
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={handleClose}
                    className="items-center rounded-xl border border-slate-700 py-3"
                  >
                    <Text className="font-medium text-slate-300">Cancel</Text>
                  </Pressable>
                </ScrollView>
              )}
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={picker.type !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker({ type: null })}
      >
        <Pressable
          className="flex-1 justify-end bg-black/60"
          onPress={() => setPicker({ type: null })}
        >
          <View className="max-h-[70%] rounded-t-3xl bg-slate-900 pb-8">
            <View className="items-center py-3">
              <View className="h-1 w-10 rounded-full bg-slate-700" />
            </View>
            <Text className="mb-3 px-5 text-lg font-semibold text-white">
              Select{" "}
              {picker.type === "vehicle"
                ? "Vehicle"
                : picker.type === "customer"
                  ? "Customer"
                  : picker.type === "staff"
                    ? "Staff"
                    : picker.type === "status"
                      ? "Status"
                      : "Service"}
            </Text>

            <FlatList
              data={pickerData}
              keyExtractor={(item) => String(item.id ?? item.value)}
              renderItem={({ item }) => {
                const label =
                  picker.type === "status"
                    ? item.label
                    : picker.type === "vehicle"
                      ? `${item.name} - ${item.plateNumber}`
                      : picker.type === "service"
                        ? `${item.name} ($${Number(item.price || 0).toFixed(2)})`
                        : item.name;

                return (
                  <Pressable
                    onPress={() => {
                      if (picker.type === "service" && picker.index !== undefined) {
                        selectService(picker.index, item);
                      } else if (picker.type === "status") {
                        updateField("status", item.value);
                      } else if (picker.type) {
                        updateField(`${picker.type}Id`, String(item.id));
                      }
                      setPicker({ type: null });
                    }}
                    className="border-b border-slate-800 px-5 py-4"
                  >
                    <Text className="text-base text-white">{label}</Text>
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <Text className="py-8 text-center text-slate-500">
                  No options available
                </Text>
              }
            />
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

function SelectRow({
  label,
  value,
  placeholder,
  onPress,
}: {
  label: string;
  value: string | null;
  placeholder: string;
  onPress: () => void;
}) {
  return (
    <View className="mb-3">
      <Text className="mb-1.5 text-sm text-slate-400">{label}</Text>
      <Pressable
        onPress={onPress}
        className="flex-row items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"
      >
        <Text className={value ? "text-white" : "text-slate-500"}>
          {value || placeholder}
        </Text>
        <MaterialIcons name="keyboard-arrow-down" size={22} color="#64748b" />
      </Pressable>
    </View>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View className="items-center">
      <Text className="text-xs text-slate-500">{label}</Text>
      <Text
        className={`text-lg font-bold ${
          highlight ? "text-teal-400" : "text-white"
        }`}
      >
        {value}
      </Text>
    </View>
  );
}

function Banner({ type, text }: { type: "success" | "error"; text: string }) {
  const isSuccess = type === "success";
  return (
    <View
      className={`mb-4 flex-row items-center gap-2 rounded-xl p-3 ${
        isSuccess ? "bg-emerald-500/20" : "bg-red-500/20"
      }`}
    >
      <MaterialIcons
        name={isSuccess ? "check-circle" : "error-outline"}
        size={20}
        color={isSuccess ? "#34d399" : "#f87171"}
      />
      <Text
        className={`flex-1 text-sm ${
          isSuccess ? "text-emerald-300" : "text-red-300"
        }`}
      >
        {text}
      </Text>
    </View>
  );
}