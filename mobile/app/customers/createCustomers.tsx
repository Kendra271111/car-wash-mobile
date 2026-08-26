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
import customerController from "@/controllers/customerController";
import vehicleController from "@/controllers/vehicleController";

type VehicleForm = {
  id: string;
  name: string;
  plateNumber: string;
  brand: string;
  model: string;
};

type Props = {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
};

const emptyVehicle = (): VehicleForm => ({
  id: Date.now().toString(),
  name: "",
  plateNumber: "",
  brand: "",
  model: "",
});

export default function CreateCustomerModal({
  visible,
  onClose,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [vehicles, setVehicles] = useState<VehicleForm[]>([emptyVehicle()]);

  const updateField = (field: keyof typeof form, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const updateVehicle = (
    index: number,
    field: keyof VehicleForm,
    value: string
  ) => {
    setVehicles((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const addVehicle = () => {
    setVehicles((prev) => [...prev, emptyVehicle()]);
  };

  const removeVehicle = (index: number) => {
    setVehicles((prev) => prev.filter((_, i) => i !== index));
  };

  const resetForm = () => {
    setForm({ name: "", email: "", phone: "" });
    setVehicles([emptyVehicle()]);
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError("Please fill in customer name, email, and phone.");
      return;
    }

    const validVehicles = vehicles.filter(
      (v) =>
        v.name.trim() &&
        v.plateNumber.trim() &&
        v.brand.trim() &&
        v.model.trim()
    );

    setLoading(true);
    setError(null);

    try {
      // 1) Create customer
      const customerRes = await customerController.createCustomer({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
      });

      const customerId =
        customerRes?.data?.id ??
        customerRes?.id ??
        customerRes?.data?.data?.id;

      // 2) Create vehicles linked to that customer (if any fully filled)
      if (customerId && validVehicles.length > 0) {
        await Promise.all(
          validVehicles.map((v) =>
            vehicleController.createVehicle({
              name: v.name.trim(),
              plateNumber: v.plateNumber.trim(),
              brand: v.brand.trim(),
              model: v.model.trim(),
              customerId: Number(customerId),
            })
          )
        );
      }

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
      <Pressable className="flex-1 justify-end bg-black/60" onPress={handleClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            className="max-h-[90%] rounded-t-3xl bg-slate-900"
          >
            <View className="items-center py-3">
              <View className="h-1 w-10 rounded-full bg-slate-700" />
            </View>

            <View className="mb-3 flex-row items-center justify-between px-5">
              <View className="flex-1 pr-3">
                <Text className="text-xl font-bold text-white">
                  Create Customer
                </Text>
                <Text className="mt-1 text-sm text-slate-400">
                  Customer details and their vehicles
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
              contentContainerStyle={{ paddingBottom: 32 }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {error && (
                <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-red-500/20 p-3">
                  <MaterialIcons name="error-outline" size={20} color="#f87171" />
                  <Text className="flex-1 text-sm text-red-300">{error}</Text>
                </View>
              )}

              <Text className="mb-3 text-sm font-semibold text-white">
                Customer
              </Text>

              <Field
                label="Name"
                value={form.name}
                onChangeText={(v) => updateField("name", v)}
                placeholder="Customer name"
                editable={!loading}
              />
              <Field
                label="Email"
                value={form.email}
                onChangeText={(v) => updateField("email", v)}
                placeholder="Email"
                keyboardType="email-address"
                autoCapitalize="none"
                editable={!loading}
              />
              <Field
                label="Phone"
                value={form.phone}
                onChangeText={(v) => updateField("phone", v)}
                placeholder="Phone"
                keyboardType="phone-pad"
                editable={!loading}
              />

              <View className="mb-3 mt-2 flex-row items-center justify-between">
                <Text className="text-sm font-semibold text-white">
                  Vehicles
                </Text>
                <Pressable
                  onPress={addVehicle}
                  className="flex-row items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5"
                >
                  <MaterialIcons name="add" size={16} color="#fff" />
                  <Text className="text-xs font-medium text-white">Add</Text>
                </Pressable>
              </View>

              <Text className="mb-3 text-xs text-slate-500">
                Optional on create. You can add more later in Edit Customer.
              </Text>

              {vehicles.map((vehicle, index) => (
                <View
                  key={vehicle.id}
                  className="mb-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
                >
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-sm font-medium text-slate-300">
                      Vehicle {index + 1}
                    </Text>
                    {vehicles.length > 1 && (
                      <Pressable onPress={() => removeVehicle(index)}>
                        <MaterialIcons name="delete" size={18} color="#f87171" />
                      </Pressable>
                    )}
                  </View>

                  <Field
                    label="Name"
                    value={vehicle.name}
                    onChangeText={(v) => updateVehicle(index, "name", v)}
                    placeholder="e.g. Family car"
                    editable={!loading}
                  />
                  <Field
                    label="Plate Number"
                    value={vehicle.plateNumber}
                    onChangeText={(v) => updateVehicle(index, "plateNumber", v)}
                    placeholder="ABC-1234"
                    autoCapitalize="characters"
                    editable={!loading}
                  />
                  <Field
                    label="Brand"
                    value={vehicle.brand}
                    onChangeText={(v) => updateVehicle(index, "brand", v)}
                    placeholder="Toyota"
                    editable={!loading}
                  />
                  <Field
                    label="Model"
                    value={vehicle.model}
                    onChangeText={(v) => updateVehicle(index, "model", v)}
                    placeholder="Camry"
                    editable={!loading}
                  />
                </View>
              ))}

              <View className="mt-2 flex-row gap-3">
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
                    <Text className="font-semibold text-white">Create</Text>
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

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  editable = true,
  keyboardType,
  autoCapitalize,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  editable?: boolean;
  keyboardType?: any;
  autoCapitalize?: any;
}) {
  return (
    <View className="mb-3">
      <Text className="mb-1 text-xs text-slate-500">{label}</Text>
      <TextInput
        className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-white"
        placeholder={placeholder}
        placeholderTextColor="#64748b"
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
      />
    </View>
  );
}