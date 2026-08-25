import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import vehicleController from "@/controllers/vehicleController";
import CreateVehicleModal from "../vehicles/createVehicle";

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);

  const loadVehicles = useCallback(async () => {
    try {
      setError(null);
      const data = await vehicleController.fetchVehicles(search);
      setVehicles(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load vehicles."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    setLoading(true);
    loadVehicles();
  }, [loadVehicles]);

  const onRefresh = () => {
    setRefreshing(true);
    loadVehicles();
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return vehicles;
    const q = search.toLowerCase();
    return vehicles.filter(
      (v) =>
        (v.name || "").toLowerCase().includes(q) ||
        (v.plateNumber || "").toLowerCase().includes(q) ||
        (v.brand || "").toLowerCase().includes(q) ||
        (v.model || "").toLowerCase().includes(q)
    );
  }, [vehicles, search]);

  return (
    <>
      <ScrollView
        className="flex-1 bg-slate-950"
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#14b8a6"
          />
        }
      >
        <View className="mb-5 flex-row items-center justify-between">
          <Text className="text-2xl font-bold text-white">Vehicles</Text>
          <Pressable
            onPress={() => setShowCreate(true)}
            className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-4 py-2.5"
          >
            <MaterialIcons name="add" size={20} color="#fff" />
            <Text className="font-semibold text-white">Add Vehicle</Text>
          </Pressable>
        </View>

        <View className="mb-5 flex-row items-center rounded-xl border border-slate-800 bg-slate-900 px-3">
          <MaterialIcons name="search" size={22} color="#94a3b8" />
          <TextInput
            className="flex-1 px-3 py-3 text-white"
            placeholder="Search vehicles..."
            placeholderTextColor="#64748b"
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <Pressable onPress={() => setSearch("")}>
              <MaterialIcons name="close" size={20} color="#94a3b8" />
            </Pressable>
          )}
        </View>

        {error && (
          <View className="mb-4 flex-row items-center gap-3 rounded-xl bg-red-500/20 p-4">
            <MaterialIcons name="error-outline" size={22} color="#f87171" />
            <Text className="flex-1 text-sm text-red-300">{error}</Text>
            <Pressable onPress={loadVehicles}>
              <Text className="font-semibold text-red-400">Retry</Text>
            </Pressable>
          </View>
        )}

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color="#14b8a6" />
            <Text className="mt-3 text-sm text-slate-500">
              Loading vehicles...
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="items-center py-16">
            <MaterialIcons name="directions-car" size={56} color="#475569" />
            <Text className="mt-3 text-slate-500">No vehicles found.</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((vehicle) => (
              <View
                key={vehicle.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="font-mono text-sm text-slate-400">
                    #{vehicle.id}
                  </Text>
                  <View className="rounded-full bg-slate-800 px-3 py-1">
                    <Text className="text-xs font-medium text-slate-300">
                      {vehicle.plateNumber || "No plate"}
                    </Text>
                  </View>
                </View>

                <Text className="mb-1 text-base font-semibold text-white">
                  {vehicle.brand} {vehicle.model}
                </Text>

                {!!vehicle.name && (
                  <Text className="text-sm text-slate-400">{vehicle.name}</Text>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <CreateVehicleModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onSuccess={loadVehicles}
      />
    </>
  );
}