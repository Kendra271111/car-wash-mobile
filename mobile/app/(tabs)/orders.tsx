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
import { useRouter } from "expo-router";
import orderController, {
  Order,
  OrderStatus,
  statusLabels,
} from "../../controllers/orderController";
import ViewOrderModal from "../orders/viewOrders";
import EditOrderModal from "../orders/editOrders";


const FILTERS: { key: "all" | OrderStatus; label: string }[] = [
  { key: "all", label: "All" },
  { key: "PENDING", label: "Waiting" },
  { key: "PROCESSING", label: "In Progress" },
  { key: "COMPLETED", label: "Completed" },
  { key: "CANCELLED", label: "Cancelled" },
];

const statusColors: Record<OrderStatus, string> = {
  PENDING: "bg-amber-500",
  PROCESSING: "bg-blue-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-red-500",
};

const formatDate = (dateString?: string) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function Orders() {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | OrderStatus>("all");
  const [search, setSearch] = useState("");
  const [viewOrderId, setViewOrderId] = useState<number | null>(null);
  const [editOrderId, setEditOrderId] = useState<number | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await orderController.fetchOrders(search);
      setOrders(data);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || "Failed to load orders."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [search]);

  useEffect(() => {
    setLoading(true);
    loadOrders();
  }, [loadOrders]);

  const onRefresh = () => {
    setRefreshing(true);
    loadOrders();
  };

  const stats = useMemo(() => orderController.computeStats(orders), [orders]);

  const filtered = useMemo(() => {
    let data = orders;

    if (filter !== "all") {
      data = data.filter((o) => (o.status || "PENDING") === filter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      data = data.filter(
        (o) =>
          String(o.id).includes(q) ||
          o.customer?.name?.toLowerCase().includes(q) ||
          o.vehicle?.brand?.toLowerCase().includes(q) ||
          o.vehicle?.model?.toLowerCase().includes(q) ||
          o.vehicle?.plateNumber?.toLowerCase().includes(q)
      );
    }

    return data;
  }, [orders, filter, search]);

  const statCards = [
    {
      key: "PENDING" as const,
      label: "Waiting",
      value: stats.PENDING,
      icon: "schedule" as const,
      color: "bg-amber-500",
    },
    {
      key: "PROCESSING" as const,
      label: "In Progress",
      value: stats.PROCESSING,
      icon: "build" as const,
      color: "bg-blue-500",
    },
    {
      key: "COMPLETED" as const,
      label: "Completed",
      value: stats.COMPLETED,
      icon: "check-circle" as const,
      color: "bg-emerald-500",
    },
    {
      key: "CANCELLED" as const,
      label: "Cancelled",
      value: stats.CANCELLED,
      icon: "cancel" as const,
      color: "bg-red-500",
    },
  ];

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
          <Text className="text-2xl font-bold text-white">Active Orders</Text>
          <Pressable
            onPress={() => router.push("/orders/createOrders")}
            className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-4 py-2.5"
          >
            <MaterialIcons name="add" size={20} color="#fff" />
            <Text className="font-semibold text-white">Add Order</Text>
          </Pressable>
        </View>

        <View className="mb-5 flex-row items-center rounded-xl border border-slate-800 bg-slate-900 px-3">
          <MaterialIcons name="search" size={22} color="#94a3b8" />
          <TextInput
            className="flex-1 px-3 py-3 text-white"
            placeholder="Search orders..."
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

        <View className="mb-5 flex-row flex-wrap" style={{ gap: 12 }}>
          {statCards.map((card) => (
            <View
              key={card.key}
              className="rounded-2xl border border-slate-800 bg-slate-900 p-4"
              style={{ width: "48%" }}
            >
              <View className="mb-3 flex-row items-center justify-between">
                <View
                  className={`h-10 w-10 items-center justify-center rounded-xl ${card.color}`}
                >
                  <MaterialIcons name={card.icon} size={22} color="#fff" />
                </View>
                <Text className="text-2xl font-bold text-white">
                  {card.value}
                </Text>
              </View>
              <Text className="text-sm font-medium text-slate-300">
                {card.label}
              </Text>
            </View>
          ))}
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="mb-5"
          contentContainerStyle={{ gap: 8 }}
        >
          {FILTERS.map(({ key, label }) => {
            const count = key === "all" ? orders.length : stats[key] || 0;
            const active = filter === key;

            return (
              <Pressable
                key={key}
                onPress={() => setFilter(key)}
                className={`rounded-full px-4 py-2 ${
                  active ? "bg-teal-600" : "bg-slate-800"
                }`}
              >
                <Text
                  className={`text-sm font-medium ${
                    active ? "text-white" : "text-slate-400"
                  }`}
                >
                  {label} ({count})
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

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
            <Text className="mt-3 text-sm text-slate-500">Loading orders...</Text>
          </View>
        ) : filtered.length === 0 ? (
          <View className="items-center py-16">
            <MaterialIcons name="inventory-2" size={56} color="#475569" />
            <Text className="mt-3 text-slate-500">No orders found.</Text>
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {filtered.map((order) => {
              const status = (order.status || "PENDING") as OrderStatus;
              const serviceCount =
                order.order_items?.reduce(
                  (sum, item) => sum + (item.qty || 0),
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
                    <View
                      className={`rounded-full px-3 py-1 ${statusColors[status]}`}
                    >
                      <Text className="text-xs font-semibold text-white">
                        {statusLabels[status]}
                      </Text>
                    </View>
                  </View>

                  <Text className="mb-1 text-base font-semibold text-white">
                    {order.vehicle
                      ? `${order.vehicle.brand} ${order.vehicle.model}`
                      : `Vehicle #${order.vehicleId}`}
                  </Text>

                  {order.vehicle?.plateNumber && (
                    <Text className="mb-2 text-sm text-slate-400">
                      {order.vehicle.plateNumber}
                    </Text>
                  )}

                  <View className="mt-2 flex-row items-center justify-between">
                    <View>
                      <Text className="text-sm text-slate-300">
                        {order.customer?.name ||
                          `Customer #${order.customerId}`}
                      </Text>
                      <Text className="text-xs text-slate-500">
                        {formatDate(order.createdAt)}
                      </Text>
                    </View>
                    <Text className="text-sm text-slate-400">
                      {serviceCount} service{serviceCount !== 1 ? "s" : ""}
                    </Text>
                  </View>

                  <View className="mt-4 flex-row gap-2">
                    <Pressable
                      onPress={() => {
                        console.log("Opening order id:", order.id);
                        setViewOrderId(order.id);
                      }}
                      className="flex-1 items-center rounded-xl bg-slate-800 py-2.5"
                    >
                      <Text className="text-sm font-medium text-white">
                        View
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setEditOrderId(order.id)}
                      className="flex-1 items-center rounded-xl bg-indigo-500/20 py-2.5"
                    >
                      <Text className="text-sm font-medium text-indigo-400">
                        Edit
                      </Text>
                    </Pressable>
                  </View>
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

      <EditOrderModal
        visible={editOrderId !== null}
        orderId={editOrderId}
        onClose={() => setEditOrderId(null)}
        onSuccess={loadOrders}
        canDelete={false}
      />
    </>
  );
}