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
import orderController from "@/controllers/orderController";
import ViewOrderModal from "../orders/viewOrders";

const formatDate = (dateString?: string) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function History() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [viewOrderId, setViewOrderId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await orderController.fetchOrders(search, {
        startDate,
        endDate,
      });
      const list = Array.isArray(data) ? data : [];
      setOrders(list);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to load history."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search, startDate, endDate]);

  useEffect(() => {
    setLoading(true);
    loadOrders();
  }, [loadOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const completedOrders = useMemo(() => {
    return orders.filter((o) => {
      const isCompleted = (o.status || "PENDING") === "COMPLETED";
      const isPaid = o.payements?.some((p: any) => p.status === "PAID");
      if (!isCompleted || !isPaid) return false;

      if (startDate && o.createdAt) {
        const orderDate = new Date(o.createdAt).toISOString().split("T")[0];
        if (orderDate < startDate) return false;
      }
      if (endDate && o.createdAt) {
        const orderDate = new Date(o.createdAt).toISOString().split("T")[0];
        if (orderDate > endDate) return false;
      }
      return true;
    });
  }, [orders, startDate, endDate]);

  const filtered = useMemo(() => {
    let result = completedOrders;

    if (filter !== "all") {
      result = result.filter((o) => (o.status || "PENDING") === filter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (o) =>
          String(o.id).includes(q) ||
          (o.customer?.name || "").toLowerCase().includes(q) ||
          (o.vehicle?.brand || "").toLowerCase().includes(q) ||
          (o.vehicle?.model || "").toLowerCase().includes(q) ||
          (o.vehicle?.name || "").toLowerCase().includes(q) ||
          (o.vehicle?.plateNumber || "").toLowerCase().includes(q)
      );
    }

    return result;
  }, [completedOrders, filter, search]);

  const applyPreset = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setStartDate(start.toISOString().split("T")[0]);
    setEndDate(end.toISOString().split("T")[0]);
  };

  const clearDates = () => {
    setStartDate("");
    setEndDate("");
  };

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
          <Text className="text-2xl font-bold text-white">Order History</Text>
          <Pressable
            onPress={onRefresh}
            className="flex-row items-center gap-1 rounded-xl bg-slate-800 px-3 py-2"
          >
            <MaterialIcons name="refresh" size={18} color="#94a3b8" />
            <Text className="text-sm text-slate-300">Refresh</Text>
          </Pressable>
        </View>

        <View className="mb-5 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <Text className="mb-3 text-xs font-medium uppercase tracking-wider text-slate-500">
            Date Range
          </Text>

          <View className="mb-4 flex-row gap-2">
            <Pressable
              onPress={() => applyPreset(0)}
              className="rounded-lg bg-slate-800 px-3 py-1.5"
            >
              <Text className="text-sm text-slate-300">Today</Text>
            </Pressable>
            <Pressable
              onPress={() => applyPreset(7)}
              className="rounded-lg bg-slate-800 px-3 py-1.5"
            >
              <Text className="text-sm text-slate-300">Last 7 days</Text>
            </Pressable>
            <Pressable
              onPress={() => applyPreset(30)}
              className="rounded-lg bg-slate-800 px-3 py-1.5"
            >
              <Text className="text-sm text-slate-300">Last 30 days</Text>
            </Pressable>
          </View>

          <View className="mb-3 flex-row items-center gap-2">
            <TextInput
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              placeholder="Start date (YYYY-MM-DD)"
              placeholderTextColor="#64748b"
              value={startDate}
              onChangeText={setStartDate}
            />
            <Text className="text-slate-500">→</Text>
            <TextInput
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
              placeholder="End date (YYYY-MM-DD)"
              placeholderTextColor="#64748b"
              value={endDate}
              onChangeText={setEndDate}
            />
          </View>

          {(startDate || endDate) && (
            <Pressable onPress={clearDates} className="mb-3 self-start">
              <Text className="text-sm text-teal-400">Clear dates</Text>
            </Pressable>
          )}

          <View className="flex-row items-center rounded-xl border border-slate-700 bg-slate-950 px-3">
            <MaterialIcons name="search" size={20} color="#94a3b8" />
            <TextInput
              className="flex-1 px-3 py-2.5 text-white"
              placeholder="Search history..."
              placeholderTextColor="#64748b"
              value={search}
              onChangeText={setSearch}
            />
            {search.length > 0 && (
              <Pressable onPress={() => setSearch("")}>
                <MaterialIcons name="close" size={18} color="#94a3b8" />
              </Pressable>
            )}
          </View>
        </View>

        <View className="mb-5 flex-row gap-2">
          <Pressable
            onPress={() => setFilter("all")}
            className={`rounded-full px-4 py-2 ${
              filter === "all" ? "bg-teal-600" : "bg-slate-800"
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                filter === "all" ? "text-white" : "text-slate-400"
              }`}
            >
              All ({filtered.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setFilter("COMPLETED")}
            className={`rounded-full px-4 py-2 ${
              filter === "COMPLETED" ? "bg-teal-600" : "bg-slate-800"
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                filter === "COMPLETED" ? "text-white" : "text-slate-400"
              }`}
            >
              Completed ({completedOrders.length})
            </Text>
          </Pressable>
        </View>

        {error && (
          <View className="mb-4 flex-row items-center gap-3 rounded-xl bg-red-500/20 p-4">
            <MaterialIcons name="error-outline" size={22} color="#f87171" />
            <Text className="flex-1 text-sm text-red-300">{error}</Text>
            <Pressable onPress={loadOrders}>
              <Text className="font-semibold text-red-400">Retry</Text>
            </Pressable>
          </View>
        )}

        {loading ? (
          <View className="items-center py-16">
            <ActivityIndicator size="large" color="#14b8a6" />
            <Text className="mt-3 text-sm text-slate-500">
              Loading history...
            </Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="items-center py-16">
            <MaterialIcons name="inventory-2" size={56} color="#475569" />
            <Text className="mt-3 text-slate-500">
              No completed orders found.
            </Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((order) => {
              const vehicle = order.vehicle;
              const customer = order.customer;
              const staff = order.staff;
              const serviceCount =
                order.order_items?.reduce(
                  (sum: number, item: any) => sum + (item.qty || 0),
                  0
                ) || 0;

              return (
                <Pressable
                  key={order.id}
                  onPress={() => setViewOrderId(order.id)}
                  className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
                >
                  <View className="mb-3 flex-row items-center justify-between">
                    <Text className="font-mono text-sm text-slate-400">
                      #{order.id}
                    </Text>
                    <View className="rounded-full bg-emerald-500 px-3 py-1">
                      <Text className="text-xs font-semibold text-white">
                        Completed
                      </Text>
                    </View>
                  </View>

                  <Text className="mb-1 text-base font-semibold text-white">
                    {vehicle
                      ? `${vehicle.brand} ${vehicle.model}`
                      : `Vehicle #${order.vehicleId}`}
                  </Text>

                  {vehicle?.name && (
                    <Text className="text-sm text-slate-400">
                      {vehicle.name}
                    </Text>
                  )}
                  {vehicle?.plateNumber && (
                    <Text className="mb-2 text-sm text-slate-500">
                      {vehicle.plateNumber}
                    </Text>
                  )}

                  <View className="mt-3 flex-row flex-wrap gap-x-4 gap-y-1">
                    <Text className="text-sm text-slate-300">
                      {customer?.name || `Customer #${order.customerId}`}
                    </Text>
                    <Text className="text-sm text-slate-500">
                      Staff: {staff?.name || `#${order.staffId}`}
                    </Text>
                  </View>

                  <View className="mt-3 flex-row items-center justify-between">
                    <Text className="text-xs text-slate-500">
                      {formatDate(order.createdAt)}
                    </Text>
                    <Text className="text-sm text-slate-400">
                      {serviceCount} service{serviceCount !== 1 ? "s" : ""}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => setViewOrderId(order.id)}
                    className="mt-4 items-center rounded-xl bg-slate-800 py-2.5"
                  >
                    <Text className="text-sm font-medium text-white">View</Text>
                  </Pressable>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      <ViewOrderModal
        visible={viewOrderId !== null}
        orderId={viewOrderId}
        onClose={() => setViewOrderId(null)}
        onCompleted={() => {
          setViewOrderId(null);
          loadOrders();
        }}
      />
    </>
  );
}