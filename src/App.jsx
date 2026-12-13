import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import { PERMISSIONS } from "./config/permissions";
import LoginPage from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import UsersPage from "./pages/UsersPage";
import ProductsPage from "./pages/product/ProductsPage";
import CreateProductPage from "./pages/product/CreateProduct";
import DashboardLayout from "../src/pages/Dashboard";
import CategoriesPage from "./pages/CategoryPage";
import SubcategoriesPage from "./pages/SubcategoryPage";
import CreatePromotorPage from "./pages/promotor/CreatePromotor";
import PromotorPage from "./pages/promotor/PromotorPage";
import EditPromotorPage from "./pages/promotor/EditPromotor";
import WareHouseList from "./pages/warehouse/WareHouseList";
import CreateWarehouse from "./pages/warehouse/CreateWarehouse";
import EditWareHouse from "./pages/warehouse/EditWarehouse";
import DriverList from "./pages/deliveryboy/DeliveryBoyList";
import EditDriver from "./pages/deliveryboy/EditDriver";
import OrderList from "./pages/orders/Orders";
import Banners from "./pages/banners/Banners";
import HomeSectionsPage from "./pages/homeSections/HomeSectionsPage";
import WhatsappInboxPage from "./pages/whatsapp/WhatsappInboxPage";
import MarketingPage from "./pages/marketing/MarketingPage";
import Coupon from "./pages/coupon-code/CouponCode";
import Discounts from "./pages/discounts/page";
import SellerPage from "./pages/sellers/SellerPage";
import ShopsPage from "./pages/shops/ShopsPage";

import TermsAndConditions from "./pages/terms/TermsAndConditions";
import AdminManagement from "./pages/admin/AdminManagement";
import AdminForm from "./pages/admin/AdminForm";
import RoleManagement from "./pages/roles/RoleManagement";
import RoleForm from "./pages/roles/RoleForm";
import PromotorPayouts from "./pages/payouts/PromotorPayouts";
import SellerPayouts from "./pages/payouts/SellerPayouts";
import WeeklySettlements from "./pages/payouts/WeeklySettlements";
import OnlinePay from "./pages/online-pay/OnlinePay";
import DriverPayouts from "./pages/payouts/DriverPayout";
import PopupManagement from "./pages/popup/PopupManagement";
import NotificationsPage from "./pages/notifications/NotificationsPage";
import AnalyticsDashboard from "./pages/analytics/AnalyticsDashboard";
import LiveMapPage from "./pages/analytics/LiveMapPage";
import ContactPage from "./pages/contact/ContactPage";
import ScratchCardsPage from "./pages/scratch-cards/ScratchCardsPage";
import ReportsPage from "./pages/reports/Reports";
import PasswordPage from "./pages/password/PasswordPage";
import PaymentSettings from "./pages/settings/PaymentSettings";
import AppVersionSettings from "./pages/settings/AppVersionSettings";
import ReferralsPage from "./pages/referrals/ReferralsPage";

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<LoginPage />} />

        <Route element={<DashboardLayout />}>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DASHBOARD_VIEW}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.USERS_VIEW}>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/products"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.PRODUCTS_VIEW}>
                <ProductsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/createProduct"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.PRODUCTS_CREATE}>
                <CreateProductPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.CATEGORIES_VIEW}>
                <CategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/subcategories"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.SUBCATEGORIES_VIEW}>
                <SubcategoriesPage />
              </ProtectedRoute>
            }
          />

          {/* Promotors */}

          <Route
            path="/admin/promotors"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.PROMOTORS_VIEW}>
                <PromotorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/create-promotor"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.PROMOTORS_CREATE}>
                <CreatePromotorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/edit-promotor/:id"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.PROMOTORS_EDIT}>
                <EditPromotorPage />
              </ProtectedRoute>
            }
          />

          {/* Warehouse */}

          <Route
            path="/admin/warehouses"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.WAREHOUSES_VIEW}>
                <WareHouseList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/agents"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.WAREHOUSES_VIEW}>
                <WareHouseList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/create-warehouse"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.WAREHOUSES_CREATE}>
                <CreateWarehouse />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/edit-warehouse/:id"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.WAREHOUSES_EDIT}>
                <EditWareHouse />
              </ProtectedRoute>
            }
          />

          {/* Delivery Boy */}

          <Route
            path="/admin/drivers"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DRIVERS_VIEW}>
                <DriverList />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/create-driver"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DRIVERS_CREATE}>
                <EditDriver />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/edit-driver/:id"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DRIVERS_EDIT}>
                <EditDriver />
              </ProtectedRoute>
            }
          />

          {/* Orders */}

          <Route
            path="/admin/orders"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.ORDERS_VIEW}>
                <OrderList />
              </ProtectedRoute>
            }
          />


          <Route
            path="/admin/online-pay"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.ORDERS_VIEW}>
                <OnlinePay />
              </ProtectedRoute>
            }
          />


          <Route
            path="/admin/banners"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.BANNERS_VIEW}>
                <Banners />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/home-sections"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.BANNERS_VIEW}>
                <HomeSectionsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/whatsapp"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.WHATSAPP_VIEW}>
                <WhatsappInboxPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/marketing"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.MARKETING_VIEW}>
                <MarketingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/coupons"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.COUPONS_VIEW}>
                <Coupon />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/discounts"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DISCOUNTS_VIEW}>
                <Discounts />
              </ProtectedRoute>
            }
          />

          {/* Sellers */}

          <Route
            path="/admin/sellers"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.SELLERS_VIEW}>
                <SellerPage />
              </ProtectedRoute>
            }
          />

          {/* Shops */}

          <Route
            path="/admin/shops"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.SHOPS_VIEW}>
                <ShopsPage />
              </ProtectedRoute>
            }
          />

          {/* Terms and Conditions */}

          <Route
            path="/admin/terms"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.TERMS_VIEW}>
                <TermsAndConditions />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/admins"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <AdminManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/create-admin"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <AdminForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/edit-admin/:id"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <AdminForm />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/roles"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <RoleManagement />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/create-role"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <RoleForm />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/edit-role/:id"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <RoleForm />
              </ProtectedRoute>
            }
          />
          {/* Payouts */}
          <Route
            path="/admin/payouts/promotors"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.PROMOTORS_VIEW}>
                <PromotorPayouts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payouts/weekly"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.SELLERS_VIEW}>
                <WeeklySettlements />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payouts/sellers"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.SELLERS_VIEW}>
                <SellerPayouts />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.REPORTS_VIEW}>
                <ReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/payouts/driver"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DRIVERS_VIEW}>
                <DriverPayouts />
              </ProtectedRoute>
            }
          />

          {/* Website Analytics */}
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DASHBOARD_VIEW}>
                <AnalyticsDashboard />
              </ProtectedRoute>
            }
          />

          {/* Live Activity Map */}
          <Route
            path="/admin/live-map"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.DASHBOARD_VIEW}>
                <LiveMapPage />
              </ProtectedRoute>
            }
          />

          {/* Popup Management */}
          <Route
            path="/admin/popups"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.POPUPS_VIEW}>
                <PopupManagement />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/notifications"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.POPUPS_VIEW}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />

          {/* Contact Us */}
          <Route
            path="/admin/contacts"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.CONTACTS_VIEW}>
                <ContactPage />
              </ProtectedRoute>
            }
          />

          {/* Scratch Cards */}
          <Route
            path="/admin/scratch-cards"
            element={
              <ProtectedRoute requiredPermission={[PERMISSIONS.SCRATCH_CARDS_VIEW, PERMISSIONS.PRODUCTS_VIEW]}>
                <ScratchCardsPage />
              </ProtectedRoute>
            }
          />

          {/* Password Management */}
          <Route
            path="/admin/passwords"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <PasswordPage />
              </ProtectedRoute>
            }
          />

          {/* Payment Settings */}
          <Route
            path="/admin/payment-settings"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <PaymentSettings />
              </ProtectedRoute>
            }
          />

          {/* App Version / Force Update Settings */}
          <Route
            path="/admin/app-version"
            element={
              <ProtectedRoute requireSuperAdmin={true}>
                <AppVersionSettings />
              </ProtectedRoute>
            }
          />

          {/* Referrals */}
          <Route
            path="/admin/referrals"
            element={
              <ProtectedRoute requiredPermission={PERMISSIONS.USERS_VIEW}>
                <ReferralsPage />
              </ProtectedRoute>
            }
          />

        </Route>
      </Routes>
    </Router>
  );
}

export default App;