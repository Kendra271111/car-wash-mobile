import React, { useEffect, useState, useMemo } from "react";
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
import orderController from "../../controllers/orderController";
import paymentController from "../../controllers/paymentController";

const { height } = Dimensions.get("window");

const METHODS = ["CASH", "QRIS", "E-MONEY", "TRANSFER"] as const;

const formatCurrency = (value: number) =>
  `$${Number(value || 0).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

type Props = {
  visible: boolean;
  orderId: number | string | null;
  onClose: () => void;
  onSuccess?: () => void;
};

export default function PaymentModal({
  visible,
  orderId,
  onClose,
  onSuccess,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [order, setOrder] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<string>("CASH");
  const [amountReceived, setAmountReceived] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!visible || !orderId) return;

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      setError(null);
      setSuccess(false);
      setAmountReceived("");
      setNotes("");
      setPaymentMethod("CASH");
      try {
        const data = await orderController.fetchOrderById(orderId);
        if (!cancelled) setOrder(data);
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.data?.message || err?.message || "Failed to load order."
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
  }, [visible, orderId]);

  const total = useMemo(() => {
    return (
      order?.order_items?.reduce(
        (sum: number, item: any) => sum + Number(item.subtotal || 0),
        0
      ) || 0
    );
  }, [order]);

  const change = Number(amountReceived || 0) - total;

  const handleSubmit = async () => {
    setError(null);

    if (!amountReceived || Number(amountReceived) < total) {
      setError("Amount received must be at least the total.");
      return;
    }

    setSubmitting(true);
    try {
      await paymentController.createPayment({
        orderId: Number(orderId),
        amount: total,
        change: change > 0 ? change : 0,
        method: paymentMethod,
        status: "PAID",
        notes: notes || undefined,
      });
      setSuccess(true);
      setTimeout(() => {
        onSuccess?.();
        onClose();
      }, 1200);
    } catch (err: any) {
      setError(
        err?.response?.data?.message || err?.message || "Failed to process payment."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        className="flex-1"
      >
        <View className="flex-1 items-center justify-center">
          <BlurView intensity={40} tint="dark" className="absolute inset-0" />
          <Pressable className="absolute inset-0 bg-black/40" onPress={onClose} />

          <View
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
            style={{ maxHeight: height * 0.9 }}
          >
            <View className="flex-row items-center justify-between border-b border-slate-800 px-4 py-3">
              <View>
                <Text className="text-lg font-bold text-white">Payment</Text>
                <Text className="text-xs text-slate-400">
                  Order #{orderId}
                </Text>
              </View>
              <Pressable onPress={onClose} className="p-1">
                <MaterialIcons name="close" size={24} color="#94a3b8" />
              </Pressable>
            </View>

            {loading ? (
              <View className="items-center py-16">
                <ActivityIndicator size="large" color="#14b8a6" />
                <Text className="mt-3 text-sm text-slate-500">
                  Loading order...
                </Text>
              </View>
            ) : error && !order ? (
              <View className="items-center px-6 py-12">
                <MaterialIcons name="error-outline" size={40} color="#f87171" />
                <Text className="mt-3 text-center text-red-300">{error}</Text>
                <Pressable
                  onPress={onClose}
                  className="mt-4 rounded-xl bg-slate-800 px-5 py-2.5"
                >
                  <Text className="text-white">Close</Text>
                </Pressable>
              </View>
            ) : (
              <ScrollView
                contentContainerStyle={{ padding: 16, paddingBottom: 28 }}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
              >
                {success && (
                  <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-emerald-500/20 p-3">
                    <MaterialIcons name="check-circle" size={20} color="#34d399" />
                    <Text className="text-sm text-emerald-300">
                      Payment successful!
                    </Text>
                  </View>
                )}

                {error && (
                  <View className="mb-4 flex-row items-center gap-2 rounded-xl bg-red-500/20 p-3">
                    <MaterialIcons name="error-outline" size={20} color="#f87171" />
                    <Text className="flex-1 text-sm text-red-300">{error}</Text>
                  </View>
                )}

                <View className="mb-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-3 text-sm font-semibold text-white">
                    Order Details
                  </Text>
                  <View className="gap-2">
                    <Row
                      label="Customer"
                      value={
                        order?.customer?.name ||
                        `Customer #${order?.customerId}`
                      }
                    />
                    <Row
                      label="Vehicle"
                      value={
                        order?.vehicle
                          ? `${order.vehicle.brand} ${order.vehicle.model}`
                          : `Vehicle #${order?.vehicleId}`
                      }
                    />
                    <Row
                      label="Staff"
                      value={
                        order?.staff?.name || `Staff #${order?.staffId}`
                      }
                    />
                  </View>
                </View>

                <View className="mb-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-3 text-sm font-semibold text-white">
                    Services
                  </Text>
                  {(order?.order_items || []).map((item: any) => (
                    <View
                      key={item.id}
                      className="mb-2 flex-row items-center justify-between border-b border-slate-800 pb-2 last:mb-0 last:border-0 last:pb-0"
                    >
                      <View className="flex-1 pr-2">
                        <Text className="text-sm text-white">
                          {item.service?.name || `Service #${item.serviceId}`}
                        </Text>
                        <Text className="text-xs text-slate-500">
                          {item.duration} min · qty {item.qty}
                        </Text>
                      </View>
                      <Text className="text-sm font-medium text-white">
                        {formatCurrency(item.subtotal)}
                      </Text>
                    </View>
                  ))}
                </View>

                <View className="mb-4 rounded-xl border border-slate-800 bg-slate-950 p-4">
                  <View className="mb-1 flex-row justify-between">
                    <Text className="text-sm text-slate-400">Subtotal</Text>
                    <Text className="text-sm text-white">
                      {formatCurrency(total)}
                    </Text>
                  </View>
                  <View className="mb-3 flex-row justify-between border-t border-slate-800 pt-2">
                    <Text className="text-base font-bold text-white">TOTAL</Text>
                    <Text className="text-base font-bold text-teal-400">
                      {formatCurrency(total)}
                    </Text>
                  </View>

                  <Text className="mb-2 text-sm text-slate-400">
                    Payment Method
                  </Text>
                  <View className="mb-4 flex-row flex-wrap" style={{ gap: 8 }}>
                    {METHODS.map((method) => {
                      const active = paymentMethod === method;
                      return (
                        <Pressable
                          key={method}
                          onPress={() => setPaymentMethod(method)}
                          className={`rounded-xl px-3 py-2 ${
                            active
                              ? "bg-teal-600"
                              : "border border-slate-700 bg-slate-900"
                          }`}
                        >
                          <Text
                            className={`text-sm font-medium ${
                              active ? "text-white" : "text-slate-300"
                            }`}
                          >
                            {method}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <Text className="mb-1.5 text-sm text-slate-400">
                    Amount Received
                  </Text>
                  <TextInput
                    className="mb-3 rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white"
                    placeholder="0.00"
                    placeholderTextColor="#64748b"
                    keyboardType="decimal-pad"
                    value={amountReceived}
                    onChangeText={setAmountReceived}
                  />

                  <View className="mb-3 flex-row items-center justify-between">
                    <Text className="text-sm text-slate-400">Change</Text>
                    <Text
                      className={`text-lg font-bold ${
                        change >= 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {formatCurrency(change >= 0 ? change : 0)}
                    </Text>
                  </View>

                  <Text className="mb-1.5 text-sm text-slate-400">
                    Notes (optional)
                  </Text>
                  <TextInput
                    className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-3 text-white"
                    placeholder="Add payment notes..."
                    placeholderTextColor="#64748b"
                    value={notes}
                    onChangeText={setNotes}
                  />
                </View>

                <Pressable
                  onPress={handleSubmit}
                  disabled={submitting || success}
                  className={`mb-2 items-center rounded-xl py-3.5 ${
                    submitting || success
                      ? "bg-indigo-500/50"
                      : "bg-indigo-500"
                  }`}
                >
                  {submitting ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text className="font-semibold text-white">
                      Mark as Paid
                    </Text>
                  )}
                </Pressable>

                <Pressable
                  onPress={onClose}
                  className="items-center rounded-xl border border-slate-700 py-3"
                >
                  <Text className="font-medium text-slate-300">Cancel</Text>
                </Pressable>
              </ScrollView>
              
            )}
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-2">
      <Text className="text-xs text-slate-500">{label}</Text>
      <Text className="flex-1 text-right text-sm text-white">{value}</Text>
    </View>
  );
}