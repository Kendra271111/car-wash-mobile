import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import customerController from "@/controllers/customerController";
import vehicleController from "@/controllers/vehicleController";

type VehicleForm = {
  key: string;
  id?: number;
  name: string;
  plateNumber: string;
  brand: string;
  model: string;
  isNew?: boolean;
};

const emptyVehicle = (): VehicleForm => ({
  key: `${Date.now()}-${Math.random()}`,
  name: "",
  plateNumber: "",
  brand: "",
  model: "",
  isNew: true,
});

export default function EditCustomer() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
  });

  const [vehicles, setVehicles] = useState<VehicleForm[]>([]);
  const [deletedVehicleIds, setDeletedVehicleIds] = useState<number[]>([]);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);

      try {
        const customer = await customerController.fetchCustomerById(id);
        await customerController.updateCustomer(id, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        });

        await customerController.deleteCustomer(id);

        let vehicleList: any[] = Array.isArray(customer?.vehicles)
          ? customer.vehicles
          : [];

        if (vehicleList.length === 0) {
          const fetched = await vehicleController.fetchVehiclesByCustomer(id);
          vehicleList = Array.isArray(fetched) ? fetched : [];
        }

        // keep only this customer's vehicles
        vehicleList = vehicleList.filter(
          (v) =>
            v.customerId == null ||
            String(v.customerId) === String(id) ||
            String(v.customer?.id) === String(id)
        );

        if (cancelled) return;

        setForm({
          name: customer?.name || "",
          email: customer?.email || "",
          phone: String(customer?.phone || ""),
        });

        setVehicles(
          vehicleList.length
            ? vehicleList.map((v) => ({
                key: String(v.id),
                id: v.id,
                name: v.name || "",
                plateNumber: v.plateNumber || "",
                brand: v.brand || "",
                model: v.model || "",
                isNew: false,
              }))
            : []
        );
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
  }, [id]);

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
    const item = vehicles[index];
    if (item.id && !item.isNew) {
      setDeletedVehicleIds((prev) => [...prev, item.id!]);
    }
    setVehicles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      setError("Please fill in name, email, and phone.");
      return;
    }

    setSaving(true);
    setError(null);

    try {
      // update customer
      if (customerController.updateCustomer) {
        await customerController.updateCustomer(id, {
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone.trim(),
        });
      }

      // delete removed vehicles
      await Promise.all(
        deletedVehicleIds.map((vehicleId) =>
          vehicleController.deleteVehicle(vehicleId)
        )
      );

      // create / update vehicles
      await Promise.all(
        vehicles.map(async (v) => {
          const payload = {
            name: v.name.trim(),
            plateNumber: v.plateNumber.trim(),
            brand: v.brand.trim(),
            model: v.model.trim(),
            customerId: Number(id),
          };

          // skip incomplete rows
          if (
            !payload.name ||
            !payload.plateNumber ||
            !payload.brand ||
            !payload.model
          ) {
            return;
          }

          if (v.isNew || !v.id) {
            await vehicleController.createVehicle(payload);
          } else if (vehicleController.updateVehicle) {
            await vehicleController.updateVehicle(v.id, payload);
          }
        })
      );

      setSuccess(true);
      setTimeout(() => router.back(), 1000);
    } catch (err: any) {
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Failed to update customer."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete Customer",
      "This will permanently delete the customer. Continue?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            setError(null);
            try {
              if (customerController.deleteCustomer) {
                await customerController.deleteCustomer(id);
              }
              router.replace("/customers");
            } catch (err: any) {
              setError(
                err?.response?.data?.message ||
                  err?.message ||
                  "Failed to delete customer."
              );
              setDeleting(false);
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#14b8a6" />
        <Text className="mt-3 text-sm text-slate-500">Loading customer...</Text>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      className="flex-1 bg-slate-950"
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-5 flex-row items-center justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-2xl font-bold text-white">Edit Customer</Text>
            <Text className="mt-1 text-sm text-slate-400">
              Customer #{id}
            </Text>
          </View>
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-1"
          >
            <MaterialIcons name="arrow-back" size={18} color="#94a3b8" />
            <Text className="text-sm text-slate-400">Back</Text>
          </Pressable>
        </View>

        {success && (
          <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-emerald-500/20 p-3">
            <MaterialIcons name="check-circle" size={20} color="#34d399" />
            <Text className="text-sm text-emerald-300">
              Customer updated successfully!
            </Text>
          </View>
        )}

        {error && (
          <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-red-500/20 p-3">
            <MaterialIcons name="error-outline" size={20} color="#f87171" />
            <Text className="flex-1 text-sm text-red-300">{error}</Text>
          </View>
        )}

        <View className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <Text className="mb-4 text-lg font-semibold text-white">
            Customer Details
          </Text>

          <Field
            label="Name"
            value={form.name}
            onChangeText={(v) => updateField("name", v)}
            placeholder="Customer name"
            editable={!saving && !deleting}
          />
          <Field
            label="Email"
            value={form.email}
            onChangeText={(v) => updateField("email", v)}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            editable={!saving && !deleting}
          />
          <Field
            label="Phone"
            value={form.phone}
            onChangeText={(v) => updateField("phone", v)}
            placeholder="Phone"
            keyboardType="phone-pad"
            editable={!saving && !deleting}
          />
        </View>

        <View className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <View className="mb-2 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-white">Vehicles</Text>
            <Pressable
              onPress={addVehicle}
              className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-3 py-2"
            >
              <MaterialIcons name="add" size={16} color="#fff" />
              <Text className="text-sm font-semibold text-white">Add</Text>
            </Pressable>
          </View>

          {vehicles.length === 0 ? (
            <Text className="mb-2 py-4 text-center text-sm text-slate-500">
              No vehicles. Tap Add to create one.
            </Text>
          ) : (
            vehicles.map((vehicle, index) => (
              <View
                key={vehicle.key}
                className="mb-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
              >
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-sm font-medium text-slate-300">
                    {vehicle.isNew
                      ? `New Vehicle`
                      : `Vehicle #${vehicle.id}`}
                  </Text>
                  <Pressable onPress={() => removeVehicle(index)}>
                    <MaterialIcons name="delete" size={18} color="#f87171" />
                  </Pressable>
                </View>

                <Field
                  label="Name"
                  value={vehicle.name}
                  onChangeText={(v) => updateVehicle(index, "name", v)}
                  placeholder="e.g. Family car"
                  editable={!saving && !deleting}
                />
                <Field
                  label="Plate Number"
                  value={vehicle.plateNumber}
                  onChangeText={(v) => updateVehicle(index, "plateNumber", v)}
                  placeholder="ABC-1234"
                  autoCapitalize="characters"
                  editable={!saving && !deleting}
                />
                <Field
                  label="Brand"
                  value={vehicle.brand}
                  onChangeText={(v) => updateVehicle(index, "brand", v)}
                  placeholder="Toyota"
                  editable={!saving && !deleting}
                />
                <Field
                  label="Model"
                  value={vehicle.model}
                  onChangeText={(v) => updateVehicle(index, "model", v)}
                  placeholder="Camry"
                  editable={!saving && !deleting}
                />
              </View>
            ))
          )}
        </View>

        <View className="gap-3">
          <Pressable
            onPress={handleSubmit}
            disabled={saving || deleting || success}
            className={`items-center rounded-xl py-3.5 ${
              saving || success ? "bg-indigo-500/50" : "bg-indigo-500"
            }`}
          >
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="font-semibold text-white">Save Changes</Text>
            )}
          </Pressable>

          <Pressable
            onPress={() => router.back()}
            disabled={saving || deleting}
            className="items-center rounded-xl border border-slate-700 py-3.5"
          >
            <Text className="font-semibold text-slate-300">Cancel</Text>
          </Pressable>

          <Pressable
            onPress={handleDelete}
            disabled={saving || deleting}
            className="items-center rounded-xl border border-red-500/40 bg-red-500/10 py-3.5"
          >
            {deleting ? (
              <ActivityIndicator color="#f87171" />
            ) : (
              <Text className="font-semibold text-red-400">Delete Customer</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
      <Text className="mb-1.5 text-sm text-slate-400">{label}</Text>
      <TextInput
        className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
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