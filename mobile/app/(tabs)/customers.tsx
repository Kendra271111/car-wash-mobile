import React, { useCallback, useEffect, useMemo, useState } from "react";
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
import customerController from "@/controllers/customerController";
import { useRouter } from "expo-router";
import ViewCustomerModal from "../customers/viewCustomers";

type Customer = {
  id: number;
  name?: string;
  email?: string;
  phone?: string;
  vehicles?: {
    id: number;
    name?: string;
    plateNumber?: string;
    brand?: string;
    model?: string;
  }[];
};

export default function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [viewCustomerId, setViewCustomerId] = useState<number | null>(null);
  
  const router = useRouter();

  const loadCustomers = useCallback(async () => {
    try {
      setError(null);
      const data = await customerController.fetchCustomers(search);
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load customers."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    setLoading(true);
    loadCustomers();
  }, [loadCustomers]);

  const onRefresh = () => {
    setRefreshing(true);
    loadCustomers();
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return customers;
    const q = search.toLowerCase();
    return customers.filter(
      (c) =>
        (c.name || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q) ||
        (c.phone || "").toLowerCase().includes(q)
    );
  }, [customers, search]);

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
          <Text className="text-2xl font-bold text-white">Customers</Text>
          <Pressable
            onPress={() => router.push("/customers/createCustomers")}
            className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-4 py-2.5"
          >
            <MaterialIcons name="add" size={20} color="#fff" />
            <Text className="font-semibold text-white">Add Customer</Text>
          </Pressable>
        </View>

        <View className="mb-5 flex-row items-center rounded-xl border border-slate-800 bg-slate-900 px-3">
          <MaterialIcons name="search" size={22} color="#94a3b8" />
          <TextInput
            className="flex-1 px-3 py-3 text-white"
            placeholder="Search customers..."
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
            <Pressable onPress={loadCustomers}>
              <Text className="font-semibold text-red-400">Retry</Text>
            </Pressable>
          </View>
        )}

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color="#14b8a6" />
            <Text className="mt-3 text-sm text-slate-500">
              Loading customers...
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="items-center py-16">
            <MaterialIcons name="people" size={56} color="#475569" />
            <Text className="mt-3 text-slate-500">No customers found.</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((customer) => (
              <View
                key={customer.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              >
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="font-mono text-sm text-slate-400">#{customer.id}</Text>

                  <View className="flex-row items-center gap-2">
                    {!!customer.phone && (
                      <View className="rounded-full bg-slate-800 px-3 py-1">
                        <Text className="text-xs font-medium text-slate-300">
                          {String(customer.phone)}
                        </Text>
                      </View>
                    )}

                    <Pressable
                      onPress={() => setViewCustomerId(customer.id)}
                      className="h-9 w-9 items-center justify-center rounded-full bg-slate-800"
                      hitSlop={8}
                    >
                      <MaterialIcons name="visibility" size={18} color="#94a3b8" />
                    </Pressable>
                  </View>
                </View>

                <Text className="mb-1 text-base font-semibold text-white">
                  {customer.name || "Unnamed"}
                </Text>

                {!!customer.email && (
                  <Text className="text-sm text-slate-400">{customer.email}</Text>
                )}

                {!!customer.vehicles?.length && (
                  <View className="mt-3 border-t border-slate-800 pt-3">
                    <Text className="mb-1 text-xs font-semibold uppercase text-slate-500">
                      Vehicles ({customer.vehicles.length})
                    </Text>
                    {customer.vehicles.map((v) => (
                      <Text key={v.id} className="text-sm text-slate-300">
                        {v.brand} {v.model}
                        {v.plateNumber ? ` · ${v.plateNumber}` : ""}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>
      <ViewCustomerModal
        visible={viewCustomerId !== null}
        customerId={viewCustomerId}
        onClose={() => setViewCustomerId(null)}
      />

    </>
  );
}