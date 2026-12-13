import { useState, useEffect, useMemo } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import Logo from "../../assets/images/logo.png";
import usePermissions from "../../hooks/usePermissions";
import { PERMISSIONS } from "../../config/permissions";
import {
  FiHome,
  FiUsers,
  FiPackage,
  FiTruck,
  FiCreditCard,
  FiSmartphone,
  FiLogOut,
  FiChevronDown,
  FiUserCheck,
  FiShoppingBag,
  FiArchive,
  FiImage,
  FiTag,
  FiGift,
  FiShoppingCart,
  FiFileText,
  FiShield,
  FiDollarSign,
  FiTrendingUp,
  FiBriefcase,
  FiBarChart2,
  FiSettings,
  FiLayers,
  FiGrid,
  FiBell,
  FiMail,
  FiLock,
  FiMessageCircle,
  FiClock,
  FiCalendar,
  FiMapPin,
} from "react-icons/fi";

const Sidebar = ({ isOpen, onClose, isCollapsed }) => {
  // Pending weekly settlements, shown as a count next to "Weekly Settlements".
  const [payoutsDueCount, setPayoutsDueCount] = useState(0);
  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem("adminToken") || localStorage.getItem("token");
        const res = await fetch(
          `${(import.meta.env.DEV ? import.meta.env.VITE_BASE_URL : null) || "https://admin.gmkart.com/proxy"}/api/admin/settlements?status=pending&limit=1`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) return;
        const data = await res.json();
        setPayoutsDueCount((data.pending?.seller?.count || 0) + (data.pending?.driver?.count || 0));
      } catch (_) { /* badge is optional */ }
    };
    load();
    const t = setInterval(load, 120000);
    return () => clearInterval(t);
  }, []);
  const location = useLocation();
  const navigate = useNavigate();
  const pathname = location.pathname;
  const { isSuperAdmin, hasPermission } = usePermissions();

  const [expandedCategories, setExpandedCategories] = useState(new Set());

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const allMenuCategories = [
    {
      name: "Overview",
      icon: <FiHome className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Dashboard",
          path: "/dashboard",
          icon: <FiBarChart2 className="w-4 h-4" />,
          permission: PERMISSIONS.DASHBOARD_VIEW,
        },
        {
          name: "Analytics",
          path: "/admin/analytics",
          icon: <FiBarChart2 className="w-4 h-4" />,
          permission: PERMISSIONS.DASHBOARD_VIEW,
        },
        {
          name: "Live Users",
          path: "/admin/live-map",
          icon: <FiMapPin className="w-4 h-4" />,
          permission: PERMISSIONS.DASHBOARD_VIEW,
        },
        {
          name: "Reports",
          path: "/admin/reports",
          icon: <FiBarChart2 className="w-4 h-4" />,
          permission: PERMISSIONS.REPORTS_VIEW,
        },
      ]
    },
    {
      name: "Management",
      icon: <FiBriefcase className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Users",
          path: "/admin/users",
          icon: <FiUsers className="w-4 h-4" />,
          permission: PERMISSIONS.USERS_VIEW,
        },
        {
          name: "Referrals",
          path: "/admin/referrals",
          icon: <FiGift className="w-4 h-4" />,
          permission: PERMISSIONS.USERS_VIEW,
        },
        {
          name: "Products",
          path: "/admin/products",
          icon: <FiShoppingBag className="w-4 h-4" />,
          permission: PERMISSIONS.PRODUCTS_VIEW,
        },
        {
          name: "Categories",
          path: "/admin/categories",
          icon: <FiLayers className="w-4 h-4" />,
          permission: PERMISSIONS.CATEGORIES_VIEW,
        },
        {
          name: "Subcategories",
          path: "/admin/subcategories",
          icon: <FiGrid className="w-4 h-4" />,
          permission: PERMISSIONS.SUBCATEGORIES_VIEW,
        },
      ]
    },
    {
      name: "Operations",
      icon: <FiPackage className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Orders",
          icon: <FiPackage className="w-4 h-4" />,
          path: "/admin/orders",
          permission: PERMISSIONS.ORDERS_VIEW,
        },
        {
          name: "Online payments",
          icon: <FiPackage className="w-4 h-4" />,
          path: "/admin/online-pay",
          permission: PERMISSIONS.ORDERS_VIEW,
        },
        {
          name: "Delivery Agents",
          path: "/admin/drivers",
          icon: <FiTruck className="w-4 h-4" />,
          permission: PERMISSIONS.DRIVERS_VIEW,
        },
        {
          name: "Warehouses",
          path: "/admin/warehouses",
          icon: <FiArchive className="w-4 h-4" />,
          permission: PERMISSIONS.WAREHOUSES_VIEW,
        },
      ]
    },
    {
      name: "Marketing",
      icon: <FiTrendingUp className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Marketing Hub",
          path: "/admin/marketing",
          icon: <FiTrendingUp className="w-4 h-4" />,
          permission: PERMISSIONS.MARKETING_VIEW,
        },
        {
          name: "Social Posts & AI",
          path: "/admin/marketing?tab=posts",
          icon: <FiImage className="w-4 h-4" />,
          permission: PERMISSIONS.MARKETING_VIEW,
        },
        {
          name: "Auto-Post Scheduler",
          path: "/admin/marketing?tab=autopost",
          icon: <FiClock className="w-4 h-4" />,
          permission: PERMISSIONS.MARKETING_VIEW,
        },
        {
          name: "Scheduled Posts Queue",
          path: "/admin/marketing?tab=scheduled",
          icon: <FiCalendar className="w-4 h-4" />,
          permission: PERMISSIONS.MARKETING_VIEW,
        },
        {
          name: "WhatsApp Inbox",
          path: "/admin/marketing?tab=whatsapp",
          icon: <FiMessageCircle className="w-4 h-4" />,
          permission: PERMISSIONS.WHATSAPP_VIEW,
        },
        {
          name: "Notifications",
          path: "/admin/marketing?tab=notifications",
          icon: <FiBell className="w-4 h-4" />,
          permission: PERMISSIONS.POPUPS_VIEW,
        },
        {
          name: "Coupon Codes",
          path: "/admin/marketing?tab=coupons",
          icon: <FiTag className="w-4 h-4" />,
          permission: PERMISSIONS.COUPONS_VIEW,
        },
        {
          name: "Banners",
          path: "/admin/marketing?tab=banners",
          icon: <FiImage className="w-4 h-4" />,
          permission: PERMISSIONS.BANNERS_VIEW,
        },
        {
          name: "Discounts",
          path: "/admin/discounts",
          icon: <FiGift className="w-4 h-4" />,
          permission: PERMISSIONS.DISCOUNTS_VIEW,
        },
        {
          name: "Home Sections",
          path: "/admin/home-sections",
          icon: <FiGrid className="w-4 h-4" />,
          permission: PERMISSIONS.BANNERS_VIEW,
        },
        {
          name: "Popups",
          path: "/admin/popups",
          icon: <FiBell className="w-4 h-4" />,
          permission: PERMISSIONS.POPUPS_VIEW,
        },
        {
          name: "Scratch Cards",
          path: "/admin/scratch-cards",
          icon: <FiGift className="w-4 h-4" />,
          permission: [PERMISSIONS.SCRATCH_CARDS_VIEW, PERMISSIONS.PRODUCTS_VIEW],
        }
      ]
    },
    {
      name: "Business",
      icon: <FiBriefcase className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Sellers",
          path: "/admin/sellers",
          icon: <FiShoppingCart className="w-4 h-4" />,
          permission: PERMISSIONS.SELLERS_VIEW,
        },
        {
          name: "Shops",
          path: "/admin/shops",
          icon: <FiBriefcase className="w-4 h-4" />,
          permission: PERMISSIONS.SHOPS_VIEW,
        },
        {
          name: "Promotors",
          path: "/admin/promotors",
          icon: <FiUserCheck className="w-4 h-4" />,
          permission: PERMISSIONS.PROMOTORS_VIEW,
        },
      ]
    },
    {
      name: "Finance",
      icon: <FiDollarSign className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Weekly Settlements",
          path: "/admin/payouts/weekly",
          icon: <FiDollarSign className="w-4 h-4" />,
          permission: PERMISSIONS.SELLERS_VIEW,
        },
        {
          name: "Promotor Payouts",
          path: "/admin/payouts/promotors",
          icon: <FiDollarSign className="w-4 h-4" />,
          permission: PERMISSIONS.PROMOTORS_VIEW,
        },
        {
          name: "Seller Payouts",
          path: "/admin/payouts/sellers",
          icon: <FiDollarSign className="w-4 h-4" />,
          permission: PERMISSIONS.SELLERS_VIEW,
        },
        {
          name: "Driver Payouts",
          path: "/admin/payouts/driver",
          icon: <FiDollarSign className="w-4 h-4" />,
          permission: PERMISSIONS.DRIVERS_VIEW,
        },
      ]
    },
    {
      name: "Support",
      icon: <FiMail className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Contact Us",
          path: "/admin/contacts",
          icon: <FiMail className="w-4 h-4" />,
          permission: PERMISSIONS.CONTACTS_VIEW,
        }
      ]
    },
    {
      name: "Legal",
      icon: <FiFileText className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Policies",
          path: "/admin/terms",
          icon: <FiFileText className="w-4 h-4" />,
          permission: PERMISSIONS.TERMS_VIEW,
        }
      ]
    },
    ...(isSuperAdmin() ? [{
      name: "System",
      icon: <FiSettings className="w-3.5 h-3.5" />,
      items: [
        {
          name: "Admin Management",
          path: "/admin/admins",
          icon: <FiShield className="w-4 h-4" />,
          permission: null,
        },
        {
          name: "Role Management",
          path: "/admin/roles",
          icon: <FiShield className="w-4 h-4" />,
          permission: null,
        },
        {
          name: "Password Management",
          path: "/admin/passwords",
          icon: <FiLock className="w-4 h-4" />,
          permission: null,
        },
        {
          name: "Payment Settings",
          path: "/admin/payment-settings",
          icon: <FiCreditCard className="w-4 h-4" />,
          permission: null,
        },
        {
          name: "App Version / Force Update",
          path: "/admin/app-version",
          icon: <FiSmartphone className="w-4 h-4" />,
          permission: null,
        },
      ]
    }] : [])
  ];

  // Filter menu items based on permissions
  const menuCategories = useMemo(() => {
    return allMenuCategories
      .map(category => ({
        ...category,
        items: category.items.filter(item => {
          if (!item.permission) return true;
          return hasPermission(item.permission);
        })
      }))
      .filter(category => category.items.length > 0);
  }, [hasPermission, isSuperAdmin]);

  // Only the category containing the current page starts expanded —
  // everything else stays collapsed so the sidebar shows section
  // headers instead of every item at once.
  useEffect(() => {
    for (const category of menuCategories) {
      if (category.items.some(item => pathname.startsWith(item.path))) {
        setExpandedCategories(prev => new Set(prev).add(category.name));
        break;
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  const toggleCategory = (name) => {
    setExpandedCategories(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleLinkClick = () => {
    if (window.innerWidth < 1024 && onClose) {
      onClose();
    }
  };

  return (
    <>
      <style jsx>{`
        .custom-scrollbar {
          scrollbar-width: thin;
          scrollbar-color: rgba(148, 163, 184, 0.3) transparent;
        }

        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
          border-radius: 2px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(100, 116, 139, 0.2);
          border-radius: 2px;
          transition: background-color 0.2s ease;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.35);
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:active {
          background: rgba(255, 255, 255, 0.5);
        }

        .text-2xs {
          font-size: 0.65rem;
          line-height: 1rem;
        }
      `}</style>

      {/* Mobile backdrop — dims the page and lets you tap outside to close */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 h-full z-50 select-none text-black dark:text-white
          bg-[#f3bf2e] dark:bg-gradient-to-b dark:from-[#0F1A1C] dark:via-[#0E1719] dark:to-[#0C1416] dark:border-r dark:border-white/5
          shadow-lg shadow-black/10
          transition-all duration-300 ease-in-out
          w-[85vw] max-w-64
          ${isCollapsed ? 'lg:w-16' : 'lg:w-64'}
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        <div className="flex flex-col h-full">
          {/* Header with Logo (no background box) */}
          <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-black/10 dark:border-white/10">
            {!isCollapsed ? (
              <>
                <Link
                  to="/dashboard"
                  className="flex items-center gap-2.5 min-w-0"
                  onClick={handleLinkClick}
                >
                  <img
                    src={Logo}
                    alt="GMKart Admin"
                    className="h-8 w-auto object-contain"
                  />
                </Link>
                <span className="px-2 py-0.5 rounded-full bg-black/10 dark:bg-white/15 text-[9px] font-bold tracking-widest uppercase text-black/80 dark:text-white/90 shrink-0">
                  Admin
                </span>
              </>
            ) : (
              <Link to="/dashboard" className="flex items-center justify-center w-full py-0.5" onClick={handleLinkClick}>
                <div className="bg-black text-white dark:bg-gold-500 dark:text-black rounded-xl p-2 shadow-sm">
                  <FiHome className="w-4 h-4" />
                </div>
              </Link>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 min-h-0 overflow-y-auto custom-scrollbar py-3 px-3 space-y-1">
            {menuCategories.map((category) => {
              const isCategoryActive = category.items.some(item => pathname.startsWith(item.path));
              const isExpanded = expandedCategories.has(category.name);
              const showItems = isCollapsed || isExpanded;

              return (
                <div key={category.name} className="space-y-0.5 mb-1.5">
                  {/* Category Header — click to expand/collapse its items */}
                  {!isCollapsed && (
                    <button
                      type="button"
                      onClick={() => toggleCategory(category.name)}
                      aria-expanded={isExpanded}
                      className={`w-full flex items-center justify-between px-3 py-1.5 rounded-xl text-[13px] transition-colors ${
                        isCategoryActive && !isExpanded
                          ? 'font-semibold text-black bg-white/60 dark:text-white dark:bg-white/[0.08]'
                          : 'font-medium text-black/80 hover:text-black hover:bg-white/30 dark:text-white/85 dark:hover:text-white dark:hover:bg-white/10'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-6 h-6 shrink-0 rounded-lg flex items-center justify-center ${
                            isCategoryActive && !isExpanded
                              ? 'bg-black text-white dark:bg-gold-500 dark:text-black'
                              : 'bg-black/10 text-black dark:bg-white/10 dark:text-white'
                          }`}
                        >
                          {category.icon}
                        </span>
                        <span className="truncate">{category.name}</span>
                      </span>
                      <FiChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : 'rotate-0'
                        }`}
                      />
                    </button>
                  )}

                  {/* Category Items */}
                  <div
                    className={`
                      overflow-hidden transition-all duration-300 ease-in-out
                      ${showItems ? 'max-h-[600px] opacity-100' : 'max-h-0 opacity-0'}
                    `}
                  >
                    <div className={!isCollapsed ? "ml-5 mt-0.5 pl-2.5 space-y-0.5 border-l border-black/15 dark:border-white/20" : "space-y-1"}>
                      {category.items.map((item) => {
                        const [itemBase, itemQuery] = item.path.split('?');
                        const isActive = itemQuery
                          ? (pathname === itemBase && location.search.includes(itemQuery))
                          : (pathname === item.path && !location.search) || (item.path !== '/dashboard' && pathname.startsWith(item.path) && !location.search);
                        return (
                          <Link
                            key={item.name}
                            to={item.path}
                            onClick={handleLinkClick}
                            title={isCollapsed ? item.name : undefined}
                            className={`
                              w-full flex items-center ${isCollapsed ? 'justify-center px-2 py-2' : 'gap-2.5 px-2.5 py-1.5'} rounded-xl text-[13px]
                              transition-colors duration-150
                              ${isActive
                                ? "font-semibold text-black bg-white shadow-sm dark:text-white dark:bg-white/[0.1]"
                                : "font-medium text-black/75 hover:text-black hover:bg-white/40 dark:text-white/80 dark:hover:text-white dark:hover:bg-white/10"
                              }
                            `}
                          >
                            <span
                              className={`w-6 h-6 shrink-0 rounded-lg flex items-center justify-center transition-colors ${
                                isActive
                                  ? 'bg-black text-white dark:bg-gold-500 dark:text-black shadow-sm'
                                  : 'bg-black/10 text-black/80 dark:bg-white/10 dark:text-white/90'
                              }`}
                            >
                              {item.icon}
                            </span>
                            {!isCollapsed && <span className="truncate">{item.name}</span>}
                            {item.path === "/admin/payouts/weekly" && payoutsDueCount > 0 && (
                              <span className={`${isCollapsed ? "absolute ml-6 -mt-6" : "ml-auto"} min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center`}>
                                {payoutsDueCount}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>

          {/* Bottom section */}
          <div className="p-3.5 border-t border-black/10 dark:border-white/15">
            <button
              onClick={() => {
                handleLogout();
                handleLinkClick();
              }}
              title={isCollapsed ? 'Logout' : undefined}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2' : 'justify-center px-3'} py-2 rounded-xl text-xs font-semibold
                bg-black hover:bg-gray-900 text-white
                transition-all duration-150 active:scale-[0.98] group`}
            >
              <FiLogOut className={`${isCollapsed ? '' : 'mr-2'} w-4 h-4 shrink-0`} />
              {!isCollapsed && <span>Sign Out</span>}
            </button>

            {!isCollapsed && (
              <div className="mt-2.5 text-center">
                <p className="text-2xs font-medium text-black/50 dark:text-white/50">GMKart Admin · © {new Date().getFullYear()}</p>
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
