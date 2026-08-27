import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  Pressable,
  TextInput,
  ActivityIndicator,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import customerController from "@/controllers/customerController";
import vehicleController from "@/controllers/vehicleController";
import staffController from "@/controllers/staffController";
import serviceController from "@/controllers/serviceController";
import orderController, { OrderStatus } from "@/controllers/orderController";

type CartItem = {
  id: string;
  serviceId?: number;
  service?: string;
  duration: number;
  price: number;
  quantity: number;
  subtotal: number;
  empty?: boolean;
};

const STATUS_OPTIONS = [
  { value: "PENDING", label: "Waiting" },
  { value: "PROCESSING", label: "In Progress" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

type PickerType = "vehicle" | "customer" | "staff" | "service" | "status";

export default function CreateOrder() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const [vehicles, setVehicles] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);

  const [form, setForm] = useState({
    vehicleId: "",
    customerId: "",
    staffId: "",
    status: "PENDING" as OrderStatus,
    note: "",
  });

  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [openDropdown, setOpenDropdown] = useState<PickerType | null>(null);
  const [serviceDropdownIndex, setServiceDropdownIndex] = useState<number | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const [v, c, s, sv] = await Promise.all([
          vehicleController.fetchVehicles(),
          customerController.fetchCustomers(),
          staffController.getStaff(),
          serviceController.fetchServices(),
        ]);
        setVehicles(Array.isArray(v) ? v : []);
        setCustomers(Array.isArray(c) ? c : []);
        setStaffList(
          Array.isArray(s) ? s.filter((x: any) => x.isActive !== false) : []
        );
        setServices(Array.isArray(sv) ? sv : []);
      } catch (e) {
        console.error(e);
      } finally {
        setInitialLoading(false);
      }
    })();
  }, []);

  const customerVehicles = useMemo(() => {
    if (!form.customerId) return [];
    return vehicles.filter((v) => {
      const ownerId =
        v.customerId ??
        v.customer_id ??
        v.customer?.id ??
        v.ownerId ??
        v.owner_id;
      return String(ownerId) === String(form.customerId);
    });
  }, [vehicles, form.customerId]);

  useEffect(() => {
    if (!form.vehicleId) return;
    const stillValid = customerVehicles.some(
      (v) => String(v.id) === String(form.vehicleId)
    );
    if (!stillValid) {
      setForm((p) => ({ ...p, vehicleId: "" }));
    }
  }, [form.customerId, form.vehicleId, customerVehicles]);

  const closeDropdown = () => {
    setOpenDropdown(null);
    setServiceDropdownIndex(null);
    setSearch("");
  };

  const toggleDropdown = (type: PickerType) => {
    if (openDropdown === type) {
      closeDropdown();
      return;
    }
    setSearch("");
    setServiceDropdownIndex(null);
    setOpenDropdown(type);
  };

  const toggleServiceDropdown = (index: number) => {
    if (serviceDropdownIndex === index) {
      closeDropdown();
      return;
    }
    setSearch("");
    setOpenDropdown("service");
    setServiceDropdownIndex(index);
  };

  const labelFor = (type: PickerType, id: string) => {
    if (!id) return null;
    if (type === "vehicle") {
      const v = vehicles.find((x) => String(x.id) === id);
      return v ? `${v.name} - ${v.plateNumber}` : id;
    }
    if (type === "customer") {
      return customers.find((x) => String(x.id) === id)?.name || id;
    }
    if (type === "staff") {
      return staffList.find((x) => String(x.id) === id)?.name || id;
    }
    if (type === "status") {
      return STATUS_OPTIONS.find((x) => x.value === id)?.label || id;
    }
    return id;
  };

  const filteredOptions = (type: PickerType) => {
    const q = search.trim().toLowerCase();
    const list =
      type === "status"
        ? STATUS_OPTIONS
        : type === "vehicle"
          ? customerVehicles
          : type === "customer"
            ? customers
            : type === "staff"
              ? staffList
              : services;

    if (!q) return list;

    return list.filter((item: any) => {
      if (type === "status") {
        return String(item.label || "").toLowerCase().includes(q);
      }
      if (type === "vehicle") {
        return (
          String(item.name || "").toLowerCase().includes(q) ||
          String(item.plateNumber || "").toLowerCase().includes(q) ||
          String(item.brand || "").toLowerCase().includes(q) ||
          String(item.model || "").toLowerCase().includes(q)
        );
      }
      if (type === "service") {
        return String(item.name || "").toLowerCase().includes(q);
      }
      return (
        String(item.name || "").toLowerCase().includes(q) ||
        String(item.email || "").toLowerCase().includes(q) ||
        String(item.phone || "").toLowerCase().includes(q)
      );
    });
  };

  const optionLabel = (type: PickerType, item: any) => {
    if (type === "status") return item.label;
    if (type === "vehicle") return `${item.name} - ${item.plateNumber}`;
    if (type === "service")
      return `${item.name} ($${Number(item.price || 0).toFixed(2)})`;
    if (type === "customer")
      return `${item.name}${item.email ? ` · ${item.email}` : ""}`;
    return item.name;
  };

  const addService = () => {
    setCartItems((prev) => [
      ...prev,
      {
        id: Date.now().toString(),
        duration: 0,
        price: 0,
        quantity: 1,
        subtotal: 0,
        empty: true,
      },
    ]);
  };

  const selectService = (index: number, service: any) => {
    const price = Number(service.price || 0);
    setCartItems((prev) => {
      const next = [...prev];
      next[index] = {
        ...next[index],
        serviceId: service.id,
        service: service.name,
        duration: Number(service.duration || 0),
        price,
        quantity: 1,
        subtotal: price,
        empty: false,
      };
      return next;
    });
    closeDropdown();
  };

  const removeItem = (index: number) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  const totals = useMemo(() => {
    const valid = cartItems.filter((i) => !i.empty && i.serviceId);
    return {
      items: valid.reduce((s, i) => s + i.quantity, 0),
      duration: valid.reduce((s, i) => s + i.duration * i.quantity, 0),
      amount: valid.reduce((s, i) => s + i.subtotal, 0),
    };
  }, [cartItems]);

  const handleSubmit = async () => {
    setError(null);
    const validItems = cartItems.filter((i) => !i.empty && i.serviceId != null);

    if (!form.vehicleId || !form.customerId || !form.staffId) {
      setError("Please fill Vehicle, Customer and Staff.");
      return;
    }
    if (validItems.length === 0) {
      setError("Please add at least one service.");
      return;
    }

    setLoading(true);
    try {
      await orderController.createOrder({
        vehicleId: Number(form.vehicleId),
        customerId: Number(form.customerId),
        staffId: Number(form.staffId),
        status: form.status,
        note: form.note,
        items: validItems.map((item) => ({
          serviceId: Number(item.serviceId),
          duration: Number(item.duration),
          price: Number(item.price),
          qty: Number(item.quantity),
          subtotal: Number(item.subtotal),
          amount: Number(item.subtotal),
        })),
      });
      setSuccess(true);
      setTimeout(() => router.back(), 1000);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || "Failed to create order."
      );
    } finally {
      setLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-950">
        <ActivityIndicator size="large" color="#14b8a6" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-950">
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <View className="mb-5 flex-row items-center justify-between">
          <View>
            <Text className="text-2xl font-bold text-white">Create Order</Text>
            <Text className="mt-1 text-sm text-slate-400">New car wash order</Text>
          </View>
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center gap-1"
          >
            <MaterialIcons name="arrow-back" size={18} color="#94a3b8" />
            <Text className="text-sm text-slate-400">Back</Text>
          </Pressable>
        </View>

        {success && <Banner type="success" text="Order created successfully!" />}
        {error && <Banner type="error" text={error} />}

        <View className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <Text className="mb-4 text-lg font-semibold text-white">Details</Text>

          <SearchableSelect
            label="Customer"
            value={labelFor("customer", form.customerId)}
            open={openDropdown === "customer"}
            search={search}
            onToggle={() => toggleDropdown("customer")}
            onSearch={setSearch}
            options={filteredOptions("customer")}
            getLabel={(item) => optionLabel("customer", item)}
            onSelect={(item) => {
              setForm((p) => ({
                ...p,
                customerId: String(item.id),
                vehicleId: "",
              }));
              closeDropdown();
            }}
          />

          <SearchableSelect
            label="Vehicle"
            value={labelFor("vehicle", form.vehicleId)}
            open={openDropdown === "vehicle"}
            search={search}
            onToggle={() => {
              if (!form.customerId) return;
              toggleDropdown("vehicle");
            }}
            onSearch={setSearch}
            options={filteredOptions("vehicle")}
            getLabel={(item) => optionLabel("vehicle", item)}
            onSelect={(item) => {
              setForm((p) => ({ ...p, vehicleId: String(item.id) }));
              closeDropdown();
            }}
            placeholder={
              !form.customerId
                ? "Select a customer first"
                : customerVehicles.length === 0
                  ? "No vehicles for this customer"
                  : undefined
            }
            disabled={!form.customerId}
          />

          <SearchableSelect
            label="Staff"
            value={labelFor("staff", form.staffId)}
            open={openDropdown === "staff"}
            search={search}
            onToggle={() => toggleDropdown("staff")}
            onSearch={setSearch}
            options={filteredOptions("staff")}
            getLabel={(item) => optionLabel("staff", item)}
            onSelect={(item) => {
              setForm((p) => ({ ...p, staffId: String(item.id) }));
              closeDropdown();
            }}
          />

          <SearchableSelect
            label="Status"
            value={labelFor("status", form.status)}
            open={openDropdown === "status"}
            search={search}
            onToggle={() => toggleDropdown("status")}
            onSearch={setSearch}
            options={filteredOptions("status")}
            getLabel={(item) => optionLabel("status", item)}
            onSelect={(item) => {
              setForm((p) => ({ ...p, status: item.value }));
              closeDropdown();
            }}
          />
        </View>

        <View className="mb-4 rounded-2xl border border-slate-800 bg-slate-900 p-4">
          <View className="mb-4 flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-white">Services</Text>
            <Pressable
              onPress={addService}
              className="flex-row items-center gap-1 rounded-xl bg-indigo-500 px-3 py-2"
            >
              <MaterialIcons name="add" size={18} color="#fff" />
              <Text className="text-sm font-semibold text-white">Add</Text>
            </Pressable>
          </View>

          {cartItems.length === 0 ? (
            <Text className="py-6 text-center text-sm text-slate-500">
              No services yet. Tap Add.
            </Text>
          ) : (
            <View style={{ gap: 10 }}>
              {cartItems.map((item, index) => (
                <View
                  key={item.id}
                  className="rounded-xl border border-slate-800 bg-slate-950 p-3"
                >
                  {item.empty ? (
                    <SearchableSelect
                      label=""
                      value={null}
                      placeholder="Search service..."
                      open={
                        openDropdown === "service" &&
                        serviceDropdownIndex === index
                      }
                      search={search}
                      onToggle={() => toggleServiceDropdown(index)}
                      onSearch={setSearch}
                      options={filteredOptions("service")}
                      getLabel={(s) => optionLabel("service", s)}
                      onSelect={(s) => selectService(index, s)}
                    />
                  ) : (
                    <View className="flex-row items-start justify-between">
                      <View className="flex-1 pr-3">
                        <Text className="font-medium text-white">
                          {item.service}
                        </Text>
                        <Text className="mt-1 text-sm text-slate-400">
                          {item.duration} min · ${item.price.toFixed(2)}
                        </Text>
                      </View>
                      <View className="items-end gap-2">
                        <Text className="font-semibold text-white">
                          ${item.subtotal.toFixed(2)}
                        </Text>
                        <Pressable onPress={() => removeItem(index)}>
                          <MaterialIcons name="delete" size={18} color="#f87171" />
                        </Pressable>
                      </View>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          <Text className="mb-1.5 mt-5 text-sm text-slate-400">Notes</Text>
          <TextInput
            className="rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-white"
            placeholder="Optional notes..."
            placeholderTextColor="#64748b"
            value={form.note}
            onChangeText={(v) => setForm((p) => ({ ...p, note: v }))}
          />

          <View className="mt-5 flex-row justify-between border-t border-slate-800 pt-4">
            <Stat label="Items" value={String(totals.items)} />
            <Stat label="Duration" value={`${totals.duration} min`} />
            <Stat
              label="Total"
              value={`$${totals.amount.toFixed(2)}`}
              highlight
            />
          </View>
        </View>

        <View className="flex-row gap-3">
          <Pressable
            onPress={() => router.back()}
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
              <Text className="font-semibold text-white">Create Order</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function SearchableSelect({
  label,
  value,
  placeholder,
  open,
  search,
  onToggle,
  onSearch,
  options,
  getLabel,
  onSelect,
  disabled,
}: {
  label?: string;
  value: string | null;
  placeholder?: string;
  open: boolean;
  search: string;
  onToggle: () => void;
  onSearch: (v: string) => void;
  options: any[];
  getLabel: (item: any) => string;
  onSelect: (item: any) => void;
  disabled?: boolean;
}) {
  return (
    <View className="mb-3">
      {!!label && (
        <Text className="mb-1.5 text-sm text-slate-400">{label}</Text>
      )}

      <Pressable
        onPress={disabled ? undefined : onToggle}
        className={`flex-row items-center justify-between rounded-xl border border-slate-700 px-4 py-3 ${
          disabled ? "bg-slate-900 opacity-60" : "bg-slate-950"
        }`}
      >
        <Text className={value ? "flex-1 text-white" : "flex-1 text-slate-500"}>
          {value ||
            placeholder ||
            `Search ${label?.toLowerCase() || ""}...`}
        </Text>
        <MaterialIcons
          name={open ? "keyboard-arrow-up" : "keyboard-arrow-down"}
          size={22}
          color="#64748b"
        />
      </Pressable>

      {open && !disabled && (
        <View className="mt-1 overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
          <View className="flex-row items-center border-b border-slate-800 px-3">
            <MaterialIcons name="search" size={18} color="#94a3b8" />
            <TextInput
              className="flex-1 px-2 py-2.5 text-white"
              placeholder="Type to search..."
              placeholderTextColor="#64748b"
              value={search}
              onChangeText={onSearch}
              autoFocus
            />
            {search.length > 0 && (
              <Pressable onPress={() => onSearch("")}>
                <MaterialIcons name="close" size={16} color="#94a3b8" />
              </Pressable>
            )}
          </View>

          <ScrollView
            nestedScrollEnabled
            keyboardShouldPersistTaps="handled"
            style={{ maxHeight: 180 }}
          >
            {options.length === 0 ? (
              <Text className="px-4 py-3 text-sm text-slate-500">
                No results
              </Text>
            ) : (
              options.map((item, i) => (
                <Pressable
                  key={String(item.id ?? item.value ?? i)}
                  onPress={() => onSelect(item)}
                  className="border-b border-slate-800 px-4 py-3"
                >
                  <Text className="text-sm text-white">{getLabel(item)}</Text>
                </Pressable>
              ))
            )}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

function Stat({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <View className="items-center">
      <Text className="text-xs text-slate-500">{label}</Text>
      <Text
        className={`text-lg font-bold ${
          highlight ? "text-teal-400" : "text-white"
        }`}
      >
        {value}
      </Text>
    </View>
  );
}

function Banner({ type, text }: { type: "success" | "error"; text: string }) {
  const ok = type === "success";
  return (
    <View
      className={`mb-4 flex-row items-center gap-2 rounded-xl p-3 ${
        ok ? "bg-emerald-500/20" : "bg-red-500/20"
      }`}
    >
      <MaterialIcons
        name={ok ? "check-circle" : "error-outline"}
        size={20}
        color={ok ? "#34d399" : "#f87171"}
      />
      <Text
        className={`flex-1 text-sm ${ok ? "text-emerald-300" : "text-red-300"}`}
      >
        {text}
      </Text>
    </View>
  );
}