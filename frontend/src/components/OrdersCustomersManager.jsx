import React, { useState, useEffect, useMemo } from "react";
import api from "../api/axiosInstance";
import WhatsAppBroadcastModal from "./WhatsAppBroadcastModal";

const STATUS_OPTIONS = [
  { value: "pending", label: "Pending", bg: "bg-[#fef9c3]", text: "text-[#854d0e]", border: "border-[#fde047]" },
  { value: "confirmed", label: "Confirmed", bg: "bg-[#dbeafe]", text: "text-[#1e40af]", border: "border-[#93c5fd]" },
  { value: "delivered", label: "Delivered", bg: "bg-[#dcfce7]", text: "text-[#166534]", border: "border-[#86efac]" },
  { value: "cancelled", label: "Cancelled", bg: "bg-[#fee2e2]", text: "text-[#991b1b]", border: "border-[#fca5a5]" },
];

const getStatusStyle = (status) =>
  STATUS_OPTIONS.find((s) => s.value === status) || STATUS_OPTIONS[0];

const money = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDateTime = (iso) => {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return String(iso);
    return d.toLocaleString("en-IN", {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return String(iso);
  }
};

const normalizePhoneForWa = (phone) => {
  const digits = String(phone || "").replace(/[^0-9]/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
};

const buildCustomerWaLink = (name, phone, order) => {
  const waNum = normalizePhoneForWa(phone);
  if (!waNum) return "#";
  const text = order
    ? `Hello ${name || "Customer"}, thank you for ordering from Navale Fruits & Vegetables! Your order #${order.id} (${money(
        order.subtotal
      )}) has been received. We will deliver it soon!`
    : `Hello ${name || "Customer"}, greetings from Navale Fruits & Vegetables, Ulwe! Fresh stock has arrived today.`;
  return `https://wa.me/${waNum}?text=${encodeURIComponent(text)}`;
};

const escapeCsv = (val) => {
  const str = String(val ?? "").replace(/"/g, '""');
  return `"${str}"`;
};

export default function OrdersCustomersManager({ showToast }) {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [activeSubTab, setActiveSubTab] = useState("orders"); // 'orders' | 'customers'
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [isBroadcastOpen, setIsBroadcastOpen] = useState(false);
  const PAGE_SIZE = 20;
  const [currentPage, setCurrentPage] = useState(1);

  const fetchOrdersData = async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const { data } = await api.get("/api/orders");
      setOrders(Array.isArray(data?.orders) ? data.orders : []);
      setCustomers(Array.isArray(data?.customers) ? data.customers : []);
    } catch (err) {
      const msg = err.normalizedMessage || err.message || "Failed to load orders";
      setErrorMsg(msg);
      showToast("Could not load orders: " + msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrdersData();
  }, []);

  const handleStatusChange = async (order, nextStatus) => {
    setUpdatingId(order.id);
    const prevOrders = orders;
    setOrders((list) =>
      list.map((o) => (o.id === order.id ? { ...o, status: nextStatus } : o))
    );
    try {
      await api.post(`/api/orders/${order.id}/status`, { status: nextStatus });
      showToast(`Order #${order.id} marked as ${nextStatus}`);
      // Refresh aggregated customer totals quietly
      const { data } = await api.get("/api/orders");
      if (Array.isArray(data?.orders)) setOrders(data.orders);
      if (Array.isArray(data?.customers)) setCustomers(data.customers);
    } catch (err) {
      setOrders(prevOrders);
      showToast(err.normalizedMessage || err.message || "Failed to update status");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteOrder = async (order) => {
    if (
      !window.confirm(
        `Delete order #${order.id} from ${order.customer_name || "Customer"}?`
      )
    ) {
      return;
    }
    try {
      await api.delete(`/api/orders/${order.id}`);
      showToast(`Deleted order #${order.id}`);
      fetchOrdersData();
    } catch (err) {
      showToast(err.normalizedMessage || err.message || "Failed to delete order");
    }
  };

  const stats = useMemo(() => {
    const totalOrders = orders.length;
    const pendingCount = orders.filter((o) => o.status === "pending").length;
    const deliveredCount = orders.filter((o) => o.status === "delivered").length;
    const totalRevenue = orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + Number(o.subtotal || 0), 0);
    const repeatCount = customers.filter(
      (c) => Number(c.total_orders || 0) >= 2
    ).length;
    return {
      totalOrders,
      pendingCount,
      deliveredCount,
      totalRevenue,
      uniqueCustomers: customers.length,
      repeatCount,
    };
  }, [orders, customers]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      const matchesStatus = statusFilter === "all" || ord.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      const itemsText = (ord.items || [])
        .map((i) => `${i.name} ${i.unit}`)
        .join(" ");
      return [
        `#${ord.id}`,
        ord.customer_name,
        ord.customer_phone,
        ord.customer_address,
        ord.order_note,
        ord.status,
        itemsText,
      ]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [orders, statusFilter, searchQuery]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter((c) =>
      [c.customer_name, c.customer_phone, c.customer_address]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [customers, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeSubTab, searchQuery, statusFilter]);

  const activeTotal =
    activeSubTab === "orders" ? filteredOrders.length : filteredCustomers.length;
  const totalPages = Math.max(1, Math.ceil(activeTotal / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, activeTotal);

  const paginatedOrders = useMemo(
    () => filteredOrders.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredOrders, startIndex]
  );

  const paginatedCustomers = useMemo(
    () => filteredCustomers.slice(startIndex, startIndex + PAGE_SIZE),
    [filteredCustomers, startIndex]
  );

  const pageNumbers = useMemo(() => {
    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      if (
        i === 1 ||
        i === totalPages ||
        (i >= safePage - 1 && i <= safePage + 1)
      ) {
        pages.push(i);
      } else if (pages[pages.length - 1] !== "...") {
        pages.push("...");
      }
    }
    return pages;
  }, [totalPages, safePage]);

  const handleExportCsv = () => {
    let headers = [];
    let rows = [];
    let filename = "";

    if (activeSubTab === "customers") {
      headers = [
        "Customer Name",
        "Mobile Number",
        "Delivery Address",
        "Total Orders",
        "Delivered Orders",
        "Total Order Value (INR)",
        "Last Ordered At",
      ];
      rows = filteredCustomers.map((c) => [
        c.customer_name,
        c.customer_phone,
        c.customer_address,
        c.total_orders,
        c.delivered_orders,
        c.total_spent,
        formatDateTime(c.last_order_at),
      ]);
      filename = `navale-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      headers = [
        "Order ID",
        "Type",
        "Placed At",
        "Delivery Date",
        "Delivery Slot",
        "Customer Name",
        "Mobile Number",
        "Address",
        "Order Note",
        "Items",
        "Total Qty",
        "Subtotal (INR)",
        "Status",
      ];
      rows = filteredOrders.map((o) => [
        o.id,
        o.order_type === "preorder" ? "Pre-Order" : "Normal",
        formatDateTime(o.created_at),
        o.delivery_date || "",
        o.delivery_slot || "",
        o.customer_name,
        o.customer_phone,
        o.customer_address,
        o.order_note,
        (o.items || [])
          .map((i) => `${i.name}${i.unit ? ` (${i.unit})` : ""} x${i.qty}`)
          .join("; "),
        o.total_items,
        o.subtotal,
        o.status,
      ]);
      filename = `navale-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    }

    const csvContent =
      [headers.map(escapeCsv).join(",")]
        .concat(rows.map((r) => r.map(escapeCsv).join(",")))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`Exported ${rows.length} rows to ${filename}`);
  };

  return (
    <div className="space-y-3">
      {/* Compact KPI Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2">
        <div className="bg-white rounded-xl p-2.5 border border-[#e5e7eb] flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#6b7280] uppercase tracking-wider block truncate">
              Total Orders
            </span>
            <p className="text-lg font-extrabold text-[#1f2937] m-0">
              {stats.totalOrders}
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#fff1f2] text-[#e23744] grid place-items-center text-sm shrink-0">
            🛒
          </div>
        </div>

        <div className="bg-white rounded-xl p-2.5 border border-[#e5e7eb] flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#6b7280] uppercase tracking-wider block truncate">
              Buying Users
            </span>
            <p className="text-lg font-extrabold text-[#e23744] m-0">
              {stats.uniqueCustomers}
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#fff1f2] text-[#e23744] grid place-items-center text-sm shrink-0">
            👥
          </div>
        </div>

        <div className="bg-white rounded-xl p-2.5 border border-[#e5e7eb] flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#6b7280] uppercase tracking-wider block truncate">
              Pending
            </span>
            <p className="text-lg font-extrabold text-[#b45309] m-0">
              {stats.pendingCount}
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#fef9c3] text-[#854d0e] grid place-items-center text-sm shrink-0">
            ⏳
          </div>
        </div>

        <div className="bg-white rounded-xl p-2.5 border border-[#e5e7eb] flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#6b7280] uppercase tracking-wider block truncate">
              Delivered
            </span>
            <p className="text-lg font-extrabold text-[#1b8e3e] m-0">
              {stats.deliveredCount}
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#dcfce7] text-[#1b8e3e] grid place-items-center text-sm font-bold shrink-0">
            ✓
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 bg-white rounded-xl p-2.5 border border-[#e5e7eb] flex items-center justify-between">
          <div className="min-w-0">
            <span className="text-[9.5px] font-extrabold text-[#6b7280] uppercase tracking-wider block truncate">
              Order Value
            </span>
            <p className="text-lg font-extrabold text-[#1b8e3e] m-0">
              {money(stats.totalRevenue)}
            </p>
          </div>
          <div className="w-8 h-8 rounded-lg bg-[#dcfce7] text-[#1b8e3e] grid place-items-center text-sm font-extrabold shrink-0">
            ₹
          </div>
        </div>
      </div>

      {/* Main Panel */}
      <div className="bg-white rounded-2xl border border-[#e5e7eb] p-2.5 sm:p-3.5">
        {/* Toolbar: Sub-tabs + Search + Actions */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveSubTab("orders")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                activeSubTab === "orders"
                  ? "bg-[#e23744] text-white border-[#e23744]"
                  : "bg-[#f9fafb] text-[#374151] border-[#e5e7eb] hover:border-[#e23744]"
              }`}
            >
              🛒 All Orders ({orders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab("customers")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border cursor-pointer transition ${
                activeSubTab === "customers"
                  ? "bg-[#e23744] text-white border-[#e23744]"
                  : "bg-[#f9fafb] text-[#374151] border-[#e5e7eb] hover:border-[#e23744]"
              }`}
            >
              👥 Buying Customers ({customers.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              placeholder={
                activeSubTab === "orders"
                  ? "Search name, mobile, address, product..."
                  : "Search customer name, mobile, address..."
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 sm:w-64 px-3 py-1.5 text-xs border border-[#d1d5db] rounded-full bg-[#f9fafb] focus:outline-none focus:border-[#e23744]"
            />
            <button
              type="button"
              onClick={() => setIsBroadcastOpen(true)}
              disabled={customers.length === 0}
              className="px-3.5 py-1.5 rounded-full bg-[#1b8e3e] hover:bg-[#15803d] text-white text-xs font-extrabold border-0 cursor-pointer transition disabled:opacity-40"
              title="Send morning or offer WhatsApp broadcast to repeat & buying customers"
            >
              📣 Broadcast{" "}
              {stats.repeatCount > 0
                ? `(${stats.repeatCount} Repeat)`
                : `(${customers.length})`}
            </button>
            <button
              type="button"
              onClick={fetchOrdersData}
              className="px-3 py-1.5 rounded-full bg-[#f3f4f6] hover:bg-[#e5e7eb] text-[#1f2937] text-xs font-bold border-0 cursor-pointer"
            >
              ↻ Refresh
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={
                activeSubTab === "orders"
                  ? filteredOrders.length === 0
                  : filteredCustomers.length === 0
              }
              className="px-3 py-1.5 rounded-full bg-[#1f2937] hover:bg-[#111827] text-white text-xs font-bold border-0 cursor-pointer disabled:opacity-40"
            >
              ⬇ Export CSV
            </button>
          </div>
        </div>

        {/* Status Filter Pills (Orders sub-tab only) — commented out per request
        {activeSubTab === "orders" && (
          <div className="flex flex-wrap items-center gap-1.5 mb-4 pb-3 border-b border-[#f3f4f6]">
            {[
              { value: "all", label: `All (${orders.length})` },
              ...STATUS_OPTIONS.map((s) => ({
                value: s.value,
                label: `${s.label} (${
                  orders.filter((o) => o.status === s.value).length
                })`,
              })),
            ].map((pill) => (
              <button
                key={pill.value}
                type="button"
                onClick={() => setStatusFilter(pill.value)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer transition ${
                  statusFilter === pill.value
                    ? "bg-[#1f2937] text-white border-[#1f2937]"
                    : "bg-white text-[#4b5563] border-[#e5e7eb] hover:border-[#1f2937]"
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        )}
        */}

        {/* Content Body */}
        {loading ? (
          <div className="py-12 text-center text-xs text-[#6b7280]">
            Loading customer orders from database...
          </div>
        ) : errorMsg ? (
          <div className="py-8 px-4 text-center rounded-2xl bg-[#fff1f2] border border-[#fecdd3]">
            <div className="text-2xl mb-1.5">⚠️</div>
            <h3 className="text-sm font-extrabold text-[#9f1239] m-0">
              Could not reach Orders API
            </h3>
            <p className="text-xs text-[#be123c] mt-1 mb-3 max-w-md mx-auto">
              {errorMsg}. If you recently deployed, make sure your backend server has pulled the latest code and restarted (`pm2 restart all`).
            </p>
            <button
              type="button"
              onClick={fetchOrdersData}
              className="px-4 py-1.5 rounded-full bg-[#e23744] text-white text-xs font-extrabold border-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : activeSubTab === "orders" ? (
          filteredOrders.length === 0 ? (
            <div className="py-12 px-4 text-center rounded-2xl bg-[#f9fafb] border border-dashed border-[#d1d5db]">
              <div className="text-3xl mb-2">🛍️</div>
              <h3 className="text-sm font-extrabold text-[#1f2937] mb-1">
                {orders.length === 0
                  ? "No Customer Orders Recorded Yet"
                  : "No Orders Match Your Filter"}
              </h3>
              <p className="text-xs text-[#6b7280] max-w-md mx-auto m-0">
                {orders.length === 0
                  ? "As soon as a shopper enters their delivery details and clicks “Send order on WhatsApp”, their name, mobile, address, and ordered products will automatically appear here."
                  : "Try clearing the search query or switching the status filter."}
              </p>
            </div>
          ) : (
            <>
              {/* Compact Desktop Orders Table */}
              <div className="hidden lg:block overflow-x-auto rounded-xl border border-[#e5e7eb]">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#e5e7eb] text-[10px] uppercase tracking-wider text-[#6b7280] bg-[#f9fafb]">
                      <th className="py-1.5 px-2.5 font-extrabold">Order</th>
                      <th className="py-1.5 px-2.5 font-extrabold">Customer</th>
                      <th className="py-1.5 px-2.5 font-extrabold">Delivery Address</th>
                      <th className="py-1.5 px-2.5 font-extrabold">Items</th>
                      <th className="py-1.5 px-2.5 font-extrabold">Amount</th>
                      <th className="py-1.5 px-2.5 font-extrabold">Status</th>
                      <th className="py-1.5 px-2.5 font-extrabold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#f3f4f6] text-[11px]">
                    {paginatedOrders.map((ord) => {
                      const st = getStatusStyle(ord.status);
                      return (
                        <tr
                          key={ord.id}
                          className="hover:bg-[#fafafa] transition align-middle"
                        >
                          <td className="py-1.5 px-2.5 whitespace-nowrap">
                            <div className="flex items-center gap-1">
                              <span className="font-extrabold text-[#1f2937] leading-tight">
                                #{ord.id}
                              </span>
                              {ord.order_type === "preorder" && (
                                <span className="px-1.5 py-0.5 rounded bg-[#1f2937] text-[#fde047] text-[9px] font-extrabold leading-none">
                                  PRE-ORDER
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-[#6b7280] leading-tight block">
                              {formatDateTime(ord.created_at)}
                            </span>
                            {(ord.delivery_date || ord.delivery_slot) && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-[#dcfce7] text-[#166534] text-[9.5px] font-extrabold leading-none">
                                🕒 {ord.delivery_date ? `${ord.delivery_date} · ` : ""}
                                {ord.delivery_slot || ""}
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-2.5 whitespace-nowrap">
                            <div className="font-extrabold text-[#1f2937] leading-tight">
                              {ord.customer_name || "Customer"}
                            </div>
                            <a
                              href={`tel:${ord.customer_phone}`}
                              className="text-[10.5px] font-bold text-[#e23744] hover:underline leading-tight block"
                            >
                              {ord.customer_phone || "—"}
                            </a>
                          </td>
                          <td className="py-1.5 px-2.5 max-w-[210px]">
                            <p className="m-0 text-[11px] text-[#374151] leading-tight line-clamp-2" title={ord.customer_address || ""}>
                              {ord.customer_address || "—"}
                            </p>
                            {ord.order_note && (
                              <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-[#fef9c3] text-[#854d0e] text-[9.5px] font-bold">
                                Note: {ord.order_note}
                              </span>
                            )}
                          </td>
                          <td className="py-1.5 px-2.5 max-w-[260px]">
                            <div className="flex flex-wrap gap-1">
                              {(ord.items || []).map((item, idx) => (
                                <span
                                  key={`${ord.id}-${idx}`}
                                  className="px-1.5 py-0.5 rounded bg-[#f3f4f6] text-[#1f2937] text-[10px] font-bold leading-none"
                                >
                                  {item.name}
                                  {item.unit ? ` (${item.unit})` : ""} ×{item.qty}
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-1.5 px-2.5 whitespace-nowrap">
                            <span className="inline-block px-1.5 py-0.5 rounded bg-[#1b8e3e] text-white font-extrabold text-[11px] leading-none">
                              {money(ord.subtotal)}
                            </span>
                            <span className="block text-[9.5px] text-[#6b7280] mt-0.5 leading-none">
                              {ord.total_items} item{ord.total_items === 1 ? "" : "s"} · COD
                            </span>
                          </td>
                          <td className="py-1.5 px-2.5 whitespace-nowrap">
                            <select
                              value={ord.status}
                              disabled={updatingId === ord.id}
                              onChange={(e) =>
                                handleStatusChange(ord, e.target.value)
                              }
                              className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold border cursor-pointer focus:outline-none ${st.bg} ${st.text} ${st.border}`}
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-1.5 px-2.5 whitespace-nowrap text-right">
                            <div className="inline-flex items-center gap-1">
                              {ord.customer_phone && (
                                <a
                                  href={buildCustomerWaLink(
                                    ord.customer_name,
                                    ord.customer_phone,
                                    ord
                                  )}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="px-2 py-0.5 rounded-md bg-[#dcfce7] hover:bg-[#1b8e3e] text-[#166534] hover:text-white text-[10.5px] font-extrabold transition"
                                  title="Reply on WhatsApp"
                                >
                                  💬 WA
                                </a>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteOrder(ord)}
                                className="px-1.5 py-0.5 rounded-md bg-[#fee2e2] hover:bg-[#e23744] text-[#b91c1c] hover:text-white text-[10.5px] font-extrabold border-0 cursor-pointer transition"
                                title="Delete Order"
                              >
                                🗑
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Compact Mobile / Tablet Order Cards */}
              <div className="lg:hidden space-y-2">
                {paginatedOrders.map((ord) => {
                  const st = getStatusStyle(ord.status);
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-[#e5e7eb] p-2.5 bg-white space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-[#1f2937]">
                              #{ord.id} · {ord.customer_name || "Customer"}
                            </span>
                            {ord.order_type === "preorder" && (
                              <span className="px-1.5 py-0.5 rounded bg-[#1f2937] text-[#fde047] text-[9px] font-extrabold">
                                PRE-ORDER
                              </span>
                            )}
                          </div>
                          <span className="text-[10.5px] text-[#6b7280] block">
                            {formatDateTime(ord.created_at)}
                          </span>
                          {(ord.delivery_date || ord.delivery_slot) && (
                            <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#dcfce7] text-[#166534] text-[10px] font-extrabold">
                              🕒 Slot: {ord.delivery_date ? `${ord.delivery_date} · ` : ""}
                              {ord.delivery_slot || ""}
                            </span>
                          )}
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-[#1b8e3e] text-white text-xs font-extrabold shrink-0">
                          {money(ord.subtotal)}
                        </span>
                      </div>

                      <div className="text-[11.5px] text-[#374151] space-y-1">
                        <div>
                          <strong>Mobile:</strong>{" "}
                          <a
                            href={`tel:${ord.customer_phone}`}
                            className="font-bold text-[#e23744]"
                          >
                            {ord.customer_phone || "—"}
                          </a>
                        </div>
                        <div>
                          <strong>Address:</strong> {ord.customer_address || "—"}
                        </div>
                        {ord.order_note && (
                          <div className="text-[#854d0e] bg-[#fef9c3] px-2 py-1 rounded text-[10.5px] font-bold">
                            Note: {ord.order_note}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1 pt-1">
                        {(ord.items || []).map((item, idx) => (
                          <span
                            key={`${ord.id}-m-${idx}`}
                            className="px-2 py-0.5 rounded bg-[#f3f4f6] text-[#1f2937] text-[10.5px] font-bold"
                          >
                            {item.name}
                            {item.unit ? ` (${item.unit})` : ""} × {item.qty}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#f3f4f6]">
                        <select
                          value={ord.status}
                          disabled={updatingId === ord.id}
                          onChange={(e) =>
                            handleStatusChange(ord, e.target.value)
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border cursor-pointer ${st.bg} ${st.text} ${st.border}`}
                        >
                          {STATUS_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>

                        <div className="flex items-center gap-1.5">
                          {ord.customer_phone && (
                            <>
                              <a
                                href={`tel:${ord.customer_phone}`}
                                className="px-2.5 py-1 rounded-lg bg-[#f3f4f6] text-[#1f2937] text-[11px] font-extrabold"
                              >
                                📞 Call
                              </a>
                              <a
                                href={buildCustomerWaLink(
                                  ord.customer_name,
                                  ord.customer_phone,
                                  ord
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2.5 py-1 rounded-lg bg-[#dcfce7] text-[#166534] text-[11px] font-extrabold"
                              >
                                💬 WA
                              </a>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(ord)}
                            className="px-2 py-1 rounded-lg bg-[#fee2e2] text-[#b91c1c] text-[11px] font-extrabold border-0 cursor-pointer"
                          >
                            🗑
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )
        ) : filteredCustomers.length === 0 ? (
          <div className="py-12 px-4 text-center rounded-2xl bg-[#f9fafb] border border-dashed border-[#d1d5db]">
            <div className="text-3xl mb-2">👥</div>
            <h3 className="text-sm font-extrabold text-[#1f2937] mb-1">
              {customers.length === 0
                ? "No Buying Customers Yet"
                : "No Customers Match Your Search"}
            </h3>
            <p className="text-xs text-[#6b7280] max-w-md mx-auto m-0">
              Every customer who places an order on your website is automatically saved here with their mobile number, delivery address, total orders, and spend.
            </p>
          </div>
        ) : (
          <>
            {/* Compact Desktop Customers Directory */}
            <div className="hidden lg:block overflow-x-auto rounded-xl border border-[#e5e7eb]">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e5e7eb] text-[10px] uppercase tracking-wider text-[#6b7280] bg-[#f9fafb]">
                    <th className="py-1.5 px-2.5 font-extrabold">Customer</th>
                    <th className="py-1.5 px-2.5 font-extrabold">Mobile</th>
                    <th className="py-1.5 px-2.5 font-extrabold">Delivery Address</th>
                    <th className="py-1.5 px-2.5 font-extrabold">Orders</th>
                    <th className="py-1.5 px-2.5 font-extrabold">Total Value</th>
                    <th className="py-1.5 px-2.5 font-extrabold">Last Order</th>
                    <th className="py-1.5 px-2.5 font-extrabold text-right">Contact</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f3f4f6] text-[11px]">
                  {paginatedCustomers.map((c) => (
                    <tr key={c.phone_key} className="hover:bg-[#fafafa] align-middle">
                      <td className="py-1.5 px-2.5 font-extrabold text-[#1f2937] whitespace-nowrap">
                        {c.customer_name || "Customer"}
                        {c.total_orders >= 2 && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#fff1f2] text-[#e23744] text-[9px] font-extrabold">
                            Repeat
                          </span>
                        )}
                      </td>
                      <td className="py-1.5 px-2.5 whitespace-nowrap">
                        <a
                          href={`tel:${c.customer_phone}`}
                          className="font-bold text-[#e23744] hover:underline"
                        >
                          {c.customer_phone || "—"}
                        </a>
                      </td>
                      <td className="py-1.5 px-2.5 max-w-[260px] text-[11px] text-[#374151] leading-tight">
                        <span className="line-clamp-2" title={c.customer_address || ""}>
                          {c.customer_address || "—"}
                        </span>
                      </td>
                      <td className="py-1.5 px-2.5 whitespace-nowrap">
                        <span className="font-extrabold text-[#1f2937]">
                          {c.total_orders}
                        </span>
                        <span className="ml-1 text-[10px] text-[#1b8e3e] font-bold">
                          ({c.delivered_orders} del.)
                        </span>
                      </td>
                      <td className="py-1.5 px-2.5 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-[#1b8e3e] text-white font-extrabold text-[11px] leading-none">
                          {money(c.total_spent)}
                        </span>
                      </td>
                      <td className="py-1.5 px-2.5 whitespace-nowrap text-[10.5px] text-[#6b7280]">
                        {formatDateTime(c.last_order_at)}
                      </td>
                      <td className="py-1.5 px-2.5 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          {c.customer_phone && (
                            <>
                              <a
                                href={`tel:${c.customer_phone}`}
                                className="px-2 py-0.5 rounded-md bg-[#f3f4f6] hover:bg-[#1f2937] text-[#1f2937] hover:text-white text-[10.5px] font-extrabold transition"
                              >
                                📞 Call
                              </a>
                              <a
                                href={buildCustomerWaLink(
                                  c.customer_name,
                                  c.customer_phone
                                )}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="px-2 py-0.5 rounded-md bg-[#dcfce7] hover:bg-[#1b8e3e] text-[#166534] hover:text-white text-[10.5px] font-extrabold transition"
                              >
                                💬 WA
                              </a>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Compact Mobile Customers Cards */}
            <div className="lg:hidden space-y-2">
              {paginatedCustomers.map((c) => (
                <div
                  key={c.phone_key}
                  className="rounded-xl border border-[#e5e7eb] p-2.5 bg-white space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-xs text-[#1f2937]">
                        {c.customer_name || "Customer"}
                        {c.total_orders >= 2 && (
                          <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#fff1f2] text-[#e23744] text-[9px] font-extrabold">
                            Repeat
                          </span>
                        )}
                      </div>
                      <a
                        href={`tel:${c.customer_phone}`}
                        className="text-[11px] font-bold text-[#e23744]"
                      >
                        {c.customer_phone || "—"}
                      </a>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-[#1b8e3e] text-white text-xs font-extrabold">
                      {money(c.total_spent)}
                    </span>
                  </div>

                  <p className="m-0 text-[11px] text-[#4b5563]">
                    {c.customer_address || "—"}
                  </p>

                  <div className="flex items-center justify-between pt-2 border-t border-[#f3f4f6] text-[11px]">
                    <span className="text-[#6b7280] font-bold">
                      {c.total_orders} order{c.total_orders === 1 ? "" : "s"} ·{" "}
                      {formatDateTime(c.last_order_at)}
                    </span>
                    {c.customer_phone && (
                      <div className="flex items-center gap-1.5">
                        <a
                          href={`tel:${c.customer_phone}`}
                          className="px-2.5 py-1 rounded-lg bg-[#f3f4f6] text-[#1f2937] font-extrabold"
                        >
                          📞 Call
                        </a>
                        <a
                          href={buildCustomerWaLink(
                            c.customer_name,
                            c.customer_phone
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1 rounded-lg bg-[#dcfce7] text-[#166534] font-extrabold"
                        >
                          💬 WA
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Compact Pagination Footer (20 per page) */}
        {!loading && !errorMsg && activeTotal > 0 && (
          <div className="mt-3 pt-2.5 border-t border-[#f3f4f6] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-[#6b7280] font-semibold">
              Showing{" "}
              <strong className="text-[#1f2937]">
                {startIndex + 1}–{endIndex}
              </strong>{" "}
              of <strong className="text-[#1f2937]">{activeTotal}</strong>{" "}
              {activeSubTab === "orders" ? "orders" : "customers"} ·{" "}
              <span className="text-[#6b7280]">{PAGE_SIZE} / page</span>
            </span>

            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-[#e5e7eb] bg-white hover:bg-[#f3f4f6] text-[#1f2937] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                ← Prev
              </button>

              {pageNumbers.map((num, idx) =>
                num === "..." ? (
                  <span
                    key={`ellipsis-${idx}`}
                    className="px-1.5 text-[#9ca3af] font-bold"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setCurrentPage(num)}
                    className={`min-w-[28px] px-2 py-1 rounded-lg border font-extrabold cursor-pointer transition ${
                      safePage === num
                        ? "bg-[#e23744] text-white border-[#e23744]"
                        : "bg-white text-[#374151] border-[#e5e7eb] hover:border-[#1f2937]"
                    }`}
                  >
                    {num}
                  </button>
                )
              )}

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-[#e5e7eb] bg-white hover:bg-[#f3f4f6] text-[#1f2937] font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* WhatsApp Broadcast Helper Modal */}
      <WhatsAppBroadcastModal
        isOpen={isBroadcastOpen}
        onClose={() => setIsBroadcastOpen(false)}
        customers={customers}
        showToast={showToast}
      />
    </div>
  );
}
