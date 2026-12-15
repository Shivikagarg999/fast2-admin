import { useState, useRef, useEffect } from "react";
import Loader from "../ui/Loader";
import {
  FiChevronDown,
  FiChevronLeft,
  FiChevronRight,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiBell,
  FiClock,
  FiAlertTriangle,
  FiCheckCircle,
  FiSun,
  FiMoon,
  FiShoppingCart,
  FiPackage,
  FiRefreshCw,
  FiDollarSign,
} from "react-icons/fi";
import { motion, AnimatePresence } from "framer-motion";

export default function Header({
  toggleSidebar,
  darkMode,
  toggleTheme,
  isSidebarCollapsed,
  onToggleCollapse,
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [adminData, setAdminData] = useState({
    name: "Admin",
    email: "",
  });

  const [freshOrders, setFreshOrders] = useState([]);
  // Weekly seller/driver settlements waiting to be paid (pinned in the bell).
  const [payoutsDue, setPayoutsDue] = useState({ count: 0, amount: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const dropdownRef = useRef(null);
  const notificationsRef = useRef(null);

  useEffect(() => {
    const adminInfo = localStorage.getItem("adminData");
    if (adminInfo) {
      try {
        const parsed = JSON.parse(adminInfo);
        setAdminData({
          name: parsed.name || "Admin",
          email: parsed.email || "admin@gmkart.com",
        });
      } catch (e) {
        console.error("Error parsing adminData:", e);
      }
    }

    fetchFreshOrders();
    fetchPayoutsDue();
    const interval = setInterval(() => {
      fetchFreshOrders();
      fetchPayoutsDue();
    }, 120000);
    return () => clearInterval(interval);
  }, []);

  const fetchPayoutsDue = async () => {
    try {
      const token = localStorage.getItem("adminToken") || localStorage.getItem("token");
      const response = await fetch(
        `${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || "https://admin.gmkart.com/proxy"}/api/admin/settlements?status=pending&limit=1`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!response.ok) return;
      const data = await response.json();
      const p = data.pending || {};
      setPayoutsDue({
        count: (p.seller?.count || 0) + (p.driver?.count || 0),
        amount: (p.seller?.amount || 0) + (p.driver?.amount || 0),
      });
    } catch (err) {
      console.error("Error fetching payouts due:", err);
    }
  };

  const fetchFreshOrders = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || "https://admin.gmkart.com/proxy"}/api/admin/orders/admin/fresh-orders`,
        { headers: { Authorization: `Bearer ${localStorage.getItem('adminToken') || localStorage.getItem('token') || ''}` } }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      const orders = data.orders || [];

      const orderNotifications = orders.map((order) => ({
        id: order._id,
        type: getNotificationType(order.status),
        text: `New Order #${order.orderId || "N/A"}`,
        details: `${order.user?.phone || "Customer"} - ₹${order.total?.toLocaleString() || "0"}`,
        time: getTimeAgo(order.createdAt),
        read: false,
        orderData: order,
      }));

      setFreshOrders(orderNotifications);
    } catch (err) {
      console.error("Error fetching fresh orders:", err);
      setError(err.message);
      setFreshOrders(getSampleOrders());
    } finally {
      setLoading(false);
    }
  };

  const getSampleOrders = () => [
    {
      id: "sample-1",
      type: "new",
      text: "New Order #A1B2C3D4",
      details: "Customer - ₹1,599",
      time: "5 mins ago",
      read: false,
    },
    {
      id: "sample-2",
      type: "confirmed",
      text: "New Order #E5F6G7H8",
      details: "Customer - ₹2,499",
      time: "15 mins ago",
      read: false,
    },
  ];

  const getNotificationType = (status) => {
    switch (status) {
      case "pending":
        return "new";
      case "confirmed":
        return "confirmed";
      case "processing":
        return "processing";
      case "shipped":
        return "shipped";
      case "delivered":
        return "delivered";
      default:
        return "new";
    }
  };

  const getTimeAgo = (dateString) => {
    if (!dateString) return "Recently";
    const now = new Date();
    const orderDate = new Date(dateString);
    const diffInMinutes = Math.floor((now - orderDate) / (1000 * 60));

    if (diffInMinutes < 1) return "Just now";
    if (diffInMinutes < 60) return `${diffInMinutes} min ago`;
    if (diffInMinutes < 1440) return `${Math.floor(diffInMinutes / 60)} hours ago`;
    return `${Math.floor(diffInMinutes / 1440)} days ago`;
  };

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setNotificationsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("adminData");
    window.location.href = "/";
  };

  const markAsRead = (id) => {
    setFreshOrders((prev) => prev.map((order) => (order.id === id ? { ...order, read: true } : order)));
  };

  const markAllAsRead = () => {
    setFreshOrders((prev) => prev.map((order) => ({ ...order, read: true })));
  };

  const unreadCount = freshOrders.filter((order) => !order.read).length + (payoutsDue.count > 0 ? 1 : 0);

  const getIconForType = (type) => {
    switch (type) {
      case "new":
        return <FiShoppingCart className="text-teal-600 dark:text-teal-400" />;
      case "confirmed":
        return <FiCheckCircle className="text-emerald-500 dark:text-emerald-400" />;
      case "processing":
        return <FiPackage className="text-purple-500 dark:text-purple-400" />;
      case "shipped":
        return <FiClock className="text-amber-500 dark:text-amber-400" />;
      case "delivered":
        return <FiCheckCircle className="text-emerald-500 dark:text-emerald-400" />;
      default:
        return <FiBell className="text-teal-600 dark:text-teal-400" />;
    }
  };

  const getStatusColor = (type) => {
    switch (type) {
      case "new":
        return "border-l-4 border-l-teal-500";
      case "confirmed":
        return "border-l-4 border-l-emerald-500";
      case "processing":
        return "border-l-4 border-l-purple-500";
      case "shipped":
        return "border-l-4 border-l-amber-500";
      case "delivered":
        return "border-l-4 border-l-emerald-500";
      default:
        return "";
    }
  };

  const getInitials = (name) =>
    (name || "A")
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);

  const handleOrderClick = (order) => {
    markAsRead(order.id);
  };

  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return "Good morning";
    if (h < 17) return "Good afternoon";
    return "Good evening";
  };

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <header className="glass-strong sticky top-0 z-30 h-[72px] px-4 md:px-6 lg:px-8 flex items-center justify-between gap-4 border-x-0 border-t-0">
      {/* Left section: toggles + greeting */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          onClick={toggleSidebar}
          className="lg:hidden w-9 h-9 rounded-xl border border-teal-900/10 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-white/5 transition-colors"
          aria-label="Toggle sidebar"
        >
          <FiMenu size={18} />
        </button>

        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex w-9 h-9 rounded-xl border border-teal-900/10 dark:border-white/10 items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-teal-50 hover:text-[#0F766E] dark:hover:bg-white/5 transition-colors"
          title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isSidebarCollapsed ? <FiChevronRight size={18} /> : <FiChevronLeft size={18} />}
        </button>

        <div className="hidden md:block min-w-0">
          <div className="font-display text-lg font-bold tracking-tight leading-none truncate text-slate-900 dark:text-white">
            {getGreeting()},{" "}
            <span className="text-[#b3860f] dark:text-gold-400">
              {(adminData.name || "Admin").split(" ")[0]}
            </span>
          </div>
          <div className="text-[11px] mt-1 text-slate-500 dark:text-slate-400">{today}</div>
        </div>
      </div>

      {/* Right section */}
      <div className="flex items-center gap-2 shrink-0">
        {toggleTheme && (
          <button
            onClick={toggleTheme}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="w-9 h-9 rounded-xl border border-teal-900/10 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-teal-50 hover:text-[#0F766E] dark:hover:bg-white/5 transition-colors"
            aria-label="Toggle theme"
          >
            {darkMode ? <FiSun size={16} /> : <FiMoon size={16} />}
          </button>
        )}

        {/* Notifications Bell */}
        <div className="relative" ref={notificationsRef}>
          <button
            onClick={() => {
              setNotificationsOpen(!notificationsOpen);
              setIsOpen(false);
            }}
            className="relative w-9 h-9 rounded-xl border border-teal-900/10 dark:border-white/10 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-teal-50 hover:text-[#0F766E] dark:hover:bg-white/5 transition-colors"
            aria-label="Notifications"
          >
            <FiBell size={16} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-sm">
                {unreadCount}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -10, scale: 0.95 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                className="fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[76px] sm:top-auto sm:mt-2 sm:w-88 glass-strong rounded-2xl shadow-2xl overflow-hidden z-50"
              >
                <div className="px-4 py-3 border-b border-teal-900/10 dark:border-white/10 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <h3 className="font-display font-bold text-sm text-slate-800 dark:text-white">
                      Fresh Orders
                    </h3>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-bold bg-teal-50 text-[#0F766E] dark:bg-teal-900/40 dark:text-teal-300 px-2 py-0.5 rounded-full">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={fetchFreshOrders}
                      disabled={loading}
                      className="p-1 text-slate-500 hover:text-[#0F766E] transition-colors"
                      title="Refresh orders"
                    >
                      <FiRefreshCw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                    {unreadCount > 0 && (
                      <button
                        onClick={markAllAsRead}
                        className="text-xs font-semibold text-[#0F766E] dark:text-teal-400 hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                </div>

                {payoutsDue.count > 0 && (
                  <a
                    href="/admin/payouts/weekly"
                    className="block px-4 py-3 border-b border-teal-900/10 dark:border-white/10 border-l-4 border-l-amber-500 bg-amber-50/70 dark:bg-amber-900/20 hover:bg-amber-100/70 dark:hover:bg-amber-900/30 transition-colors"
                  >
                    <div className="flex items-start gap-3">
                      <FiDollarSign className="text-amber-600 mt-0.5 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white">
                          Weekly payouts due: {payoutsDue.count}
                        </p>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                          ₹{payoutsDue.amount.toLocaleString("en-IN", { maximumFractionDigits: 2 })} to sellers & drivers — tap to pay
                        </p>
                      </div>
                    </div>
                  </a>
                )}

                <div className="max-h-96 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
                  {loading ? (
                    <div className="p-6 flex flex-col items-center justify-center">
                      <Loader size="sm" />
                      <p className="text-xs text-slate-500 mt-2">Loading fresh orders...</p>
                    </div>
                  ) : error ? (
                    <div className="p-4 text-center">
                      <FiAlertTriangle className="text-amber-500 mx-auto mb-2" size={20} />
                      <p className="text-xs text-rose-500">Failed to load orders</p>
                      <button onClick={fetchFreshOrders} className="text-xs text-[#0F766E] hover:underline mt-1">
                        Try again
                      </button>
                    </div>
                  ) : freshOrders.length > 0 ? (
                    freshOrders.map((order) => (
                      <div
                        key={order.id}
                        onClick={() => handleOrderClick(order)}
                        className={`px-4 py-3 hover:bg-teal-50/50 dark:hover:bg-white/5 cursor-pointer transition-colors ${getStatusColor(order.type)} ${
                          !order.read ? "bg-teal-50/30 dark:bg-teal-900/10" : ""
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="mt-0.5">{getIconForType(order.type)}</div>
                          <div className="flex-1 min-w-0">
                            <p className={`text-xs font-semibold ${!order.read ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-300"}`}>
                              {order.text}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{order.details}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{order.time}</p>
                          </div>
                          {!order.read && <div className="w-2 h-2 bg-[#0F766E] rounded-full mt-1.5 shrink-0" />}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center">
                      <FiCheckCircle className="text-emerald-500 mx-auto mb-2" size={24} />
                      <p className="text-xs text-slate-500">No fresh orders at the moment</p>
                    </div>
                  )}
                </div>

                {freshOrders.length > 0 && (
                  <div className="px-4 py-2.5 border-t border-teal-900/10 dark:border-white/10 text-center">
                    <button
                      onClick={() => {
                        setNotificationsOpen(false);
                        window.location.href = "/admin/orders";
                      }}
                      className="text-xs font-semibold text-[#0F766E] dark:text-teal-400 hover:underline"
                    >
                      View all orders
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User profile + sign out */}
        <div className="flex items-center gap-3 pl-3 ml-1 border-l border-teal-900/10 dark:border-white/10">
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => {
                setIsOpen(!isOpen);
                setNotificationsOpen(false);
              }}
              className="flex items-center gap-2.5 text-left rounded-xl p-1 hover:bg-teal-50/60 dark:hover:bg-white/5 transition-colors"
              aria-label="Account menu"
            >
              <div className="p-px rounded-xl bg-teal-500/40">
                <div className="w-9 h-9 rounded-[10px] flex items-center justify-center font-display font-bold text-sm bg-white dark:bg-slate-900 text-[#0F766E] dark:text-teal-300">
                  {getInitials(adminData.name)}
                </div>
              </div>
              <div className="hidden xl:block">
                <span className="text-xs font-bold block leading-none text-slate-800 dark:text-white">
                  {adminData.name}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 block">
                  {adminData.email || "Administrator"}
                </span>
              </div>
              <FiChevronDown className="hidden sm:block w-3.5 h-3.5 text-slate-400" />
            </button>

            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ opacity: 0, y: -10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -10, scale: 0.95 }}
                  transition={{ duration: 0.18, ease: "easeOut" }}
                  className="absolute right-0 mt-2 w-56 glass-strong rounded-2xl shadow-2xl overflow-hidden z-50"
                >
                  <div className="px-4 py-3 border-b border-teal-900/10 dark:border-white/10">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">{adminData.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{adminData.email}</p>
                  </div>
                  <div className="p-1.5">
                    <button
                      onClick={() => {
                        setIsOpen(false);
                        window.location.href = "/admin/settings/app-version";
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-teal-50 dark:hover:bg-white/5"
                    >
                      <FiSettings size={14} /> Settings
                    </button>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-900/20"
                    >
                      <FiLogOut size={14} /> Sign Out
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={handleLogout}
            title="Sign Out"
            className="hidden sm:flex w-9 h-9 rounded-xl border border-teal-900/10 dark:border-white/10 items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-900/20 transition-colors"
          >
            <FiLogOut size={16} />
          </button>
        </div>
      </div>
    </header>
  );
}
