import { useEffect, useState, useCallback } from "react";
import { FiMessageCircle, FiEye, FiX, FiUser, FiMapPin, FiShoppingBag, FiCreditCard } from "react-icons/fi";
import Button from "../../components/common/Button";
import Loader from "../../components/ui/Loader";
import OrderFilterPanel from "./OrderFilterPanel";

const BASE_URL = `${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api`;

const STATUS_BADGES = {
  awaiting_pincode: { label: "Checking pincode", color: "bg-purple-100 text-purple-800" },
  awaiting_name: { label: "Collecting name", color: "bg-orange-100 text-orange-800" },
  awaiting_location: { label: "Asking location", color: "bg-orange-100 text-orange-800" },
  awaiting_address: { label: "Collecting address", color: "bg-orange-100 text-orange-800" },
  awaiting_payment_method: { label: "Awaiting payment choice", color: "bg-yellow-100 text-yellow-800" },
  awaiting_coupon: { label: "Entering coupon", color: "bg-pink-100 text-pink-800" },
  pending: { label: "Payment link sent", color: "bg-blue-100 text-blue-800" },
  paid: { label: "Paid (Online)", color: "bg-green-100 text-green-800" },
  cod_confirmed: { label: "Confirmed (COD)", color: "bg-green-100 text-green-800" },
  undeliverable: { label: "Not deliverable", color: "bg-red-100 text-red-800" },
  expired: { label: "Expired", color: "bg-gray-100 text-gray-800" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-800" }
};

const getStatusBadge = (status) => STATUS_BADGES[status] || { label: status, color: "bg-gray-100 text-gray-800" };

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(amount || 0);

const formatDate = (dateString) =>
  new Date(dateString).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });

// Applied coupon: money off, or for free_quantity coupons the freebie added.
const getCouponBenefit = (order) => {
  if (!order?.couponCode) return null;
  if (order.couponBenefitType === "free_quantity" && order.couponAppliedItems?.length) {
    return order.couponAppliedItems.map((i) => `${i.benefitLabel}${i.name ? ` (${i.name})` : ""}`).join(", ");
  }
  return order.couponDiscount > 0 ? `-₹${order.couponDiscount}` : null;
};

const CouponTag = ({ order }) => {
  if (!order?.couponCode) return null;
  const benefit = getCouponBenefit(order);
  return (
    <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs font-medium bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-200">
      🏷 {order.couponCode}{benefit ? ` · ${benefit}` : ""}
    </span>
  );
};

const PAYMENT_METHOD_LABEL = { paid: "Online", cod_confirmed: "Cash on Delivery" };

const DetailSection = ({ title, icon, children }) => (
  <section className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-sm p-5">
    <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
      {icon}
      {title}
    </h3>
    {children}
  </section>
);

const EMPTY_WA_FILTERS = {
  search: "",
  paymentMethod: "",
  startDate: "",
  endDate: "",
  minAmount: "",
  maxAmount: "",
  pincode: "",
  city: "",
  coupon: "",
  linked: "",
  address: "",
  freeDelivery: "",
  sortBy: "createdAt",
  sortOrder: "desc"
};

const WhatsappOrdersTab = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalOrders, setTotalOrders] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [filters, setFilters] = useState(EMPTY_WA_FILTERS);

  const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('adminToken') || localStorage.getItem('token') || ''}`,
    'Content-Type': 'application/json',
  });

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        ...(statusFilter !== "all" && { status: statusFilter })
      });
      Object.entries(filters).forEach(([key, value]) => {
        if (value !== "" && value != null) params.append(key, String(value).trim());
      });
      const res = await fetch(`${BASE_URL}/admin/whatsapp/orders?${params.toString()}`, { headers: getHeaders() });
      const data = await res.json();
      setOrders(data.orders || []);
      setTotalPages(data.totalPages || 1);
      setTotalOrders(data.total || 0);
    } catch (error) {
      console.error("Error fetching WhatsApp orders:", error);
    } finally {
      setLoading(false);
    }
  }, [currentPage, statusFilter, filters]);

  useEffect(() => {
    // wait for typing to settle before querying
    const t = setTimeout(() => fetchOrders(), 350);
    return () => clearTimeout(t);
  }, [fetchOrders]);

  const statusOptions = [
    { value: "all", label: "All Status" },
    { value: "in_progress", label: "▸ In progress (all steps)" },
    { value: "confirmed", label: "▸ Confirmed (paid + COD)" },
    { value: "dropped", label: "▸ Dropped (cancelled / expired / not deliverable)" },
    { value: "awaiting_pincode", label: "Checking pincode" },
    { value: "awaiting_name", label: "Collecting name" },
    { value: "awaiting_address", label: "Collecting address" },
    { value: "awaiting_location", label: "Asking location" },
    { value: "awaiting_payment_method", label: "Awaiting payment choice" },
    { value: "awaiting_coupon", label: "Entering coupon" },
    { value: "pending", label: "Payment link sent" },
    { value: "paid", label: "Paid (Online)" },
    { value: "cod_confirmed", label: "Confirmed (COD)" },
    { value: "undeliverable", label: "Not deliverable" },
    { value: "cancelled", label: "Cancelled" },
    { value: "expired", label: "Expired" }
  ];

  return (
    <div>
      <OrderFilterPanel
        values={filters}
        defaults={EMPTY_WA_FILTERS}
        onChange={(next) => { setFilters(next); setCurrentPage(1); }}
        onClear={() => { setFilters({ ...EMPTY_WA_FILTERS }); setStatusFilter("all"); setCurrentPage(1); }}
        summary={`${totalOrders} WhatsApp orders`}
        fields={[
          { key: "search", label: "Search", type: "text", placeholder: "Name, phone, address" },
          { key: "paymentMethod", label: "Payment", type: "select", options: [
            { value: "", label: "All" }, { value: "online", label: "Paid online" }, { value: "cod", label: "Cash on Delivery" },
            { value: "link_sent", label: "Link sent, not paid" }] },
          { key: "startDate", label: "From date", type: "date" },
          { key: "endDate", label: "To date", type: "date" },
          { key: "minAmount", label: "Min amount (₹)", type: "number", placeholder: "0" },
          { key: "maxAmount", label: "Max amount (₹)", type: "number", placeholder: "Any" },
          { key: "pincode", label: "Pincode", type: "text", placeholder: "e.g. 474011" },
          { key: "city", label: "City", type: "text", placeholder: "e.g. Gwalior" },
          { key: "coupon", label: "Coupon", type: "select", options: [
            { value: "", label: "All" }, { value: "yes", label: "Coupon used" }, { value: "no", label: "No coupon" }] },
          { key: "linked", label: "Linked order", type: "select", options: [
            { value: "", label: "All" }, { value: "yes", label: "Order created" }, { value: "no", label: "No order yet" }] },
          { key: "address", label: "Address", type: "select", options: [
            { value: "", label: "All" }, { value: "yes", label: "Address collected" }, { value: "no", label: "No address yet" }] },
          { key: "freeDelivery", label: "Delivery charge", type: "select", options: [
            { value: "", label: "All" }, { value: "yes", label: "Free delivery" }, { value: "no", label: "Paid delivery" }] },
          { key: "sortBy", label: "Sort by", type: "select", options: [
            { value: "createdAt", label: "Created" }, { value: "updatedAt", label: "Last activity" },
            { value: "finalAmount", label: "Amount" }] },
          { key: "sortOrder", label: "Order", type: "select", options: [
            { value: "desc", label: "Newest / highest first" }, { value: "asc", label: "Oldest / lowest first" }] }
        ]}
      />
      <div className="mb-6 flex justify-end">
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
          className="px-3 py-2 rounded-lg border border-gray-300 dark:border-gray-600
            bg-white dark:bg-gray-800 text-gray-900 dark:text-white
            focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-900">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Customer</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Address</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Items</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Date</th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Linked Order</th>
              <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {loading ? (
              <tr>
                <td colSpan={8} className="text-center py-8">
                  <Loader size="sm" label="Loading WhatsApp orders..." />
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={8} className="text-center py-8">
                  <div className="flex flex-col items-center">
                    <FiMessageCircle className="w-12 h-12 text-gray-400 mb-2" />
                    <span className="text-gray-500 dark:text-gray-400">No WhatsApp orders found.</span>
                  </div>
                </td>
              </tr>
            ) : (
              orders.map((order) => {
                const badge = getStatusBadge(order.status);
                return (
                  <tr key={order._id} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">
                        {order.shippingAddress?.name || order.user?.name || "WhatsApp Customer"}
                      </div>
                      <div className="text-xs text-gray-400 dark:text-gray-500">{order.whatsappPhone}</div>
                    </td>
                    <td className="px-6 py-4" style={{ maxWidth: "240px" }}>
                      {order.shippingAddress?.addressLine ? (
                        <>
                          <div className="text-sm text-gray-900 dark:text-white truncate" title={order.shippingAddress.addressLine}>
                            {order.shippingAddress.addressLine}
                          </div>
                          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                            {[order.shippingAddress.city, order.shippingAddress.state, order.shippingAddress.pinCode].filter(Boolean).join(", ")}
                          </div>
                        </>
                      ) : (
                        <span className="text-xs text-gray-400">Not collected yet</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900 dark:text-white">
                        {order.items?.length || 0} item{order.items?.length !== 1 ? "s" : ""}
                      </div>
                      <div className="text-xs text-gray-500 dark:text-gray-400 max-w-xs truncate">
                        {order.items?.map((item) => item.product?.name).filter(Boolean).join(", ")}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{formatCurrency(order.finalAmount || order.subtotal)}</div>
                      <CouponTag order={order} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>
                        {badge.label}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{formatDate(order.createdAt)}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900 dark:text-white">{order.order?.orderId || "—"}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <Button variant="primary" size="sm" icon={FiEye} onClick={() => setSelectedOrder(order)} title="View Order Details">View</Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-between">
          <div className="text-sm text-gray-700 dark:text-gray-300">{totalOrders} WhatsApp orders</div>
          <div className="flex gap-1">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
              disabled={currentPage === 1}
              style={{ backgroundColor: "#000000" }}
              className="px-3 py-2 text-sm text-white rounded-lg transition-colors hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
              disabled={currentPage === totalPages}
              style={{ backgroundColor: "#000000" }}
              className="px-3 py-2 text-sm text-white rounded-lg transition-colors hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4 overflow-y-auto backdrop-blur-sm"
          style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
        >
          <div className="bg-gray-50 dark:bg-gray-800 rounded-xl shadow-2xl w-full max-w-3xl my-8 max-h-[95vh] overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 dark:border-gray-700 sticky top-0 bg-white dark:bg-gray-800 z-10">
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">WhatsApp Order</h2>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
                  {selectedOrder.shippingAddress?.name || selectedOrder.user?.name || "WhatsApp Customer"} • {formatDate(selectedOrder.createdAt)}
                </p>
              </div>
              <button onClick={() => setSelectedOrder(null)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                <FiX className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[calc(95vh-97px)] overflow-y-auto">
              <div className="flex items-center gap-2 flex-wrap">
                {(() => { const badge = getStatusBadge(selectedOrder.status); return (
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>{badge.label}</span>
                ); })()}
                {selectedOrder.order?.orderId && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800">
                    Linked to order #{selectedOrder.order.orderId}
                  </span>
                )}
              </div>

              <DetailSection title="Customer" icon={<FiUser className="w-5 h-5" />}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div><span className="text-gray-500 dark:text-gray-400">Name: </span>{selectedOrder.shippingAddress?.name || selectedOrder.user?.name || "—"}</div>
                  <div><span className="text-gray-500 dark:text-gray-400">WhatsApp number: </span>{selectedOrder.whatsappPhone}</div>
                  {selectedOrder.user?.email && (
                    <div><span className="text-gray-500 dark:text-gray-400">Email: </span>{selectedOrder.user.email}</div>
                  )}
                </div>
              </DetailSection>

              <DetailSection title="Delivery Address" icon={<FiMapPin className="w-5 h-5" />}>
                {selectedOrder.shippingAddress?.addressLine ? (
                  <div className="text-sm text-gray-900 dark:text-white space-y-1">
                    <p>{selectedOrder.shippingAddress.addressLine}</p>
                    <p>{[selectedOrder.shippingAddress.city, selectedOrder.shippingAddress.state].filter(Boolean).join(", ")}</p>
                    <p>{selectedOrder.shippingAddress.pinCode}</p>
                  </div>
                ) : (
                  <p className="text-sm text-gray-500 dark:text-gray-400">Not collected yet — customer is still in the address step.</p>
                )}
              </DetailSection>

              <DetailSection title="Items" icon={<FiShoppingBag className="w-5 h-5" />}>
                <div className="space-y-3">
                  {selectedOrder.items?.map((item, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                      <div className="flex items-center gap-3">
                        <img
                          src={item.product?.images?.[0]?.url || "https://via.placeholder.com/48?text=No+Image"}
                          alt={item.product?.name}
                          className="w-12 h-12 rounded-lg object-cover"
                        />
                        <div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white">{item.product?.name || "Item"}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">Qty: {item.quantity} × ₹{item.price}</p>
                        </div>
                      </div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">₹{item.price * item.quantity}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 space-y-1.5">
                  <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-300">
                    <span>Subtotal</span>
                    <span>{formatCurrency(selectedOrder.subtotal)}</span>
                  </div>
                  {selectedOrder.shippingAddress?.addressLine && (
                    <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-300">
                      <span>Delivery</span>
                      <span>{selectedOrder.deliveryCharges > 0 ? formatCurrency(selectedOrder.deliveryCharges) : "FREE"}</span>
                    </div>
                  )}
                  {selectedOrder.handlingCharge > 0 && (
                    <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-300">
                      <span>Handling</span>
                      <span>{formatCurrency(selectedOrder.handlingCharge)}</span>
                    </div>
                  )}
                  {selectedOrder.totalGst > 0 && (
                    <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-300">
                      <span>GST</span>
                      <span>{formatCurrency(selectedOrder.totalGst)}</span>
                    </div>
                  )}
                  {getCouponBenefit(selectedOrder) && (
                    <div className="flex justify-between items-center text-sm text-green-700 dark:text-green-400">
                      <span>Coupon ({selectedOrder.couponCode})</span>
                      <span>{getCouponBenefit(selectedOrder)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-1.5 border-t border-gray-200 dark:border-gray-700">
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">Total</span>
                    <span className="text-lg font-bold text-gray-900 dark:text-white">
                      {formatCurrency(selectedOrder.finalAmount || selectedOrder.subtotal)}
                    </span>
                  </div>
                </div>
              </DetailSection>

              <DetailSection title="Payment" icon={<FiCreditCard className="w-5 h-5" />}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <span className="text-gray-500 dark:text-gray-400">Method: </span>
                    {PAYMENT_METHOD_LABEL[selectedOrder.status] || "Not chosen yet"}
                  </div>
                  {selectedOrder.paymentLinkUrl && (
                    <div className="sm:col-span-2 break-all">
                      <span className="text-gray-500 dark:text-gray-400">Payment link: </span>
                      <a href={selectedOrder.paymentLinkUrl} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">
                        {selectedOrder.paymentLinkUrl}
                      </a>
                    </div>
                  )}
                </div>
              </DetailSection>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default WhatsappOrdersTab;
