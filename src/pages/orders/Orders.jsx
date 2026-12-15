import Button from "../../components/common/Button";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiPackage,
  FiX,
  FiSearch,
  FiEye,
  FiDownload,
  FiFileText,
  FiPrinter,
  FiTruck,
  FiMessageCircle
} from "react-icons/fi";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import WhatsappOrdersTab from "./WhatsappOrdersTab";
import OrderFilterPanel from "./OrderFilterPanel";
import PageHeader from "../../components/ui/PageHeader";
import Badge from "../../components/ui/Badge";
import Loader from "../../components/ui/Loader";

const BASE_URL = (import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy';

// Applied coupon as admins should see it everywhere: a money discount
// ("-₹50") or, for free_quantity coupons, the freebie it added ("250g free").
const getCouponBenefit = (coupon) => {
    if (!coupon?.code) return null;
    if (coupon.benefitType === 'free_quantity' && coupon.appliedItems?.length) {
        return coupon.appliedItems
            .map((i) => `${i.benefitLabel || `${i.displayFreeQuantity || i.freeQuantity}${i.displayFreeUnit || i.freeUnit} free`}${i.name ? ` (${i.name})` : ''}`)
            .join(', ');
    }
    return coupon.discount > 0 ? `-₹${coupon.discount}` : null;
};

const CouponTag = ({ coupon }) => {
    if (!coupon?.code) return null;
    const benefit = getCouponBenefit(coupon);
    return (
        <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded-full text-xs font-medium bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-200">
            🏷 {coupon.code}{benefit ? ` · ${benefit}` : ''}
        </span>
    );
};

const EMPTY_ORDER_FILTERS = {
    paymentMethod: "",
    paymentStatus: "",
    source: "",
    driver: "",
    seller: "",
    dateField: "createdAt",
    startDate: "",
    endDate: "",
    minAmount: "",
    maxAmount: "",
    pincode: "",
    city: "",
    coupon: "",
    wallet: "",
    freeDelivery: "",
    refundStatus: "",
    sortBy: "createdAt",
    sortOrder: "desc"
};

const adminHeaders = () => {
    const token = localStorage.getItem('adminToken') || localStorage.getItem('token');
    return token ? { Authorization: `Bearer ${token}` } : {};
};

const OrdersPage = () => {
    const { hasPermission } = usePermissions();
    const location = useLocation();
    const navigate = useNavigate();
    const [orders, setOrders] = useState([]);
    const [drivers, setDrivers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [driversLoading, setDriversLoading] = useState(false);
    const [assigningOrderId, setAssigningOrderId] = useState(null);
    const [search, setSearch] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [showModal, setShowModal] = useState(false);
    const [selectedOrder, setSelectedOrder] = useState(null);
    const [statusFilter, setStatusFilter] = useState("all");
    const [totalPages, setTotalPages] = useState(1);
    const [totalOrders, setTotalOrders] = useState(0);
    const [selectedIds, setSelectedIds] = useState(new Set());
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [activeTab, setActiveTab] = useState("orders");
    const [filters, setFilters] = useState(EMPTY_ORDER_FILTERS);
    const [sellers, setSellers] = useState([]);
    const [totalAmount, setTotalAmount] = useState(0);

    const ordersPerPage = 10;

    useEffect(() => {
        // small delay so typing in pincode/amount boxes doesn't fire a request per key
        const t = setTimeout(() => fetchOrders(), 350);
        return () => clearTimeout(t);
    }, [currentPage, statusFilter, filters]);

    useEffect(() => {
        fetchDrivers();
        fetchSellers();
    }, []);

    const fetchSellers = async () => {
        try {
            const response = await fetch(`${BASE_URL}/api/admin/seller/sellers?limit=1000`, { headers: adminHeaders() });
            if (!response.ok) return;
            const data = await response.json();
            setSellers(data.data?.sellers || data.sellers || data.data || []);
        } catch (err) {
            console.error("Error fetching sellers:", err);
        }
    };

    const buildFilterParams = () => {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.append("status", statusFilter);
        if (search.trim()) params.append("search", search.trim());
        Object.entries(filters).forEach(([key, value]) => {
            if (value !== "" && value !== null && value !== undefined) params.append(key, value);
        });
        return params;
    };

    const updateFilters = (next) => {
        setFilters(next);
        setCurrentPage(1);
    };

    const clearAllFilters = () => {
        setFilters({ ...EMPTY_ORDER_FILTERS }); // new object so the list always refetches
        setStatusFilter("all");
        setSearch("");
        setCurrentPage(1);
    };

    useEffect(() => {
        setSelectedIds(new Set());
    }, [orders]);

    const fetchOrders = async () => {
        try {
            setLoading(true);
            const params = buildFilterParams();
            params.append("page", currentPage);
            params.append("limit", ordersPerPage);

            const response = await fetch(`${BASE_URL}/api/admin/orders/getall?${params.toString()}`, { headers: adminHeaders() });
            if (!response.ok) throw new Error('Failed to fetch orders');
            const data = await response.json();

            setOrders(data.orders || []);
            setTotalPages(data.totalPages || 1);
            setTotalOrders(data.total || 0);
            setTotalAmount(data.totalAmount || 0);
            setLoading(false);
        } catch (err) {
            console.error("Error fetching orders:", err);
            setLoading(false);
        }
    };

    const fetchDrivers = async () => {
        try {
            setDriversLoading(true);
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/admin/drivers/getall`, {
                headers: token ? { Authorization: `Bearer ${token}` } : {}
            });

            if (!response.ok) throw new Error('Failed to fetch drivers');

            const data = await response.json();
            const driversData = data.data?.drivers || data.data || data.drivers || [];
            setDrivers(driversData);
        } catch (err) {
            console.error("Error fetching drivers:", err);
        } finally {
            setDriversLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setCurrentPage(1);
        fetchOrders();
    };

    const toggleSelected = (orderId) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(orderId)) next.delete(orderId);
            else next.add(orderId);
            return next;
        });
    };

    const toggleSelectAllVisible = () => {
        const visibleIds = orders.map(o => o._id);
        const allSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.has(id));
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (allSelected) {
                visibleIds.forEach(id => next.delete(id));
            } else {
                visibleIds.forEach(id => next.add(id));
            }
            return next;
        });
    };

    const handleBulkDeleteSelected = async () => {
        if (!hasPermission(PERMISSIONS.ORDERS_DELETE)) {
            alert("You don't have permission to delete orders");
            return;
        }
        if (selectedIds.size === 0) return;

        const confirmed = window.confirm(
            `Permanently delete ${selectedIds.size} selected order(s)?\n\nThis removes the order records (and their payout records) entirely - it is NOT the same as cancelling, and CANNOT be undone.`
        );
        if (!confirmed) return;

        setBulkDeleting(true);
        try {
            const response = await fetch(`${BASE_URL}/api/admin/orders/bulk-delete`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...adminHeaders() },
                body: JSON.stringify({ orderIds: Array.from(selectedIds) }),
            });
            const data = await response.json();
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Failed to delete orders');
            }
            alert(data.message);
            setSelectedIds(new Set());
            fetchOrders();
        } catch (error) {
            console.error('Error bulk deleting orders:', error);
            alert('Error deleting orders: ' + error.message);
        } finally {
            setBulkDeleting(false);
        }
    };

    const handleStatusUpdate = async (orderId, newStatus) => {
        try {
            const response = await fetch(`${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/admin/orders/${orderId}/status`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...adminHeaders(),
                },
                body: JSON.stringify({ status: newStatus }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to update order status');
            }

            alert('Order status updated successfully!');
            fetchOrders();
        } catch (error) {
            console.error('Error updating order status:', error);
            alert('Error updating order status: ' + error.message);
        }
    };

    const getDriverId = (driver) => {
        if (!driver) return "";
        return typeof driver === "string" ? driver : driver._id;
    };

    const getDriverName = (driver) => {
        if (!driver || typeof driver === "string") return "";
        return driver.personalInfo?.name || driver.name || driver.workInfo?.driverId || "Driver";
    };

    const getDriverPhone = (driver) => {
        if (!driver || typeof driver === "string") return "";
        return driver.personalInfo?.phone || driver.phone || "";
    };

    const getDriverOptionLabel = (driver) => {
        const name = getDriverName(driver);
        const phone = getDriverPhone(driver);
        const driverId = driver.workInfo?.driverId;
        return [name, phone, driverId].filter(Boolean).join(" - ");
    };

    const getAssignedDriver = (order) => {
        const assignedDriverId = getDriverId(order.driver);
        return drivers.find(driver => driver._id === assignedDriverId) || order.driver;
    };

    const handleDriverAssignment = async (order, driverId) => {
        const orderId = order._id;
        try {
            setAssigningOrderId(orderId);
            const token = localStorage.getItem('adminToken');
            const response = await fetch(`${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/admin/orders/${orderId}/driver`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    ...(token ? { Authorization: `Bearer ${token}` } : {})
                },
                body: JSON.stringify({ driverId: driverId || null }),
            });

            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to update driver assignment');
            }

            const data = await response.json();
            const updatedOrder = data.order || data.data?.order || data.data;
            const selectedDriver = drivers.find(driver => driver._id === driverId) || null;
            const nextOrder = updatedOrder?._id ? updatedOrder : { ...order, driver: selectedDriver };

            setOrders(prevOrders => prevOrders.map(item => item._id === orderId ? nextOrder : item));
            setSelectedOrder(prevOrder => prevOrder?._id === orderId ? nextOrder : prevOrder);
        } catch (error) {
            console.error('Error assigning driver:', error);
            alert('Error assigning driver: ' + error.message);
        } finally {
            setAssigningOrderId(null);
        }
    };

    const renderDriverAssignmentSelect = (order) => {
        const assignedDriver = getAssignedDriver(order);
        const assignedDriverId = getDriverId(assignedDriver);
        const isAssigning = assigningOrderId === order._id;

        return (
            <select
                value={assignedDriverId}
                onChange={(e) => handleDriverAssignment(order, e.target.value)}
                disabled={driversLoading || isAssigning || order.status === 'delivered' || order.status === 'cancelled'}
                className="w-full mt-2 text-xs border border-gray-300 dark:border-gray-600 rounded 
                    bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300
                    focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:opacity-60 disabled:cursor-not-allowed"
                title="Assign or change driver"
            >
                <option value="">{driversLoading ? "Loading drivers..." : "Assign driver"}</option>
                {drivers.map(driver => (
                    <option key={driver._id} value={driver._id}>
                        {getDriverOptionLabel(driver)}
                    </option>
                ))}
            </select>
        );
    };

    const openOrderDetails = (order) => {
        setSelectedOrder(order);
        setShowModal(true);
    };

    // Dashboard's Live Orders rows link here with the order to open directly,
    // since there's no separate order-details route — this modal is it.
    useEffect(() => {
        if (location.state?.openOrder) {
            openOrderDetails(location.state.openOrder);
            navigate(location.pathname, { replace: true, state: {} });
        }
    }, [location.state]);

    const closeModal = () => {
        setShowModal(false);
        setSelectedOrder(null);
    };

    const formatDate = (dateString) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR'
        }).format(amount);
    };

    const downloadCSV = async () => {
        try {
            const params = buildFilterParams();

            const response = await fetch(`${BASE_URL}/api/admin/orders/download/csv?${params.toString()}`, { headers: adminHeaders() });
            
            if (!response.ok) {
                const errorData = await response.json();
                throw new Error(errorData.message || 'Failed to download CSV');
            }

            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `orders_${statusFilter !== 'all' ? statusFilter : 'all'}_${new Date().toISOString().split('T')[0]}.csv`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Error downloading CSV:', error);
            alert('Error downloading CSV: ' + error.message);
        }
    };

    const handleDownloadInvoice = async (orderId) => {
        try {
            const response = await fetch(`${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/order/${orderId}/invoice`, { cache: 'no-store' });
            if (!response.ok) throw new Error('Failed to download invoice');
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `invoice-${orderId}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (error) {
            console.error('Invoice download error:', error);
            alert('Failed to download invoice. Please try again.');
        }
    };

    // Prints the same backend-generated invoice PDF used everywhere else (download
    // button, seller auto-print) — real logo, QR, GST breakup — instead of a separate
    // hand-rolled template that drifts out of sync with actual business/seller details.
    const handlePrintInvoice = async (order) => {
        try {
            const response = await fetch(`${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || 'https://admin.gmkart.com/proxy'}/api/order/${order._id}/invoice`, { cache: 'no-store' });
            if (!response.ok) throw new Error('Failed to generate invoice');
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);

            const iframe = document.createElement('iframe');
            iframe.style.display = 'none';
            iframe.src = url;
            document.body.appendChild(iframe);

            iframe.onload = () => {
                try {
                    iframe.contentWindow.focus();
                    iframe.contentWindow.print();
                } catch (err) {
                    console.error('Print trigger failed:', err);
                }
                setTimeout(() => {
                    document.body.removeChild(iframe);
                    window.URL.revokeObjectURL(url);
                }, 60000);
            };
        } catch (error) {
            console.error('Invoice print error:', error);
            alert('Failed to print invoice. Please try again.');
        }
    };

    const getStatusBadge = (status) => {
        const statusConfig = {
            pending: { variant: 'pale', label: 'Pending' },
            accepted: { variant: 'gold', label: 'Accepted' },
            'picked-up': { variant: 'dark', label: 'Picked Up' },
            delivered: { variant: 'success', label: 'Delivered' },
            cancelled: { variant: 'danger', label: 'Cancelled' }
        };
        const config = statusConfig[status] || statusConfig.pending;
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    const getPaymentStatusBadge = (status) => {
        const statusConfig = {
            pending: { variant: 'pale', label: 'Pending' },
            paid: { variant: 'success', label: 'Paid' },
            failed: { variant: 'danger', label: 'Failed' },
            refunded: { variant: 'outline', label: 'Refunded' }
        };
        const config = statusConfig[status] || statusConfig.pending;
        return <Badge variant={config.variant}>{config.label}</Badge>;
    };

    const statusOptions = [
        { value: 'all', label: 'All Status' },
        { value: 'pending', label: 'Pending' },
        { value: 'confirmed', label: 'Confirmed' },
        { value: 'accepted', label: 'Accepted' },
        { value: 'pending,confirmed', label: 'Waiting for driver' },
        { value: 'accepted,picked-up', label: 'Out for delivery (active)' },
        { value: 'picked-up', label: 'Picked Up' },
        { value: 'delivered', label: 'Delivered' },
        { value: 'cancelled', label: 'Cancelled' }
    ];

    const updateStatusOptions = [
        { value: 'accepted', label: 'Accept' },
        { value: 'picked-up', label: 'Pick Up' },
        { value: 'delivered', label: 'Deliver' },
        { value: 'cancelled', label: 'Cancel' }
    ];

    const OrderSummaryCard = ({ label, value, tone = "gray" }) => {
        const toneClasses = {
            gray: "bg-gray-50 text-gray-900",
            green: "bg-emerald-50 text-emerald-800",
            blue: "bg-gold-50 text-gold-800",
            amber: "bg-gold-100 text-gold-900"
        };

        return (
            <div className={`rounded-2xl p-4 ${toneClasses[tone] || toneClasses.gray}`}>
                <span className="text-xs font-semibold opacity-70 uppercase tracking-wide">{label}</span>
                <p className="text-lg font-bold mt-1 break-words">{value || value === 0 ? value : 'N/A'}</p>
            </div>
        );
    };

    const DetailSection = ({ title, icon, children }) => (
        <section className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-black/5 p-5">
            <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                {icon}
                {title}
            </h3>
            {children}
        </section>
    );

    return (
        <div className="bg-[var(--page)] text-slate-900 dark:text-slate-100 w-full min-h-screen">
            <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-7">
                <PageHeader
                    title="Orders"
                    subtitle={`${totalOrders} orders in total`}
                    actions={
                        <button
                            onClick={downloadCSV}
                            className="flex items-center gap-2 px-4 py-2.5 bg-black text-white rounded-full text-sm font-semibold transition-colors hover:bg-gray-900"
                            title="Download CSV"
                        >
                            <FiDownload className="w-4 h-4" />
                            Download CSV
                        </button>
                    }
                />

                {/* Tabs */}
                <div className="mb-6 flex gap-1 bg-white p-1 rounded-full border border-gray-100 w-fit shadow-sm shadow-black/5">
                    <button
                        onClick={() => setActiveTab("orders")}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                            activeTab === "orders"
                                ? "bg-gold-400 text-black"
                                : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                        <FiPackage className="w-4 h-4" />
                        Orders
                    </button>
                    <button
                        onClick={() => setActiveTab("whatsapp")}
                        className={`flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-full transition-colors ${
                            activeTab === "whatsapp"
                                ? "bg-gold-400 text-black"
                                : "text-gray-500 hover:text-gray-800"
                        }`}
                    >
                        <FiMessageCircle className="w-4 h-4" />
                        WhatsApp Orders
                    </button>
                </div>

                {activeTab === "whatsapp" && <WhatsappOrdersTab />}

                {activeTab === "orders" && (
                <>
                {/* Search and Filters */}
                <div className="mb-6 space-y-4 md:space-y-0 md:flex md:items-center md:justify-between">
                    <form onSubmit={handleSearch} className="flex gap-3">
                        <div className="flex-1 max-w-md">
                            <div className="relative">
                                <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                                <input
                                    type="text"
                                    placeholder="Search orders by customer name, phone, or order ID..."
                                    className="w-full pl-10 pr-4 py-2.5 rounded-full border border-gray-200
                                        bg-white text-gray-900
                                        focus:outline-none focus:ring-2 focus:ring-gold-400"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                />
                            </div>
                        </div>
                        <button
                            type="submit"
                            className="px-5 py-2.5 bg-black text-white rounded-full text-sm font-semibold transition-colors hover:bg-gray-900"
                        >
                            Search
                        </button>
                    </form>

                    <div className="flex gap-4">
                        <select
                            value={statusFilter}
                            onChange={(e) => {
                                setStatusFilter(e.target.value);
                                setCurrentPage(1);
                            }}
                            className="px-4 py-2.5 rounded-full border border-gray-200
                                bg-white text-gray-900 text-sm font-medium
                                focus:outline-none focus:ring-2 focus:ring-gold-400"
                        >
                            {statusOptions.map(option => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                <OrderFilterPanel
                    values={filters}
                    defaults={EMPTY_ORDER_FILTERS}
                    onChange={updateFilters}
                    onClear={clearAllFilters}
                    summary={`${totalOrders} orders · ₹${Number(totalAmount || 0).toLocaleString('en-IN')}`}
                    fields={[
                        { key: "paymentMethod", label: "Payment method", type: "select", options: [
                            { value: "", label: "All" }, { value: "cod", label: "Cash on Delivery" }, { value: "online", label: "Online" }] },
                        { key: "paymentStatus", label: "Payment status", type: "select", options: [
                            { value: "", label: "All" }, { value: "pending", label: "Pending" }, { value: "paid", label: "Paid" },
                            { value: "failed", label: "Failed" }, { value: "refunded", label: "Refunded" }] },
                        { key: "source", label: "Order source", type: "select", options: [
                            { value: "", label: "All" }, { value: "app", label: "App / Website" }, { value: "whatsapp", label: "WhatsApp" }] },
                        { key: "driver", label: "Driver", type: "select", options: [
                            { value: "", label: "All" }, { value: "unassigned", label: "Not assigned" }, { value: "assigned", label: "Any driver assigned" },
                            ...drivers.map((d) => ({ value: d._id, label: d.personalInfo?.name || d.name || d.personalInfo?.phone || d._id }))] },
                        { key: "seller", label: "Seller", type: "select", options: [
                            { value: "", label: "All" },
                            ...sellers.map((s) => ({ value: s._id, label: s.businessName || s.name || s.email || s._id }))] },
                        { key: "dateField", label: "Date type", type: "select", options: [
                            { value: "createdAt", label: "Order placed" }, { value: "deliveredAt", label: "Delivered" }] },
                        { key: "startDate", label: "From date", type: "date" },
                        { key: "endDate", label: "To date", type: "date" },
                        { key: "minAmount", label: "Min amount (₹)", type: "number", placeholder: "0" },
                        { key: "maxAmount", label: "Max amount (₹)", type: "number", placeholder: "Any" },
                        { key: "pincode", label: "Pincode", type: "text", placeholder: "e.g. 474011" },
                        { key: "city", label: "City", type: "text", placeholder: "e.g. Gwalior" },
                        { key: "coupon", label: "Coupon", type: "select", options: [
                            { value: "", label: "All" }, { value: "yes", label: "Coupon used" }, { value: "no", label: "No coupon" }] },
                        { key: "wallet", label: "Wallet", type: "select", options: [
                            { value: "", label: "All" }, { value: "yes", label: "Wallet used" }, { value: "no", label: "No wallet" }] },
                        { key: "freeDelivery", label: "Delivery charge", type: "select", options: [
                            { value: "", label: "All" }, { value: "yes", label: "Free delivery" }, { value: "no", label: "Paid delivery" }] },
                        { key: "refundStatus", label: "Refund", type: "select", options: [
                            { value: "", label: "All" }, { value: "pending", label: "Refund pending" }, { value: "processed", label: "Refunded" },
                            { value: "failed", label: "Refund failed" }] },
                        { key: "sortBy", label: "Sort by", type: "select", options: [
                            { value: "createdAt", label: "Order date" }, { value: "deliveredAt", label: "Delivery date" },
                            { value: "finalAmount", label: "Amount" }, { value: "orderId", label: "Order ID" }] },
                        { key: "sortOrder", label: "Order", type: "select", options: [
                            { value: "desc", label: "Newest / highest first" }, { value: "asc", label: "Oldest / lowest first" }] }
                    ]}
                />

                {/* Bulk actions toolbar */}
                {selectedIds.size > 0 && (
                    <div className="mb-4 flex items-center justify-between px-5 py-3 bg-white border border-gray-100 rounded-2xl shadow-sm shadow-black/5">
                        <span className="text-sm text-gray-700 font-medium">{selectedIds.size} selected</span>
                        <div style={{ display: "flex", gap: "8px" }}>
                            <button
                                onClick={handleBulkDeleteSelected}
                                disabled={bulkDeleting}
                                className="px-4 py-2 rounded-full text-sm font-semibold bg-red-50 text-red-600 hover:bg-red-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                            >
                                {bulkDeleting ? "Deleting..." : `Delete Selected (${selectedIds.size})`}
                            </button>
                            <button onClick={() => setSelectedIds(new Set())} className="px-4 py-2 rounded-full text-sm font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
                                Clear
                            </button>
                        </div>
                    </div>
                )}

                {/* Orders Table */}
                <div className="glass rounded-2xl overflow-x-auto">
                    <div>
                        <table className="min-w-full divide-y divide-gray-100">
                            <thead className="bg-gold-50">
                                <tr>
                                    <th className="px-4 py-3 text-left">
                                        <input
                                            type="checkbox"
                                            checked={orders.length > 0 && orders.every(o => selectedIds.has(o._id))}
                                            onChange={toggleSelectAllVisible}
                                            className="w-4 h-4 text-gold-600 bg-white border-gray-300 rounded focus:ring-gold-400"
                                        />
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Order & Customer
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Address
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Seller
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Driver
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Items
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Total
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Payment
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Date
                                    </th>
                                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan={11} className="text-center py-8">
                                            <Loader size="sm" label="Loading orders..." />
                                        </td>
                                    </tr>
                                ) : orders.length === 0 ? (
                                    <tr>
                                        <td colSpan={11} className="text-center py-8">
                                            <div className="flex flex-col items-center">
                                                <FiPackage className="w-12 h-12 text-gray-300 mb-2" />
                                                <span className="text-gray-500">No orders found.</span>
                                                {(search || statusFilter !== 'all' || JSON.stringify(filters) !== JSON.stringify(EMPTY_ORDER_FILTERS)) && (
                                                    <button
                                                        onClick={clearAllFilters}
                                                        className="mt-3 bg-black text-white px-4 py-1.5 rounded-full text-sm font-semibold hover:bg-gray-900"
                                                    >
                                                        Clear filters
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    orders.map((order) => (
                                        <tr key={order._id} className="hover:bg-gold-50/60" style={{ height: '76px' }}>
                                            <td className="px-4 py-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.has(order._id)}
                                                    onChange={() => toggleSelected(order._id)}
                                                    className="w-4 h-4 text-gold-600 bg-white border-gray-300 rounded focus:ring-gold-400"
                                                />
                                            </td>
                                            {/* Order & Customer */}
                                            <td className="px-6 py-4">
                                                <div>
                                                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                        {order.orderId}
                                                    </div>
                                                    <div className="text-sm text-gray-500 dark:text-gray-400">
                                                        {order.user?.name}
                                                    </div>
                                                    <div className="text-xs text-gray-400 dark:text-gray-500">
                                                        {order.user?.phone}
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4" style={{ maxWidth: '260px' }}>
                                                <div className="text-sm text-gray-900 dark:text-white truncate" title={[order.shippingAddress?.addressLine, order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.pinCode].filter(Boolean).join(', ')}>
                                                    {order.shippingAddress?.addressLine || 'N/A'}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                                                    {[order.shippingAddress?.city, order.shippingAddress?.state, order.shippingAddress?.pinCode].filter(Boolean).join(', ')}
                                                </div>
                                            </td>
                                            
                                            {/* Seller */}
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-gray-900 dark:text-white">
                                                    {order.seller?.businessName || order.seller?.name || 'N/A'}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400">
                                                    {order.seller?.email}
                                                </div>
                                            </td>
                                            
                                            {/* Driver */}
                                            <td className="px-6 py-4">
                                                {(() => {
                                                    const assignedDriver = getAssignedDriver(order);
                                                    return (
                                                        <>
                                                            <div className="flex items-center gap-2">
                                                                <span className={`inline-flex h-2 w-2 rounded-full ${assignedDriver ? 'bg-green-500' : 'bg-gray-300'}`}></span>
                                                                <span className="text-sm font-medium text-gray-900 dark:text-white">
                                                                    {assignedDriver ? getDriverName(assignedDriver) : 'Not Assigned'}
                                                                </span>
                                                            </div>
                                                            <div className="text-xs text-gray-500 dark:text-gray-400">
                                                                {assignedDriver ? getDriverPhone(assignedDriver) || 'No phone' : 'Assign before dispatch'}
                                                            </div>
                                                            {assignedDriver?.workInfo?.availability && (
                                                                <span className={`inline-flex items-center px-1.5 py-0.5 rounded-full text-xs font-medium mt-1 ${
                                                                    assignedDriver.workInfo.availability === 'online'
                                                                        ? 'bg-green-100 text-green-800'
                                                                        : assignedDriver.workInfo.availability === 'on-delivery'
                                                                        ? 'bg-blue-100 text-blue-800'
                                                                        : 'bg-gray-100 text-gray-800'
                                                                }`}>
                                                                    {assignedDriver.workInfo.availability}
                                                                </span>
                                                            )}
                                                            {renderDriverAssignmentSelect(order)}
                                                        </>
                                                    );
                                                })()}
                                            </td>
                                            
                                            {/* Items */}
                                            <td className="px-6 py-4">
                                                <div className="text-sm text-gray-900 dark:text-white">
                                                    {order.items?.length} item{order.items?.length !== 1 ? 's' : ''}
                                                </div>
                                                <div className="text-xs text-gray-500 dark:text-gray-400 max-w-xs truncate">
                                                    {order.items?.map(item => item.product?.name).join(', ')}
                                                </div>
                                            </td>
                                            
                                            {/* Total */}
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900 dark:text-white">
                                                    {formatCurrency(order.total)}
                                                </div>
                                                <CouponTag coupon={order.coupon} />
                                            </td>
                                            
                                            {/* Status */}
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col gap-2">
                                                    {getStatusBadge(order.status)}
                                                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                                                        <select
                                                            value=""
                                                            onChange={(e) => handleStatusUpdate(order._id, e.target.value)}
                                                            className="text-xs border border-gray-300 dark:border-gray-600 rounded 
                                                                bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300
                                                                focus:outline-none focus:ring-1 focus:ring-blue-500"
                                                        >
                                                            <option value="">Update...</option>
                                                            {updateStatusOptions
                                                                .filter(opt => opt.value !== order.status)
                                                                .map(option => (
                                                                    <option key={option.value} value={option.value}>
                                                                        {option.label}
                                                                    </option>
                                                                ))}
                                                        </select>
                                                    )}
                                                </div>
                                            </td>
                                            
                                            {/* Payment */}
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="flex flex-col gap-1">
                                                    {getPaymentStatusBadge(order.paymentStatus)}
                                                    <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                                        {order.paymentMethod}
                                                    </div>
                                                </div>
                                            </td>
                                            
                                            {/* Date */}
                                            <td className="px-6 py-4 whitespace-nowrap">
                                                <div className="text-sm text-gray-900 dark:text-white">
                                                    {formatDate(order.createdAt)}
                                                </div>
                                            </td>
                                            
                                            {/* Actions */}
                                            <td className="px-6 py-4 whitespace-nowrap text-center">
                                                <div className="flex items-center justify-center gap-2">
                                                    <Button variant="primary" size="sm" icon={FiEye} onClick={() => openOrderDetails(order)} title="View Order Details">View</Button>
                                                    <button
                                                        onClick={() => handleDownloadInvoice(order._id)}
                                                        style={{ color: "#3b82f6", padding: "4px", borderRadius: "4px" }}
                                                        className="hover:text-blue-700"
                                                        title="Download Invoice PDF"
                                                    >
                                                        <FiFileText style={{ width: "16px", height: "16px" }} />
                                                    </button>
                                                    <button
                                                        onClick={() => handlePrintInvoice(order)}
                                                        style={{ color: "#f59e0b", padding: "4px", borderRadius: "4px" }}
                                                        className="hover:text-yellow-600"
                                                        title="Print Invoice"
                                                    >
                                                        <FiPrinter style={{ width: "16px", height: "16px" }} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div className="mt-6 flex items-center justify-between">
                        <div className="text-sm text-gray-600">
                            Showing {((currentPage - 1) * ordersPerPage) + 1} to {Math.min(currentPage * ordersPerPage, totalOrders)} of {totalOrders} orders
                        </div>
                        <div className="flex gap-1">
                            <button
                                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                                disabled={currentPage === 1}
                                className="px-4 py-2 text-sm font-semibold text-white bg-black rounded-full transition-colors hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Previous
                            </button>
                            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                                let pageNum;
                                if (totalPages <= 5) {
                                    pageNum = i + 1;
                                } else if (currentPage <= 3) {
                                    pageNum = i + 1;
                                } else if (currentPage >= totalPages - 2) {
                                    pageNum = totalPages - 4 + i;
                                } else {
                                    pageNum = currentPage - 2 + i;
                                }
                                return (
                                    <button
                                        key={pageNum}
                                        onClick={() => setCurrentPage(pageNum)}
                                        className={`px-3.5 py-2 text-sm font-semibold rounded-full transition-colors ${
                                            currentPage === pageNum ? "bg-gold-400 text-black" : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                );
                            })}
                            <button
                                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                className="px-4 py-2 text-sm font-semibold text-white bg-black rounded-full transition-colors hover:bg-gray-900 disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                                Next
                            </button>
                        </div>
                    </div>
                )}

                {/* Order Details Modal */}
                {showModal && selectedOrder && (
                    <div
                        className="fixed inset-0 flex items-center justify-center z-50 p-4 overflow-y-auto backdrop-blur-sm"
                        style={{ backgroundColor: "rgba(0, 0, 0, 0.55)" }}
                    >
                        <div className="bg-gold-50 rounded-3xl shadow-2xl w-full max-w-6xl my-8 max-h-[95vh] overflow-hidden">
                            <div className="flex items-center justify-between p-6 border-b border-gray-100 sticky top-0 bg-white z-10">
                                <div>
                                    <h2 className="text-xl font-bold text-gray-900">
                                        Order Details
                                    </h2>
                                    <p className="text-sm text-gray-500 mt-1">
                                        #{selectedOrder.orderId} • {selectedOrder.user?.name || 'Customer'} • {formatDate(selectedOrder.createdAt)}
                                    </p>
                                </div>
                                <button
                                    onClick={closeModal}
                                    className="w-9 h-9 flex items-center justify-center rounded-full bg-gray-100 text-gray-500 hover:bg-gray-200 hover:text-gray-700 transition-colors"
                                >
                                    <FiX className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="p-6 space-y-6 max-h-[calc(95vh-97px)] overflow-y-auto">
                                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm shadow-black/5 p-5">
                                    <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-5">
                                        <div>
                                            <h3 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                                                #{selectedOrder.orderId}
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-300 mt-1">
                                                {selectedOrder.items?.length || 0} item{selectedOrder.items?.length !== 1 ? 's' : ''} ordered by {selectedOrder.user?.name || 'Customer'}
                                            </p>
                                        </div>
                                        <div className="flex flex-wrap items-center gap-2">
                                            {getStatusBadge(selectedOrder.status)}
                                            {getPaymentStatusBadge(selectedOrder.paymentStatus)}
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                        <OrderSummaryCard label="Total Amount" value={formatCurrency(selectedOrder.total)} tone="green" />
                                        <OrderSummaryCard label="Payment Method" value={selectedOrder.paymentMethod?.toUpperCase()} tone="blue" />
                                        <OrderSummaryCard label="Assigned Driver" value={getDriverName(getAssignedDriver(selectedOrder)) || 'Not Assigned'} tone="amber" />
                                        <OrderSummaryCard label="Order Date" value={formatDate(selectedOrder.createdAt)} />
                                    </div>
                                </div>
                                {/* Order Summary */}
                                <DetailSection title="Order Summary" icon={<FiPackage className="w-5 h-5" />}>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Customer Information</h3>
                                        <div className="space-y-2">
                                            <p><strong>Name:</strong> {selectedOrder.user?.name}</p>
                                            <p><strong>Email:</strong> {selectedOrder.user?.email}</p>
                                            <p><strong>Phone:</strong> {selectedOrder.user?.phone}</p>
                                        </div>
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Order Information</h3>
                                        <div className="space-y-2">
                                            <p><strong>Order Date:</strong> {formatDate(selectedOrder.createdAt)}</p>
                                            <p><strong>Status:</strong> {getStatusBadge(selectedOrder.status)}</p>
                                            <p><strong>Payment Method:</strong> {selectedOrder.paymentMethod?.toUpperCase()}</p>
                                            <p><strong>Payment Status:</strong> {getPaymentStatusBadge(selectedOrder.paymentStatus)}</p>
                                            <p><strong>Total Amount:</strong> {formatCurrency(selectedOrder.total)}</p>
                                            {selectedOrder.coupon?.code && (
                                                <p><strong>Coupon:</strong> <CouponTag coupon={selectedOrder.coupon} /></p>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                </DetailSection>

                                {/* Seller Details */}
                                {selectedOrder.seller && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Seller Information</h3>
                                        <div className="bg-gold-50 rounded-2xl p-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-sm text-gray-600">Business Name</p>
                                                    <p className="font-medium">{selectedOrder.seller.businessName || selectedOrder.seller.name}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Email</p>
                                                    <p className="font-medium">{selectedOrder.seller.email}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Phone</p>
                                                    <p className="font-medium">{selectedOrder.seller.phone}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">GST Number</p>
                                                    <p className="font-medium">{selectedOrder.seller.gstNumber || 'N/A'}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">PAN Number</p>
                                                    <p className="font-medium">{selectedOrder.seller.panNumber || 'N/A'}</p>
                                                </div>
                                            </div>
                                            {selectedOrder.seller.address && (
                                                <div className="mt-3">
                                                    <p className="text-sm text-gray-600">Address</p>
                                                    <p className="font-medium">
                                                        {selectedOrder.seller.address.street}, {selectedOrder.seller.address.city}, 
                                                        {selectedOrder.seller.address.state} - {selectedOrder.seller.address.pincode}
                                                    </p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* Promotor Details */}
                                {selectedOrder.seller?.promotor && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Promotor Information</h3>
                                        <div className="bg-gray-50 rounded-2xl p-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-sm text-gray-600">Name</p>
                                                    <p className="font-medium">{selectedOrder.seller.promotor.name}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Email</p>
                                                    <p className="font-medium">{selectedOrder.seller.promotor.email}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Phone</p>
                                                    <p className="font-medium">{selectedOrder.seller.promotor.phone}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Commission Rate</p>
                                                    <p className="font-medium">{selectedOrder.seller.promotor.commissionRate}%</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Total Commission Earned</p>
                                                    <p className="font-medium">{formatCurrency(selectedOrder.seller.promotor.totalCommissionEarned || 0)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Driver Information */}
                                <div>
                                    <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                                        <FiTruck className="w-5 h-5" />
                                        Driver Assignment
                                    </h3>

                                    {(() => {
                                        const assignedDriver = getAssignedDriver(selectedOrder);

                                        return (
                                            <div className="bg-emerald-50 rounded-2xl p-4 mb-4">
                                                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 mb-4">
                                                    <div>
                                                        <h4 className="font-medium text-emerald-800">
                                                            {assignedDriver ? 'Assigned Driver' : 'No Driver Assigned'}
                                                        </h4>
                                                        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                                            {assignedDriver ? 'Use the selector to change this driver.' : 'Assign a driver before pickup or delivery.'}
                                                        </p>
                                                    </div>
                                                    <div className="w-full md:w-72">
                                                        {renderDriverAssignmentSelect(selectedOrder)}
                                                    </div>
                                                </div>

                                                {assignedDriver ? (
                                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                        <div>
                                                            <p className="text-sm text-gray-600 dark:text-gray-400">Full Name</p>
                                                            <p className="font-medium text-gray-900 dark:text-white">
                                                                {getDriverName(assignedDriver) || 'N/A'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-600 dark:text-gray-400">Email</p>
                                                            <p className="font-medium text-gray-900 dark:text-white">
                                                                {assignedDriver.personalInfo?.email || assignedDriver.email || 'N/A'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-600 dark:text-gray-400">Phone</p>
                                                            <p className="font-medium text-gray-900 dark:text-white">
                                                                {getDriverPhone(assignedDriver) || 'N/A'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-600 dark:text-gray-400">Driver ID</p>
                                                            <p className="font-medium text-gray-900 dark:text-white">
                                                                {assignedDriver.workInfo?.driverId || 'N/A'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-600 dark:text-gray-400">Availability</p>
                                                            <p className="font-medium text-gray-900 dark:text-white capitalize">
                                                                {assignedDriver.workInfo?.availability || 'N/A'}
                                                            </p>
                                                        </div>
                                                        <div>
                                                            <p className="text-sm text-gray-600 dark:text-gray-400">Vehicle</p>
                                                            <p className="font-medium text-gray-900 dark:text-white">
                                                                {[assignedDriver.vehicle?.type, assignedDriver.vehicle?.registrationNumber].filter(Boolean).join(' - ') || 'N/A'}
                                                            </p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="text-sm text-gray-600 dark:text-gray-400">
                                                        This order will show as unassigned in the orders table until a driver is selected.
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })()}
                                </div>

                                {/* Payout Summary */}
                                {selectedOrder.payout && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Payout Summary</h3>
                                        <div className="bg-gray-50 rounded-2xl p-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-sm text-gray-600">Seller Payable Amount</p>
                                                    <p className="font-medium">{formatCurrency(selectedOrder.payout.seller?.payableAmount || 0)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">GST Deduction</p>
                                                    <p className="font-medium">{formatCurrency(selectedOrder.payout.seller?.gstDeduction || 0)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">TDS Deduction</p>
                                                    <p className="font-medium">{formatCurrency(selectedOrder.payout.seller?.tdsDeduction || 0)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Net Amount to Seller</p>
                                                    <p className="font-semibold text-green-600">{formatCurrency(selectedOrder.payout.seller?.netAmount || 0)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Promotor Commission */}
                                {selectedOrder.payout?.promotor && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Promotor Commission</h3>
                                        <div className="bg-gray-50 rounded-2xl p-4">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <div>
                                                    <p className="text-sm text-gray-600">Commission Amount</p>
                                                    <p className="font-semibold text-gold-700">{formatCurrency(selectedOrder.payout.promotor.commissionAmount)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Commission Rate</p>
                                                    <p className="font-medium">{selectedOrder.payout.promotor.commissionRate}%</p>
                                                </div>
                                                <div>
                                                    <p className="text-sm text-gray-600">Payout Status</p>
                                                    <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                                                        selectedOrder.payout.promotor.payoutStatus === 'paid'
                                                            ? 'bg-green-100 text-green-800'
                                                            : 'bg-yellow-100 text-yellow-800'
                                                    }`}>
                                                        {selectedOrder.payout.promotor.payoutStatus}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Shipping Address */}
                                {selectedOrder.shippingAddress && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Shipping Address</h3>
                                        <div className="bg-gray-50 p-4 rounded-2xl">
                                            <p>{selectedOrder.shippingAddress.addressLine}</p>
                                            <p>{selectedOrder.shippingAddress.city}, {selectedOrder.shippingAddress.state}</p>
                                            <p>{selectedOrder.shippingAddress.country} - {selectedOrder.shippingAddress.pinCode}</p>
                                            <p><strong>Phone:</strong> {selectedOrder.shippingAddress.phone}</p>
                                        </div>
                                    </div>
                                )}

                                {/* Order Items */}
                                <div>
                                    <h3 className="text-lg font-medium mb-4">Order Items</h3>
                                    <div className="space-y-4">
                                        {selectedOrder.items?.map((item, index) => (
                                            <div key={index} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl">
                                                <div className="flex items-center space-x-4">
                                                    <img
                                                        src={item.product?.images?.[0]?.url || "https://via.placeholder.com/60?text=No+Image"}
                                                        alt={item.product?.name}
                                                        className="w-16 h-16 rounded-lg object-cover"
                                                    />
                                                    <div>
                                                        <h4 className="font-medium">{item.product?.name}</h4>
                                                        <p className="text-sm text-gray-500">Quantity: {item.quantity}</p>
                                                        {item.gstPercent > 0 && (
                                                            <p className="text-xs text-gray-500">GST: {item.gstPercent}%</p>
                                                        )}
                                                    </div>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-medium">{formatCurrency(item.price)}</p>
                                                    <p className="text-sm text-gray-500">Total: {formatCurrency(item.price * item.quantity)}</p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                {/* Prescription Image */}
                                {selectedOrder.prescriptionImage?.url && (
                                    <div>
                                        <h3 className="text-lg font-medium mb-4">Prescription</h3>
                                        <div className="bg-gray-50 p-4 rounded-2xl">
                                            <img
                                                src={selectedOrder.prescriptionImage.url} 
                                                alt="Prescription" 
                                                className="max-h-96 mx-auto rounded-lg cursor-pointer"
                                                onClick={() => window.open(selectedOrder.prescriptionImage.url, '_blank')}
                                            />
                                        </div>
                                    </div>
                                )}

                                {/* Bill breakdown — same lines the customer saw at checkout */}
                                <div className="border-t pt-4 space-y-1.5 text-sm text-gray-600 dark:text-gray-300">
                                    <div className="flex justify-between"><span>Subtotal</span><span>{formatCurrency(selectedOrder.subtotal)}</span></div>
                                    <div className="flex justify-between">
                                        <span>Delivery</span>
                                        <span>{selectedOrder.deliveryCharges > 0 ? formatCurrency(selectedOrder.deliveryCharges) : 'FREE'}</span>
                                    </div>
                                    {selectedOrder.handlingCharge > 0 && (
                                        <div className="flex justify-between"><span>Handling</span><span>{formatCurrency(selectedOrder.handlingCharge)}</span></div>
                                    )}
                                    {selectedOrder.totalGst > 0 && (
                                        <div className="flex justify-between"><span>GST</span><span>{formatCurrency(selectedOrder.totalGst)}</span></div>
                                    )}
                                    {getCouponBenefit(selectedOrder.coupon) && (
                                        <div className="flex justify-between text-green-700 dark:text-green-400">
                                            <span>Coupon ({selectedOrder.coupon.code})</span>
                                            <span>{getCouponBenefit(selectedOrder.coupon)}</span>
                                        </div>
                                    )}
                                    {selectedOrder.scratchCouponDiscount > 0 && (
                                        <div className="flex justify-between text-green-700 dark:text-green-400">
                                            <span>Scratch Coupon{selectedOrder.scratchCouponDetails?.code ? ` (${selectedOrder.scratchCouponDetails.code})` : ''}</span>
                                            <span>-{formatCurrency(selectedOrder.scratchCouponDiscount)}</span>
                                        </div>
                                    )}
                                    {selectedOrder.walletDeduction > 0 && (
                                        <div className="flex justify-between"><span>Wallet Used</span><span>-{formatCurrency(selectedOrder.walletDeduction)}</span></div>
                                    )}
                                </div>

                                {/* Order Total Actions */}
                                <div className="border-t pt-4">
                                    <div className="flex justify-between items-center mb-4">
                                        <span className="text-lg font-bold">Total Amount:</span>
                                        <span className="text-lg font-bold">{formatCurrency(selectedOrder.total)}</span>
                                    </div>
                                    <div className="flex gap-3">
                                        <button
                                            onClick={() => handleDownloadInvoice(selectedOrder._id)}
                                            style={{ backgroundColor: "#000000" }}
                                            className="flex items-center gap-2 px-4 py-2 text-white rounded-lg hover:opacity-90"
                                        >
                                            <FiFileText className="w-4 h-4" />
                                            Download Invoice
                                        </button>
                                        <button
                                            onClick={() => handlePrintInvoice(selectedOrder)}
                                            style={{ backgroundColor: "#000000" }}
                                            className="flex items-center gap-2 px-4 py-2 text-white rounded-lg hover:opacity-90"
                                        >
                                            <FiPrinter className="w-4 h-4" />
                                            Print Invoice
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                </>
                )}
            </div>
        </div>
    );
};

export default OrdersPage;
