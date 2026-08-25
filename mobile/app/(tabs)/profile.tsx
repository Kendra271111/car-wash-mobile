import React from "react";
import { View, Text, ScrollView, Pressable, Alert } from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useAuth } from "../../context/AuthContext";

const MENU_ITEMS = [
  {
    icon: "person-outline" as const,
    label: "Edit Profile",
    route: "/profile/edit",
  },
  {
    icon: "lock-outline" as const,
    label: "Change Password",
    route: "/profile/password",
  },
  {
    icon: "notifications-none" as const,
    label: "Notifications",
    route: "/profile/notifications",
  },
  {
    icon: "settings" as const,
    label: "Settings",
    route: "/profile/settings",
  },
  {
    icon: "help-outline" as const,
    label: "Help & Support",
    route: "/profile/help",
  },
];

export default function Profile() {
  const router = useRouter();
  const { user, logout } = useAuth();

  const displayUser = {
    name: user?.name || "User",
    role: user?.role || "Staff",
    email: user?.email || "-",
    phone: "-",
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  return (
    <ScrollView
      className="flex-1 bg-slate-950"
      contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
    >
      <Text className="mb-6 text-2xl font-bold text-white">Profile</Text>

      <View className="mb-6 items-center rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <View className="mb-4 h-20 w-20 items-center justify-center rounded-full bg-teal-500">
          <Text className="text-3xl font-bold text-white">
            {displayUser.name.charAt(0).toUpperCase()}
          </Text>
        </View>

        <Text className="text-xl font-bold text-white">{displayUser.name}</Text>
        <Text className="mt-1 text-sm text-teal-400">{displayUser.role}</Text>

        <View className="mt-4 w-full gap-2">
          <View className="flex-row items-center gap-2">
            <MaterialIcons name="email" size={16} color="#94a3b8" />
            <Text className="text-sm text-slate-400">{displayUser.email}</Text>
          </View>
          {displayUser.phone !== "-" && (
            <View className="flex-row items-center gap-2">
              <MaterialIcons name="phone" size={16} color="#94a3b8" />
              <Text className="text-sm text-slate-400">{displayUser.phone}</Text>
            </View>
          )}
        </View>
      </View>

      {/** <View className="mb-6 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900">
        {MENU_ITEMS.map((item, index) => (
          <Pressable
            key={item.label}
            onPress={() => router.push(item.route as any)}
            className={`flex-row items-center justify-between px-4 py-4 ${
              index !== MENU_ITEMS.length - 1 ? "border-b border-slate-800" : ""
            }`}
          >
            <View className="flex-row items-center gap-3">
              <View className="h-9 w-9 items-center justify-center rounded-xl bg-slate-800">
                <MaterialIcons name={item.icon} size={20} color="#94a3b8" />
              </View>
              <Text className="text-base text-white">{item.label}</Text>
            </View>
            <MaterialIcons name="chevron-right" size={22} color="#64748b" />
          </Pressable>
        ))}
      </View> **/}

      <Pressable
        onPress={handleLogout}
        className="flex-row items-center justify-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 py-4"
      >
        <MaterialIcons name="logout" size={20} color="#f87171" />
        <Text className="text-base font-semibold text-red-400">Log Out</Text>
      </Pressable>

      <Text className="mt-8 text-center text-xs text-slate-600">
        Washington Car Wash v1.0.0
      </Text>
    </ScrollView>
  );
}