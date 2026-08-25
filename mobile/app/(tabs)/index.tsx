import React, { useEffect, useState, useCallback } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
  useWindowDimensions,
  RefreshControl,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import orderController from "@/controllers/orderController";
import customerController from "@/controllers/customerController";

const bgImages = [
  require("../../assets/images/bg/manwashingacar.jpeg"),
  require("../../assets/images/bg/manwashingcar2.jpeg"),
  require("../../assets/images/bg/manwashingcar3.jpeg"),
  require("../../assets/images/bg/manwashingcar4.jpeg"),
  require("../../assets/images/bg/manwashingcar5.jpeg"),
];

type Stats = {
  totalOrders: number;
  totalCustomers: number;
  pending: number;
  completed: number;
};

export default function Dashboard() {
  const router = useRouter();
  const { width } = useWindowDimensions();

  const [currentBg, setCurrentBg] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<Stats>({
    totalOrders: 0,
    totalCustomers: 0,
    pending: 0,
    completed: 0,
  });

  const isMobile = width < 768;
  const isDesktop = width >= 1100;

  const loadStats = useCallback(async () => {
    try {
      const [orders, customers] = await Promise.all([
        orderController.fetchOrders(),
        customerController.fetchCustomers(),
      ]);

      const orderList = Array.isArray(orders) ? orders : [];
      const customerList = Array.isArray(customers) ? customers : [];

      const pending = orderList.filter(
        (o: any) => (o.status || "PENDING") === "PENDING"
      ).length;
      const completed = orderList.filter(
        (o: any) => (o.status || "") === "COMPLETED"
      ).length;

      setStats({
        totalOrders: orderList.length,
        totalCustomers: customerList.length,
        pending,
        completed,
      });
    } catch (err) {
      console.error("Failed to load dashboard stats:", err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentBg((prev) => (prev + 1) % bgImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const onRefresh = () => {
    setRefreshing(true);
    loadStats();
  };

  const cards = [
    {
      label: "Total Orders",
      value: String(stats.totalOrders),
      desc: "All time orders",
      icon: "local-car-wash" as const,
      bg: "bg-blue-600",
    },
    {
      label: "Total Customers",
      value: String(stats.totalCustomers),
      desc: "Registered customers",
      icon: "people" as const,
      bg: "bg-green-600",
    },
    {
      label: "Pending",
      value: String(stats.pending),
      desc: "Orders waiting to be processed",
      icon: "access-time" as const,
      bg: "bg-orange-500",
    },
    {
      label: "Completed",
      value: String(stats.completed),
      desc: "Orders completed successfully",
      icon: "check-circle" as const,
      bg: "bg-teal-500",
    },
  ];

  return (
    <ScrollView
      className="flex-1 bg-slate-950"
      contentContainerStyle={{
        padding: isMobile ? 16 : 24,
        paddingBottom: 40,
      }}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor="#14b8a6"
        />
      }
    >
      <View
        className="relative overflow-hidden rounded-2xl"
        style={{ height: isMobile ? 260 : 300 }}
      >
        {bgImages.map((img, index) => (
          <Image
            key={index}
            source={img}
            resizeMode="cover"
            className="absolute inset-0 h-full w-full"
            style={{ opacity: index === currentBg ? 1 : 0 }}
          />
        ))}

        <LinearGradient
          colors={["rgba(0,0,0,0.75)", "rgba(0,0,0,0.45)", "rgba(0,0,0,0.05)"]}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
          }}
        />

        <View className="flex-1 justify-center px-6">
          <Text
            className={`font-bold text-white ${
              isMobile ? "text-3xl" : "text-4xl"
            }`}
          >
            Dashboard
          </Text>

          <Text
            className={`mt-2 max-w-2xl leading-6 text-gray-200 ${
              isMobile ? "text-base" : "text-lg"
            }`}
          >
            Welcome to your car wash command center. Monitor orders, payments,
            and performance at a glance.
          </Text>

          <View className="mt-6 flex-row items-center gap-2">
            {bgImages.map((_, index) => (
              <Pressable
                key={index}
                onPress={() => setCurrentBg(index)}
                className={`h-2 rounded-full ${
                  index === currentBg ? "w-7 bg-white" : "w-2 bg-white/50"
                }`}
              />
            ))}
          </View>
        </View>
      </View>

      <View className="mt-5 flex-row flex-wrap" style={{ gap: 16 }}>
        {loading
          ? [0, 1, 2, 3].map((index) => (
              <View
                key={index}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
                style={{ width: "47%" }}
              >
                <View className="mb-4 h-11 w-11 rounded-xl bg-slate-800" />
                <View className="mb-2 h-4 w-24 rounded bg-slate-800" />
                <View className="mb-2 h-8 w-16 rounded bg-slate-800" />
                <View className="h-3 w-32 rounded bg-slate-800" />
              </View>
            ))
          : cards.map((card, index) => (
              <View
                key={index}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5"
                style={{ width: "47%" }}
              >
                <View className="mb-4 flex-row items-center gap-3">
                  <View
                    className={`h-11 w-11 items-center justify-center rounded-xl ${card.bg}`}
                  >
                    <MaterialIcons name={card.icon} size={24} color="#ffffff" />
                  </View>
                  <Text className="text-sm font-medium text-slate-400">
                    {card.label}
                  </Text>
                </View>

                <Text className="mb-1 text-3xl font-bold text-white">
                  {card.value}
                </Text>

                <Text className="text-sm text-slate-500">{card.desc}</Text>
              </View>
            ))}
      </View>

      <View
        className={`mt-5 ${isDesktop ? "flex-row" : "flex-col"}`}
        style={{ gap: 16 }}
      >
        <View
          className="rounded-xl bg-slate-950 p-6"
          style={{ flex: isDesktop ? 2 : undefined }}
        >
          <Text className="mb-3 text-xl font-semibold text-white">
            Quick Actions
          </Text>

          <Text className="mb-5 text-base leading-6 text-gray-300">
            Jump to common tasks to keep your operations moving.
          </Text>

          <View className="flex-row flex-wrap gap-3">
            <ActionButton
              title="New Order"
              variant="primary"
              onPress={() => router.push("/orders/createOrders")}
            />
            <ActionButton
              title="Go to History"
              variant="secondary"
              onPress={() => router.push("/history")}
            />
          </View>
        </View>

        <LinearGradient
          colors={["#14b8a6", "#0f766e"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            borderRadius: 16,
            padding: 24,
            flex: isDesktop ? 1 : undefined,
          }}
        >
          <Text className="mb-3 text-xl font-semibold text-white">
            Need Help?
          </Text>

          <Text className="mb-5 text-base leading-6 text-teal-50">
            Use the bottom bar to navigate orders, history, reports, and
            profile.
          </Text>

          <Pressable
            onPress={() => router.push("/orders")}
            className="flex-row items-center"
          >
            <Text className="text-base font-semibold text-white">
              Go to Orders
            </Text>
            <MaterialIcons
              name="arrow-forward"
              size={22}
              color="#ffffff"
              style={{ marginLeft: 8 }}
            />
          </Pressable>
        </LinearGradient>
      </View>
    </ScrollView>
  );
}

type ActionButtonProps = {
  title: string;
  variant: "primary" | "secondary" | "ghost";
  onPress: () => void;
};

function ActionButton({ title, variant, onPress }: ActionButtonProps) {
  const container =
    variant === "primary"
      ? "bg-indigo-500"
      : variant === "secondary"
        ? "bg-pink-500"
        : "bg-slate-800";

  return (
    <Pressable
      onPress={onPress}
      className={`items-center justify-center rounded-xl px-5 py-3 ${container}`}
      style={{ minWidth: 140 }}
    >
      <Text
        className="text-center text-sm font-semibold text-white"
        numberOfLines={1}
      >
        {title}
      </Text>
    </Pressable>
  );
}