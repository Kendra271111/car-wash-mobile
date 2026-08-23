import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Modal,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import customerController from "../../controllers/customerController";

type Props = {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

export default function CreateCustomerModal({
  visible,
  onClose,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm({ name: "", email: "", phone: "" });
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await customerController.createCustomer({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: Number(form.phone),
      });

      resetForm();
      onSuccess?.();
      onClose();
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to create customer."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={handleClose}
    >
      <Pressable
        className="flex-1 justify-end bg-black/60"
        onPress={handleClose}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="rounded-t-3xl bg-slate-900 pb-8"
          >
            <View className="items-center py-3">
              <View className="h-1 w-10 rounded-full bg-slate-700" />
            </View>

            <View className="mb-4 flex-row items-center justify-between px-5">
              <View>
                <Text className="text-xl font-bold text-white">
                  Create Customer
                </Text>
                <Text className="mt-1 text-sm text-slate-400">
                  Add a new customer to the system.
                </Text>
              </View>
              <Pressable
                onPress={handleClose}
                className="h-9 w-9 items-center justify-center rounded-full bg-slate-800"
              >
                <MaterialIcons name="close" size={20} color="#94a3b8" />
              </Pressable>
            </View>

            <ScrollView
              className="px-5"
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {error && (
                <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-red-500/20 p-3">
                  <MaterialIcons
                    name="error-outline"
                    size={20}
                    color="#f87171"
                  />
                  <Text className="flex-1 text-sm text-red-300">{error}</Text>
                </View>
              )}

              <Text className="mb-1.5 text-sm text-slate-400">Name</Text>
              <TextInput
                className="mb-4 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                placeholder="Enter customer name"
                placeholderTextColor="#64748b"
                value={form.name}
                onChangeText={(v) => updateField("name", v)}
                editable={!loading}
              />

              <Text className="mb-1.5 text-sm text-slate-400">Email</Text>
              <TextInput
                className="mb-4 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                placeholder="Enter email"
                placeholderTextColor="#64748b"
                value={form.email}
                onChangeText={(v) => updateField("email", v)}
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />

              <Text className="mb-1.5 text-sm text-slate-400">Phone</Text>
              <TextInput
                className="mb-6 rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
                placeholder="Enter phone"
                placeholderTextColor="#64748b"
                value={form.phone}
                onChangeText={(v) => updateField("phone", v)}
                keyboardType="phone-pad"
                editable={!loading}
              />

              <View className="flex-row gap-3">
                <Pressable
                  onPress={handleClose}
                  disabled={loading}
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
                    <Text className="font-semibold text-white">
                      Create Customer
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}