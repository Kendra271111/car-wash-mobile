import React, { useEffect, useState, useMemo } from "react";
import {
  View,
  Text,
  Modal,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Dimensions,
} from "react-native";
import { MaterialIcons } from "@expo/vector-icons";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import orderController from "@/controllers/orderController";
import { BlurView } from "expo-blur";

const { height } = Dimensions.get("window");

const statusColors: Record<string, string> = {
  PENDING: "bg-amber-500",
  PROCESSING: "bg-blue-500",
  COMPLETED: "bg-emerald-500",
  CANCELLED: "bg-red-500",
};

const statusLabels: Record<string, string> = {
  PENDING: "Waiting",
  PROCESSING: "In Progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const formatDate = (dateString?: string) => {
  if (!dateString) return "-";
  return new Date(dateString).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

type Props = {
  visible: boolean;
  orderId: string | number | null;
  onClose: () => void;
  onCompleted?: () => void;
};

export default function ViewOrderModal({
  visible,
  orderId,
  onClose,
  onCompleted,
}: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<any>(null);
  const [completing, setCompleting] = useState(false);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
  if (!visible || !orderId) return;

  let cancelled = false;

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await orderController.fetchOrderById(orderId);
      console.log("ViewOrder data:", data); // ← important
      if (!cancelled) setOrder(data);
    } catch (err: any) {
      console.log("ViewOrder error:", err);
      if (!cancelled) {
        setError(err?.response?.data?.message || err?.message || "Failed to load order.");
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

  const payment =
    order?.payements && order.payements.length > 0
      ? order.payements[0]
      : null;
  const status = order?.status || "PENDING";

  const totalAmount = useMemo(() => {
    return (order?.order_items || []).reduce(
      (sum: number, item: any) => sum + Number(item.subtotal || 0),
      0
    );
  }, [order]);

  const handleMarkAsCompleted = async () => {
    if (!orderId) return;
    setCompleting(true);
    setError(null);
    try {
      await orderController.updateOrderStatus(orderId, "COMPLETED");
      setOrder((prev: any) =>
        prev ? { ...prev, status: "COMPLETED" } : prev
      );
      onCompleted?.();
    } catch (err: any) {
      setError(err?.message || "Failed to mark order as completed.");
    } finally {
      setCompleting(false);
    }
  };

  const handlePrint = async () => {
    if (!order || printing) return;
    setPrinting(true);
    try {
      const itemsHtml = (order.order_items || [])
        .map(
          (item: any) => `
          <tr>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb">${item.service?.name || `Service #${item.serviceId}`}</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center">${item.qty}</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center">${item.duration} min</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right">$${Number(item.price).toFixed(2)}</td>
            <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:600">$${Number(item.subtotal).toFixed(2)}</td>
          </tr>
        `
        )
        .join("");

      const html = `
        <html>
          <head>
            <meta charset="utf-8" />
            <style>
              body { font-family: Helvetica, Arial, sans-serif; padding: 32px; color: #1f2937; font-size: 12px; }
              h1 { font-size: 20px; margin: 0; }
              .muted { color: #6b7280; font-size: 11px; }
              .row { display: flex; justify-content: space-between; margin-bottom: 20px; }
              .section { margin-top: 20px; }
              .label { font-size: 10px; font-weight: bold; color: #9ca3af; text-transform: uppercase; margin-bottom: 6px; }
              table { width: 100%; border-collapse: collapse; margin-top: 8px; }
              th { text-align: left; font-size: 10px; color: #6b7280; padding: 8px; border-bottom: 1px solid #e5e7eb; }
              .total { margin-top: 16px; text-align: right; font-size: 16px; font-weight: bold; }
            </style>
          </head>
          <body>
            <div class="row">
              <div>
                <h1>WASHINGTON</h1>
                <p class="muted">Service Ticket</p>
              </div>
              <div style="text-align:right">
                <p style="font-weight:bold;margin:0">Order #${order.id}</p>
                <p class="muted">${formatDate(order.createdAt)}</p>
              </div>
            </div>

            <div class="row">
              <div style="flex:1">
                <p class="label">Customer</p>
                ${
                  order.customer
                    ? `<p style="font-weight:600;margin:0">${order.customer.name}</p>
                       <p class="muted">${order.customer.email || ""}</p>
                       <p class="muted">${order.customer.phone || ""}</p>`
                    : `<p class="muted">Customer #${order.customerId}</p>`
                }
              </div>
              <div style="flex:1">
                <p class="label">Vehicle</p>
                ${
                  order.vehicle
                    ? `<p style="font-weight:600;margin:0">${order.vehicle.brand} ${order.vehicle.model}</p>
                       <p class="muted">${order.vehicle.name || ""}</p>
                       <p class="muted">${order.vehicle.plateNumber || ""}</p>`
                    : `<p class="muted">Vehicle #${order.vehicleId}</p>`
                }
              </div>
            </div>

            <div class="section">
              <p class="label">Service Details</p>
              <table>
                <thead>
                  <tr>
                    <th>Service</th>
                    <th style="text-align:center">Qty</th>
                    <th style="text-align:center">Duration</th>
                    <th style="text-align:right">Price</th>
                    <th style="text-align:right">Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>
              <p class="total">Total: $${totalAmount.toFixed(2)}</p>
            </div>

            <div class="section">
              <p class="label">Status</p>
              <p>${statusLabels[status] || status}</p>
              <p class="label" style="margin-top:12px">Payment</p>
              <p>${payment ? `${payment.status} · ${payment.method || ""}` : "Unpaid"}</p>
            </div>

            ${
              order.note
                ? `<div class="section"><p class="label">Notes</p><p>${order.note}</p></div>`
                : ""
            }

            <div class="section" style="margin-top:32px;border-top:1px solid #e5e7eb;padding-top:12px">
              <p class="muted">Staff: ${order.staff?.name || `Staff #${order.staffId}`}</p>
            </div>
          </body>
        </html>
      `;

      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          dialogTitle: `Order #${order.id}`,
          UTI: "com.adobe.pdf",
        });
      }
    } catch (err) {
      console.error("PDF error:", err);
      setError("Failed to generate PDF.");
    } finally {
      setPrinting(false);
    }
  };

  const isPaid = payment?.status === "PAID";
  const showComplete =
    status === "PENDING" || status === "PROCESSING";
  const showPayment = status !== "COMPLETED" || !isPaid;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View className="flex-1 items-center justify-center">
        <BlurView
          intensity={40}
          tint="dark"
          className="absolute inset-0"
        />
        <Pressable className="absolute inset-0 bg-black/40" onPress={onClose} />

        <View
          className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-800 bg-slate-900"
          style={{ maxHeight: height * 0.88 }}
        >
          <View className="flex-row items-center justify-between border-b border-slate-800 px-4 py-3">
            <View>
              <Text className="text-lg font-bold text-white">
                Order #{orderId}
              </Text>
              <Text className="text-xs text-slate-400">
                {order ? formatDate(order.createdAt) : "Loading..."}
              </Text>
            </View>
            <Pressable onPress={onClose} className="p-1">
              <MaterialIcons name="close" size={24} color="#94a3b8" />
            </Pressable>
          </View>

          {loading ? (
            <View className="items-center py-16">
              <ActivityIndicator size="large" color="#14b8a6" />
            </View>
          ) : error || !order ? (
            <View className="items-center px-6 py-12">
              <MaterialIcons name="error-outline" size={40} color="#f87171" />
              <Text className="mt-3 text-center text-red-300">
                {error || "Order not found."}
              </Text>
              <Pressable
                onPress={onClose}
                className="mt-4 rounded-xl bg-slate-800 px-5 py-2.5"
              >
                <Text className="text-white">Close</Text>
              </Pressable>
            </View>
          ) : (
            <ScrollView
              contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
              showsVerticalScrollIndicator={false}
            >
              <View
                className={`mb-4 self-start rounded-full px-3 py-1 ${
                  statusColors[status] || "bg-slate-600"
                }`}
              >
                <Text className="text-xs font-semibold text-white">
                  {statusLabels[status] || status}
                </Text>
              </View>

              <View className="mb-4 gap-3">
                <View className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Customer
                  </Text>
                  {order.customer ? (
                    <>
                      <Text className="font-medium text-white">
                        {order.customer.name}
                      </Text>
                      <Text className="text-sm text-slate-400">
                        {order.customer.email}
                      </Text>
                      <Text className="text-sm text-slate-400">
                        {order.customer.phone}
                      </Text>
                    </>
                  ) : (
                    <Text className="text-slate-500">
                      Customer #{order.customerId}
                    </Text>
                  )}
                </View>

                <View className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Vehicle
                  </Text>
                  {order.vehicle ? (
                    <>
                      <Text className="font-medium text-white">
                        {order.vehicle.brand} {order.vehicle.model}
                      </Text>
                      <Text className="text-sm text-slate-400">
                        {order.vehicle.name}
                      </Text>
                      <Text className="text-sm text-slate-400">
                        {order.vehicle.plateNumber}
                      </Text>
                    </>
                  ) : (
                    <Text className="text-slate-500">
                      Vehicle #{order.vehicleId}
                    </Text>
                  )}
                </View>

                <View className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Staff
                  </Text>
                  {order.staff ? (
                    <>
                      <Text className="font-medium text-white">
                        {order.staff.name}
                      </Text>
                      <Text className="text-sm text-slate-400">
                        {order.staff.email}
                      </Text>
                    </>
                  ) : (
                    <Text className="text-slate-500">
                      Staff #{order.staffId}
                    </Text>
                  )}
                </View>
              </View>

              <View className="mb-4 rounded-xl border border-slate-800 bg-slate-950 p-3">
                <Text className="mb-3 text-base font-semibold text-white">
                  Order Items
                </Text>
                {(order.order_items || []).length === 0 ? (
                  <Text className="py-4 text-center text-slate-500">
                    No services in this order.
                  </Text>
                ) : (
                  (order.order_items || []).map((item: any) => (
                    <View
                      key={item.id}
                      className="mb-3 border-b border-slate-800 pb-3 last:mb-0 last:border-0 last:pb-0"
                    >
                      <Text className="font-medium text-white">
                        {item.service?.name || `Service #${item.serviceId}`}
                      </Text>
                      <View className="mt-1 flex-row justify-between">
                        <Text className="text-sm text-slate-400">
                          {item.duration} min · qty {item.qty}
                        </Text>
                        <Text className="text-sm font-semibold text-white">
                          ${Number(item.subtotal).toFixed(2)}
                        </Text>
                      </View>
                    </View>
                  ))
                )}
                <View className="mt-2 flex-row justify-between border-t border-slate-800 pt-3">
                  <Text className="font-semibold text-slate-300">Total</Text>
                  <Text className="text-lg font-bold text-teal-400">
                    ${totalAmount.toFixed(2)}
                  </Text>
                </View>
              </View>

              <View className="mb-4 flex-row gap-3">
                <View className="flex-1 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-1 text-xs font-semibold uppercase text-slate-500">
                    Notes
                  </Text>
                  <Text className="text-sm text-slate-300">
                    {order.note || "-"}
                  </Text>
                </View>
                <View className="flex-1 rounded-xl border border-slate-800 bg-slate-950 p-3">
                  <Text className="mb-1 text-xs font-semibold uppercase text-slate-500">
                    Payment
                  </Text>
                  {payment ? (
                    <>
                      <Text className="text-sm font-medium text-white">
                        {payment.status}
                      </Text>
                      <Text className="text-xs text-slate-400">
                        {payment.method}
                      </Text>
                    </>
                  ) : (
                    <Text className="text-sm text-slate-500">
                      No payment recorded.
                    </Text>
                  )}
                </View>
              </View>

              <View className="gap-2">
                {showComplete && (
                  <Pressable
                    onPress={handleMarkAsCompleted}
                    disabled={completing}
                    className={`items-center rounded-xl py-3.5 ${
                      completing ? "bg-indigo-500/50" : "bg-indigo-500"
                    }`}
                  >
                    {completing ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <Text className="font-semibold text-white">
                        Mark as Completed
                      </Text>
                    )}
                  </Pressable>
                )}

                {showPayment && (
                  <Pressable
                    onPress={() => {
                      onClose();
                      // router.push(`/payments/${order.id}`)
                    }}
                    className="items-center rounded-xl bg-pink-500 py-3.5"
                  >
                    <Text className="font-semibold text-white">
                      Go to Payment
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={handlePrint}
                  disabled={printing}
                  className="items-center rounded-xl border border-slate-700 py-3"
                >
                  {printing ? (
                    <ActivityIndicator color="#94a3b8" />
                  ) : (
                    <Text className="font-medium text-slate-300">
                      Print Service Ticket
                    </Text>
                  )}
                </Pressable>
              </View>
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
}