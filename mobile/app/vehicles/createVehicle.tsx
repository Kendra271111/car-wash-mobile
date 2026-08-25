import React, { useState } from "react";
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
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import vehicleController from "@/controllers/vehicleController";

const { height } = Dimensions.get("window");

type Props = {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

export default function CreateVehicleModal({
  visible,
  onClose,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    name: "",
    plateNumber: "",
    brand: "",
    model: "",
  });

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm({ name: "", plateNumber: "", brand: "", model: "" });
    setError(null);
    setSuccess(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    setError(null);

    if (!form.name || !form.plateNumber || !form.brand || !form.model) {
      setError("Please fill in all fields.");
      return;
    }

    setLoading(true);
    try {
      await vehicleController.createVehicle({
        name: form.name,
        plateNumber: form.plateNumber,
        brand: form.brand,
        model: form.model,
      });
      setSuccess(true);
      setTimeout(() => {
        resetForm();
        onSuccess?.();
        onClose();
      }, 1000);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to create vehicle."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center">
          <BlurView intensity={40} tint="dark" className="absolute inset-0" />
          <Pressable
            className="absolute inset-0 bg-black/40"
            onPress={handleClose}
          />

          <View
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
            style={{ maxHeight: height * 0.85 }}
          >
            <View className="flex-row items-center justify-between border-b border-slate-800 px-4 py-3">
              <View>
                <Text className="text-lg font-bold text-white">
                  Create Vehicle
                </Text>
                <Text className="text-xs text-slate-400">
                  Add a new vehicle to the system
                </Text>
              </View>
              <Pressable onPress={handleClose} className="p-1">
                <MaterialIcons name="close" size={24} color="#94a3b8" />
              </Pressable>
            </View>

            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {success && (
                <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-emerald-500/20 p-3">
                  <MaterialIcons name="check-circle" size={20} color="#34d399" />
                  <Text className="text-sm text-emerald-300">
                    Vehicle created successfully!
                  </Text>
                </View>
              )}

              {error && (
                <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-red-500/20 p-3">
                  <MaterialIcons name="error-outline" size={20} color="#f87171" />
                  <Text className="flex-1 text-sm text-red-300">{error}</Text>
                </View>
              )}

              <Field
                label="Vehicle Name"
                placeholder="Enter vehicle name"
                value={form.name}
                onChangeText={(v) => updateField("name", v)}
              />
              <Field
                label="Plate Number"
                placeholder="Enter plate number"
                value={form.plateNumber}
                onChangeText={(v) => updateField("plateNumber", v)}
                autoCapitalize="characters"
              />
              <Field
                label="Brand"
                placeholder="Enter brand"
                value={form.brand}
                onChangeText={(v) => updateField("brand", v)}
              />
              <Field
                label="Model"
                placeholder="Enter model"
                value={form.model}
                onChangeText={(v) => updateField("model", v)}
              />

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
                    Create Vehicle
                  </Text>
                )}
              </Pressable>

              <Pressable
                onPress={handleClose}
                className="items-center rounded-xl border border-slate-700 py-3"
              >
                <Text className="font-medium text-slate-300">Cancel</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Field({
  label,
  placeholder,
  value,
  onChangeText,
  autoCapitalize,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChangeText: (v: string) => void;
  autoCapitalize?: "none" | "characters" | "words" | "sentences";
}) {
  return (
    <View className="mb-4">
      <Text className="mb-1.5 text-sm text-slate-400">{label}</Text>
      <TextInput
        className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        value={value}
        onChangeText={onChangeText}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}