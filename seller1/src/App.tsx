import React from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import SellerRegistrationPage from './pages/sellerloginragistration/SellerRegistrationPage';
import SellerLoginPage from './pages/sellerloginragistration/SellerLoginPage';
import OTPVerificationPage from './pages/sellerloginragistration/OTPVerificationPage';
import SellerLayout from './components/layout/SellerLayout';
import DashboardOverviewPage from './pages/dashboard/DashboardOverviewPage';
import { Toaster } from 'react-hot-toast';

// Feature Pages
import AddProductPage from './pages/productmanagement/addproduct';
import ProductShowPage from './pages/productmanagement/productshow';
import OrdersPage from './pages/orders/OrdersPage';
import OrderDetailsPage from './pages/orders/OrderDetailsPage';
import CustomersPage from './pages/customers/CustomersPage';
import BookingsPage from './pages/bookings/BookingsPage';
import BookingDetailsPage from './pages/bookings/BookingDetailsPage';
import PaymentsPage from './pages/payments/PaymentsPage';
import PaymentTransactionsPage from './pages/payments/PaymentTransactionsPage';
import PaymentPayoutsPage from './pages/payments/PaymentPayoutsPage';
import PaymentSettingsPage from './pages/payments/PaymentSettingsPage';
import ShopReviewsRatingsPage from './pages/reviews/ShopReviewsRatingsPage';
import ProductReviewsRatingsPage from './pages/reviews/ProductReviewsRatingsPage';
import ServiceReviewsRatingsPage from './pages/reviews/ServiceReviewsRatingsPage';
import ProviderReviewsRatingsPage from './pages/reviews/ProviderReviewsRatingsPage';
import AccReviewPage from './pages/settings/AccReviewPage';
import ReportsPage from './pages/reports/ReportsPage';
import AnalyticsDashboard from './pages/analytics/AnalyticsDashboard';
import AnalyticsPerformancePage from './pages/analytics/AnalyticsPerformancePage';
import ProductBestsellersPage from './pages/analytics/ProductBestsellersPage';
import ProductMovementPage from './pages/analytics/ProductMovementPage';
import ProductCartPage from './pages/analytics/ProductCartPage';
import ServiceCompletionPage from './pages/analytics/ServiceCompletionPage';
import ServiceRetentionPage from './pages/analytics/ServiceRetentionPage';
import InventoryManagementPage from './pages/inventory/InventoryManagementPage';
import InventorySkuPage from './pages/inventory/InventorySkuPage';
import AddServicePage from './pages/servicemanagement/addservice';
import ServicesPage from './pages/servicemanagement/servicesshow';
import ServicePricingPoliciesPage from './pages/servicemanagement/ServicePricingPoliciesPage';
import ServicePackagesManagementPage from './pages/servicemanagement/ServicePackagesManagementPage';
import ServiceCategoriesPage from './pages/servicemanagement/ServiceCategoriesPage';
import DashboardStatsPage from './pages/dashboard/DashboardStatsPage';

// Manufacturer Pages
import DistributorManagement from './pages/manufacturer/DistributorManagement';
import WarehouseManagement from './pages/manufacturer/WarehouseManagement';
import BulkOrderRequests from './pages/manufacturer/BulkOrderRequests';

// Service Pages
import AvailabilityCalendar from './pages/services/AvailabilityCalendar';
import ServiceAreas from './pages/services/ServiceAreas';
import CalendarHoursPage from './pages/services/CalendarHoursPage';
import CalendarHolidaysPage from './pages/services/CalendarHolidaysPage';
import CalendarViewPage from './pages/services/CalendarViewPage';

// Digital Pages
import DigitalProductsPage from './pages/digital/DigitalProductsPage';
import DownloadsPage from './pages/digital/DownloadsPage';
import LicenseManagement from './pages/digital/LicenseManagement';

// Additional Pages
import MessagesPage from './pages/communication/MessagesPage';
import ShippingPage from './pages/shipping/ShippingPage';
import ShippingPartnersPage from './pages/shipping/ShippingPartnersPage';
import ShippingTrackingPage from './pages/shipping/ShippingTrackingPage';
import ShippingReturnsPage from './pages/shipping/ShippingReturnsPage';
import PromotionsPage from './pages/marketing/PromotionsPage';
import PromotionsCouponsPage from './pages/marketing/PromotionsCouponsPage';
import PromotionsFlashSalesPage from './pages/marketing/PromotionsFlashSalesPage';
import PromotionsCampaignsPage from './pages/marketing/PromotionsCampaignsPage';
import ProductPerformancePage from './pages/analytics/ProductPerformancePage';
import ServicePerformancePage from './pages/analytics/ServicePerformancePage';
import PortfolioPage from './pages/portfolio/PortfolioPage';
import PortfolioSamplesPage from './pages/portfolio/PortfolioSamplesPage';
import PortfolioCertificationsPage from './pages/portfolio/PortfolioCertificationsPage';
import PortfolioExperiencePage from './pages/portfolio/PortfolioExperiencePage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import InquiriesPage from './pages/inquiries/InquiriesPage';
import Profileinfo from './pages/settings/Profileinfo';
import SpaceShopinfo from './pages/settings/SpaceShopinfo';
import BusinessDetailsPage from './pages/settings/BusinessDetailsPage';
import BankDetailsPage from './pages/settings/BankDetailsPage';
import SecurityPage from './pages/settings/SecurityPage';

// Delivery Fleet Pages (Goods & Hybrid sellers)
import DeliveryAgentsPage from './pages/fleet/DeliveryAgentsPage';
import DeliveryApplicationsPage from './pages/fleet/DeliveryApplicationsPage';
import DeliveryAssignmentsPage from './pages/fleet/DeliveryAssignmentsPage';
import DeliveryAnalyticsPage from './pages/fleet/DeliveryAnalyticsPage';

// Service Workforce Pages (Service & Hybrid sellers)
import ServiceExecutorsPage from './pages/workforce/ServiceExecutorsPage';
import ServiceApplicationsPage from './pages/workforce/ServiceApplicationsPage';
import ServiceAssignmentsPage from './pages/workforce/ServiceAssignmentsPage';
import ServiceWorkforceAnalyticsPage from './pages/workforce/ServiceWorkforceAnalyticsPage';

const PlaceholderPage = ({ title }: { title: string }) => (
  <div className="p-8 text-center">
    <h1 className="text-2xl font-bold text-gray-900 mb-4">{title}</h1>
    <p className="text-gray-500">This page is under construction.</p>
  </div>
);

function App() {
  return (
    <HelmetProvider>
      <AuthProvider>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<Navigate to="/seller/login" replace />} />
          <Route path="/seller/register" element={<SellerRegistrationPage />} />
          <Route path="/seller/login" element={<SellerLoginPage />} />
          <Route path="/seller/verify" element={<OTPVerificationPage />} />
          
          {/* Protected Dashboard Routes */}
          <Route path="/seller" element={<ProtectedRoute><SellerLayout><DashboardOverviewPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/dashboard" element={<ProtectedRoute><SellerLayout><DashboardOverviewPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/stats" element={<ProtectedRoute><SellerLayout><DashboardStatsPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Products */}
          <Route path="/seller/products" element={<ProtectedRoute><SellerLayout><ProductShowPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/products/add" element={<ProtectedRoute><SellerLayout><AddProductPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/products/:id/edit" element={<ProtectedRoute><SellerLayout><AddProductPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Inventory */}
          <Route path="/seller/inventory" element={<ProtectedRoute><SellerLayout><InventoryManagementPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/inventory/sku" element={<ProtectedRoute><SellerLayout><InventorySkuPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Orders */}
          <Route path="/seller/orders" element={<ProtectedRoute><SellerLayout><OrdersPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/orders/:id" element={<ProtectedRoute><SellerLayout><OrderDetailsPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Services */}
          <Route path="/seller/services" element={<ProtectedRoute><SellerLayout><ServicesPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/services/add" element={<ProtectedRoute><SellerLayout><AddServicePage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/services/:id/edit" element={<ProtectedRoute><SellerLayout><AddServicePage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/services/categories" element={<ProtectedRoute><SellerLayout><ServiceCategoriesPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/services/pricing" element={<ProtectedRoute><SellerLayout><ServicePricingPoliciesPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/services/packages" element={<ProtectedRoute><SellerLayout><ServicePackagesManagementPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/calendar" element={<ProtectedRoute><SellerLayout><AvailabilityCalendar /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/calendar/hours" element={<ProtectedRoute><SellerLayout><CalendarHoursPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/calendar/holidays" element={<ProtectedRoute><SellerLayout><CalendarHolidaysPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/calendar/view" element={<ProtectedRoute><SellerLayout><CalendarViewPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/service-areas" element={<ProtectedRoute><SellerLayout><ServiceAreas /></SellerLayout></ProtectedRoute>} />
          
          {/* Bookings */}
          <Route path="/seller/bookings" element={<ProtectedRoute><SellerLayout><BookingsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/bookings/:id" element={<ProtectedRoute><SellerLayout><BookingDetailsPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Customers */}
          <Route path="/seller/customers" element={<ProtectedRoute><SellerLayout><CustomersPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Analytics & Reports */}
          <Route path="/seller/analytics" element={<ProtectedRoute><SellerLayout><AnalyticsDashboard /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/performance" element={<ProtectedRoute><SellerLayout><AnalyticsPerformancePage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/reports" element={<ProtectedRoute><SellerLayout><ReportsPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Manufacturer Specific */}
          <Route path="/seller/distributors" element={<ProtectedRoute><SellerLayout><DistributorManagement /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/warehouse" element={<ProtectedRoute><SellerLayout><WarehouseManagement /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/bulk-orders" element={<ProtectedRoute><SellerLayout><BulkOrderRequests /></SellerLayout></ProtectedRoute>} />
          
          {/* Account Review */}
          <Route path="/seller/account-review" element={<ProtectedRoute><SellerLayout><AccReviewPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Digital Specific */}
          <Route path="/seller/digital-products" element={<ProtectedRoute><SellerLayout><DigitalProductsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/downloads" element={<ProtectedRoute><SellerLayout><DownloadsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/licenses" element={<ProtectedRoute><SellerLayout><LicenseManagement /></SellerLayout></ProtectedRoute>} />
          
          {/* Communication */}
          <Route path="/seller/messages" element={<ProtectedRoute><SellerLayout><MessagesPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/communication" element={<Navigate to="/seller/messages" replace />} />
          <Route path="/seller/notifications" element={<ProtectedRoute><SellerLayout><NotificationsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/inquiries" element={<ProtectedRoute><SellerLayout><InquiriesPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Shipping & Marketing */}
          <Route path="/seller/shipping" element={<ProtectedRoute><SellerLayout><ShippingPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/shipping/partners" element={<ProtectedRoute><SellerLayout><ShippingPartnersPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/shipping/tracking" element={<ProtectedRoute><SellerLayout><ShippingTrackingPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/shipping/returns" element={<ProtectedRoute><SellerLayout><ShippingReturnsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/promotions" element={<ProtectedRoute><SellerLayout><PromotionsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/promotions/coupons" element={<ProtectedRoute><SellerLayout><PromotionsCouponsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/promotions/flash-sales" element={<ProtectedRoute><SellerLayout><PromotionsFlashSalesPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/promotions/campaigns" element={<ProtectedRoute><SellerLayout><PromotionsCampaignsPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Performance */}
          <Route path="/seller/analytics/products" element={<ProtectedRoute><SellerLayout><ProductPerformancePage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/products/bestsellers" element={<ProtectedRoute><SellerLayout><ProductBestsellersPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/products/movement" element={<ProtectedRoute><SellerLayout><ProductMovementPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/products/cart" element={<ProtectedRoute><SellerLayout><ProductCartPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/services" element={<ProtectedRoute><SellerLayout><ServicePerformancePage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/services/completion" element={<ProtectedRoute><SellerLayout><ServiceCompletionPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/analytics/services/retention" element={<ProtectedRoute><SellerLayout><ServiceRetentionPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/portfolio" element={<ProtectedRoute><SellerLayout><PortfolioPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/portfolio/samples" element={<ProtectedRoute><SellerLayout><PortfolioSamplesPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/portfolio/certifications" element={<ProtectedRoute><SellerLayout><PortfolioCertificationsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/portfolio/experience" element={<ProtectedRoute><SellerLayout><PortfolioExperiencePage /></SellerLayout></ProtectedRoute>} />
          
          {/* Others */}
          <Route path="/seller/payments" element={<ProtectedRoute><SellerLayout><PaymentsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/payments/transactions" element={<ProtectedRoute><SellerLayout><PaymentTransactionsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/payments/payouts" element={<ProtectedRoute><SellerLayout><PaymentPayoutsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/payments/settings" element={<ProtectedRoute><SellerLayout><PaymentSettingsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/reviews" element={<ProtectedRoute><SellerLayout><Navigate to="/seller/reviews/shop" replace /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/reviews/shop" element={<ProtectedRoute><SellerLayout><ShopReviewsRatingsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/reviews/products" element={<ProtectedRoute><SellerLayout><ProductReviewsRatingsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/reviews/services" element={<ProtectedRoute><SellerLayout><ServiceReviewsRatingsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/reviews/providers" element={<ProtectedRoute><SellerLayout><ProviderReviewsRatingsPage /></SellerLayout></ProtectedRoute>} />
          {/* Settings */}
          <Route path="/seller/settings" element={<ProtectedRoute><Navigate to="/seller/settings/Profileinfo" replace /></ProtectedRoute>} />
          <Route path="/seller/settings/profile" element={<ProtectedRoute><Navigate to="/seller/settings/Profileinfo" replace /></ProtectedRoute>} />
          <Route path="/seller/settings/shop" element={<ProtectedRoute><Navigate to="/seller/settings/SpaceShopinfo" replace /></ProtectedRoute>} />
          <Route path="/seller/settings/Profileinfo" element={<ProtectedRoute><SellerLayout><Profileinfo /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/settings/SpaceShopinfo" element={<ProtectedRoute><SellerLayout><SpaceShopinfo /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/settings/business" element={<ProtectedRoute><SellerLayout><BusinessDetailsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/settings/bank" element={<ProtectedRoute><SellerLayout><BankDetailsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/settings/security" element={<ProtectedRoute><SellerLayout><SecurityPage /></SellerLayout></ProtectedRoute>} />
          
          {/* Delivery Fleet - Goods & Hybrid sellers */}
          <Route path="/seller/fleet/agents" element={<ProtectedRoute><SellerLayout><DeliveryAgentsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/fleet/applications" element={<ProtectedRoute><SellerLayout><DeliveryApplicationsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/fleet/assignments" element={<ProtectedRoute><SellerLayout><DeliveryAssignmentsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/fleet/analytics" element={<ProtectedRoute><SellerLayout><DeliveryAnalyticsPage /></SellerLayout></ProtectedRoute>} />

          {/* Service Workforce - Service & Hybrid sellers */}
          <Route path="/seller/workforce/executors" element={<ProtectedRoute><SellerLayout><ServiceExecutorsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/workforce/applications" element={<ProtectedRoute><SellerLayout><ServiceApplicationsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/workforce/assignments" element={<ProtectedRoute><SellerLayout><ServiceAssignmentsPage /></SellerLayout></ProtectedRoute>} />
          <Route path="/seller/workforce/analytics" element={<ProtectedRoute><SellerLayout><ServiceWorkforceAnalyticsPage /></SellerLayout></ProtectedRoute>} />

          {/* 404 Fallback */}
          <Route path="*" element={<div className="p-10 text-center"><h1>404 - Page Not Found</h1></div>} />
        </Routes>
        <Toaster position="top-right" />
      </AuthProvider>
    </HelmetProvider>
  );
}

export default App;
