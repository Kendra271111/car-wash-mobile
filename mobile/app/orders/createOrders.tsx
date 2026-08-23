import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  Modal,
  FlatList,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import customerController from "@/controllers/customerController";
import vehicleController from "@/controllers/vehicleController";
import staffController from "@/controllers/staffController";
import serviceController from "@/controllers/serviceController";

type Service = {
  id: number;
  name: string;
  duration: number;
  price: number;
};

type CartItem = {
  id: string;
  serviceId?: number;
  service?: string;
  duration: number;
  price: number;
  quantity: number;
  subtotal: number;
  empty?: boolean;
};

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Waiting" },
  { value: "PROCESSING", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

export default function CreateOrder() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [options, setOptions] = useState({
    services: [] as Service[],
    vehicles: [] as any[],
    customers: [] as any[],
    staff: [] as any[],
  });

  const [form, setForm] = useState({
    vehicleId: "",
    customerId: "",
    staffId: "",
    status: "PENDING",
    note: "",
  });

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [picker, setPicker] = useState<{
    visible: boolean;
    type: "vehicle" | "customer" | "staff" | "service" | "status" | null;
    index?: number;
  }>({ visible: false, type: null });

  useEffect(() => {
    const load = async () => {
      try {
       const [vehicles, customers, staff, services] = await Promise.all([
        vehicleController.fetchVehicles(),
        customerController.fetchCustomers(),
        staffController.getStaff(),
        serviceController.fetchServices(),
      ]);

      setOptions({
        services,
        vehicles,
        customers,
        staff: staff.filter((s: any) => s.isActive !== false),
      });
      } catch (e) {
        console.error(e);
      } finally {
        setInitialLoading(false);
      }
    };
    load();
  }, []);

  const updateField = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const addService = () => {
    setCartItems((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        duration: 0,
        price: 0,
        quantity: 1,
        subtotal: 0,
        empty: true,
      },
    ]);
  };

  const selectService = (index: number, service: Service) => {
    setCartItems((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        serviceId: service.id,
        service: service.name,
        duration: service.duration,
        price: service.price,
        quantity: 1,
        subtotal: service.price,
        empty: false,
      };
      return next;
    });
  };

  const updateQuantity = (index: number, qty: number) => {
    if (qty < 1) return;
    setCartItems((prev) => {
      const next = [...prev];
      const item = next[index];
      next[index] = {
        ...item,
        quantity: qty,
        subtotal: item.price * qty,
      };
      return next;
    });
  };

  const removeItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  const totals = useMemo(() => {
    const valid = cartItems.filter((i) => !i.empty && i.serviceId);
    return {
      items: valid.reduce((s, i) => s + i.quantity, 0),
      duration: valid.reduce((s, i) => s + i.duration * i.quantity, 0),
      amount: valid.reduce((s, i) => s + i.subtotal, 0),
    };
  }, [cartItems]);

  const handleSubmit = async () => {
    setError(null);
    const validItems = cartItems.filter((i) => !i.empty && i.serviceId);

    if (validItems.length === 0) {
      setError("Please add at least one service.");
      return;
    }
    if (!form.vehicleId || !form.customerId || !form.staffId) {
      setError("Please fill Vehicle, Customer and Staff.");
      return;
    }

    setLoading(true);
    try {
      // await orderController.createOrder({ ... })
      setSuccess(true);
      setTimeout(() => {
        router.back();
      }, 1200);
    } catch (err: any) {
      setError(err?.message || "Failed to create order.");
    } finally {
      setLoading(false);
    }
  };

  const openPicker = (
    type: "vehicle" | "customer" | "staff" | "service" | "status",
    index?: number
  ) => {
    setPicker({ visible: true, type, index });
  };

  const getSelectedLabel = (type: string, id: string) => {
    if (!id) return null;
    if (type === "vehicle") {
      const v = options.vehicles.find((x) => String(x.id) === id);
      return v ? `${v.name} - ${v.plateNumber}` : id;
    }
    if (type === "customer") {
      const c = options.customers.find((x) => String(x.id) === id);
      return c ? c.name : id;
    }
    if (type === "staff") {
      const s = options.staff.find((x) => String(x.id) === id);
      return s ? s.name : id;
    }
    if (type === "status") {
      return STATUS_OPTIONS.find((s) => s.value === id)?.label || id;
    }
    return id;
  };

  if (initialLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#14b8a6" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-950">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-5 flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-white">Create Order</Text>
            <Text className="mt-1 text-sm text-slate-400">
              Create a new order for the car wash service.
            </Text>
          </View>
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-1"
          >
            <MaterialIcons name="arrow-back" size={18} color="#94a3b8" />
            <Text className="text-sm text-slate-400">Back</Text>
          </Pressable>
        </View>

        {success && (
          <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-emerald-500/20 p-4">
            <MaterialIcons name="check-circle" size={22} color="#34d399" />
            <Text className="text-emerald-300">Order created successfully!</Text>
          </View>
        )}

        {error && (
          <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-red-500/20 p-4">
            <MaterialIcons name="error-outline" size={22} color="#f87171" />
            <Text className="flex-1 text-red-300">{error}</Text>
          </View>
        )}

        <View className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <Text className="mb-4 text-lg font-semibold text-white">
            Order Details
          </Text>

          <Text className="mb-1.5 text-sm text-slate-400">Vehicle</Text>
          <Pressable
            onPress={() => openPicker("vehicle")}
            className="mb-4 flex-row items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"
          >
            <Text
              className={
                form.vehicleId ? "text-white" : "text-slate-500"
              }
            >
              {getSelectedLabel("vehicle", form.vehicleId) || "Select vehicle"}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color="#64748b" />
          </Pressable>

          <Text className="mb-1.5 text-sm text-slate-400">Customer</Text>
          <Pressable
            onPress={() => openPicker("customer")}
            className="mb-4 flex-row items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"
          >
            <Text
              className={
                form.customerId ? "text-white" : "text-slate-500"
              }
            >
              {getSelectedLabel("customer", form.customerId) ||
                "Select customer"}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color="#64748b" />
          </Pressable>

          <Text className="mb-1.5 text-sm text-slate-400">Staff</Text>
          <Pressable
            onPress={() => openPicker("staff")}
            className="mb-4 flex-row items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"
          >
            <Text
              className={form.staffId ? "text-white" : "text-slate-500"}
            >
              {getSelectedLabel("staff", form.staffId) || "Select staff"}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color="#64748b" />
          </Pressable>

          <Text className="mb-1.5 text-sm text-slate-400">Status</Text>
          <Pressable
            onPress={() => openPicker("status")}
            className="flex-row items-center justify-between rounded-xl border border-slate-700 bg-slate-950 px-4 py-3"
          >
            <Text className="text-white">
              {getSelectedLabel("status", form.status)}
            </Text>
            <MaterialIcons name="keyboard-arrow-down" size={22} color="#64748b" />
          </Pressable>
        </View>

        <View className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-white">Services</Text>
            <Pressable
              onPress={addService}
              className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-3 py-2"
            >
              <MaterialIcons name="add" size={18} color="#fff" />
              <Text className="text-sm font-semibold text-white">Add</Text>
            </Pressable>
          </View>

          {cartItems.length === 0 ? (
            <Text className="py-6 text-center text-sm text-slate-500">
              No services added yet. Tap `Add to add a service.
            </Text>
          ) : (
            <View style={{ gap: 12 }}>
              {cartItems.map((item, index) => (
                <View
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-slate-950 p-3"
                >
                  {item.empty ? (
                    <Pressable
                      onPress={() => openPicker("service", index)}
                      className="flex-row items-center justify-between rounded-lg border border-slate-700 px-3 py-2.5"
                    >
                      <Text className="text-slate-500">Select a service...</Text>
                      <MaterialIcons
                        name="keyboard-arrow-down"
                        size={20}
                        color="#64748b"
                      />
                    </Pressable>
                  ) : (
                    <>
                      <View className="mb-2 flex-row items-center justify-between">
                        <Text className="flex-1 text-base font-medium text-white">
                          {item.service}
                        </Text>
                        <Pressable onPress={() => removeItem(index)}>
                          <MaterialIcons name="delete" size={20} color="#f87171" />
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
                          onPress={() => updateQuantity(index, item.quantity - 1)}
                          className="h-8 w-8 items-center justify-center rounded-lg bg-slate-800"
                        >
                          <MaterialIcons name="remove" size={18} color="#fff" />
                        </Pressable>
                        <Text className="w-8 text-center text-white">
                          {item.quantity}
                        </Text>
                        <Pressable
                          onPress={() => updateQuantity(index, item.quantity + 1)}
                          className="h-8 w-8 items-center justify-center rounded-lg bg-slate-800"
                        >
                          <MaterialIcons name="add" size={18} color="#fff" />
                        </Pressable>
                      </View>
                    </>
                  )}
                </View>
              ))}
            </View>
          )}

          <Text className="mb-1.5 mt-5 text-sm text-slate-400">
            Notes (optional)
          </Text>
          <TextInput
            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
            placeholder="Add any notes for this order..."
            placeholderTextColor="#64748b"
            value={form.note}
            onChangeText={(v) => updateField("note", v)}
            multiline
          />

          <View className="mt-5 flex-row justify-between border-t border-slate-800 pt-4">
            <View className="items-center">
              <Text className="text-xs text-slate-500">Items</Text>
              <Text className="text-lg font-bold text-white">{totals.items}</Text>
            </View>
            <View className="items-center">
              <Text className="text-xs text-slate-500">Duration</Text>
              <Text className="text-lg font-bold text-white">
                {totals.duration} min
              </Text>
            </View>
            <View className="items-center">
              <Text className="text-xs text-slate-500">Total</Text>
              <Text className="text-lg font-bold text-teal-400">
                ${totals.amount.toFixed(2)}
              </Text>
            </View>
          </View>
        </View>

        <View className="flex-row gap-3">
          <Pressable
            onPress={() => router.back()}
            className="flex-1 items-center rounded-xl border border-slate-700 py-3.5"
          >
            <Text className="font-semibold text-slate-300">Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSubmit}
            disabled={loading}
            className={`flex-1 items-center rounded-xl py-3.5 ${
              loading ? "bg-indigo-500/50" : "bg-indigo-500"
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-white">Create Order</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      <Modal
        visible={picker.visible}
        transparent
        animationType="slide"
        onRequestClose={() => setPicker({ visible: false, type: null })}
      >
        <Pressable
          className="flex-1 justify-end bg-black/60"
          onPress={() => setPicker({ visible: false, type: null })}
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
              data={
                picker.type === "status"
                  ? STATUS_OPTIONS
                  : picker.type === "vehicle"
                    ? options.vehicles
                    : picker.type === "customer"
                      ? options.customers
                      : picker.type === "staff"
                        ? options.staff
                        : options.services
              }
              keyExtractor={(item) => String(item.id || item.value)}
              renderItem={({ item }) => {
                const label =
                  picker.type === "status"
                    ? item.label
                    : picker.type === "vehicle"
                      ? `${item.name} - ${item.plateNumber}`
                      : picker.type === "service"
                        ? `${item.name} ($${item.price})`
                        : item.name;

                return (
                  <Pressable
                    onPress={() => {
                      if (picker.type === "service" && picker.index !== undefined) {
                        selectService(picker.index, item);
                      } else if (picker.type === "status") {
                        updateField("status", item.value);
                      } else if (picker.type) {
                        updateField(
                          `${picker.type}Id`,
                          String(item.id)
                        );
                      }
                      setPicker({ visible: false, type: null });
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
    </View>
  );
}