import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useRouter } from "expo-router";
import customerController from "@/controllers/customerController";
import vehicleController from "@/controllers/vehicleController";

const { height } = Dimensions.get("window");

type Props = {
  visible: boolean;
  customerId: number | string | null;
  onClose: () => void;
};

export default function ViewCustomerModal({
  visible,
  customerId,
  onClose,
}: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [vehicles, setVehicles] = useState<any[]>([]);

  useEffect(() => {
  if (!visible || !customerId) return;

  let cancelled = false;

    const load = async () => {
        setLoading(true);
        setError(null);
        setCustomer(null);
        setVehicles([]);

        try {
        const customerData = await customerController.fetchCustomerById(customerId);

        // Prefer vehicles embedded on the customer
        let list: any[] = Array.isArray(customerData?.vehicles)
            ? customerData.vehicles
            : [];

        // Or fetch by customer, then filter client-side as a safety net
        if (list.length === 0) {
            const vehicleData = await vehicleController.fetchVehiclesByCustomer(
            customerId
            );
            list = Array.isArray(vehicleData) ? vehicleData : [];
        }

        const filtered = list.filter(
            (v) =>
            String(v.customerId) === String(customerId) ||
            String(v.customer?.id) === String(customerId)
        );

        // If API items have no customerId field, keep list as-is from by-customer endpoint
        const finalList = list.some((v) => v.customerId != null || v.customer?.id != null)
            ? filtered
            : list;

        if (!cancelled) {
            setCustomer(customerData);
            setVehicles(finalList);
        }
        } catch (err: any) {
        if (!cancelled) {
            setError(
            err?.response?.data?.message ||
                err?.message ||
                "Failed to load customer."
            );
        }
        } finally {
        if (!cancelled) setLoading(false);
        }
    };

    load();
    return () => {
        cancelled = true;
    };
    }, [visible, customerId]);

  const handleEdit = () => {
    if (!customerId) return;
    onClose();
    router.push({
        pathname: "/customers/[id]/editCustomers",
        params: { id: String(customerId) },
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center px-4">
        <BlurView intensity={40} tint="dark" className="absolute inset-0" />
        <Pressable className="absolute inset-0 bg-black/40" onPress={onClose} />

        <View
          className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
          style={{ maxHeight: height * 0.85 }}
        >
          <View className="flex-row items-center justify-between border-b border-slate-800 px-4 py-3">
            <View className="flex-1 pr-3">
              <Text className="text-lg font-bold text-white">
                Customer #{customerId}
              </Text>
              <Text className="text-xs text-slate-400">
                {customer?.name || "Loading..."}
              </Text>
            </View>
            <Pressable onPress={onClose} className="p-1">
              <MaterialIcons name="close" size={22} color="#94a3b8" />
            </Pressable>
          </View>

          {loading ? (
            <View className="items-center py-14">
              <ActivityIndicator size="large" color="#14b8a6" />
            </View>
          ) : error || !customer ? (
            <View className="items-center px-6 py-12">
              <MaterialIcons name="error-outline" size={36} color="#f87171" />
              <Text className="mt-3 text-center text-red-300">
                {error || "Customer not found."}
              </Text>
              <Pressable
                onPress={onClose}
                className="mt-4 rounded-xl bg-slate-800 px-5 py-2.5"
              >
                <Text className="text-white">Close</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: 20 }}
              showsVerticalScrollIndicator={false}
            >
              <View className="mb-3 rounded-xl border border-slate-800 bg-slate-950 p-3">
                <Text className="mb-3 text-sm font-semibold text-white">
                  Details
                </Text>

                <Row label="Name" value={customer.name || "-"} />
                <Row label="Email" value={customer.email || "-"} />
                <Row label="Phone" value={String(customer.phone || "-")} last />
              </View>

              <View className="mb-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
                <Text className="mb-3 text-sm font-semibold text-white">
                    Vehicles ({vehicles.length})
                </Text>

                {vehicles.length === 0 ? (
                    <Text className="py-2 text-sm text-slate-500">None</Text>
                ) : (
                    vehicles.map((v, index) => (
                    <View
                        key={v.id}
                        className={`py-2 ${
                        index !== vehicles.length - 1 ? "border-b border-slate-800" : ""
                        }`}
                    >
                        <Text className="text-sm font-medium text-white">
                        {v.brand} {v.model}
                        </Text>
                        <Text className="text-xs text-slate-400">
                        {v.name ? `${v.name} · ` : ""}
                        {v.plateNumber || "No plate"}
                        </Text>
                    </View>
                    ))
                )}
                </View>

              <View className="flex-row gap-3">
                <Pressable
                  onPress={onClose}
                  className="flex-1 items-center rounded-xl border border-slate-700 py-3.5"
                >
                  <Text className="font-semibold text-slate-300">Cancel</Text>
                </Pressable>

                <Pressable
                  onPress={handleEdit}
                  className="flex-1 items-center rounded-xl bg-indigo-500 py-3.5"
                >
                  <Text className="font-semibold text-white">Edit Customer</Text>
                </Pressable>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}

function Row({
  label,
  value,
  last,
}: {
  label: string;
  value: string;
  last?: boolean;
}) {
  return (
    <View
      className={`flex-row items-start justify-between py-2 ${
        last ? "" : "border-b border-slate-800"
      }`}
    >
      <Text className="w-20 text-xs text-slate-500">{label}</Text>
      <Text className="flex-1 text-right text-sm text-white">{value}</Text>
    </View>
  );
}