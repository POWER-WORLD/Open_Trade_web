import React, { Suspense, lazy } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from './components/ProtectedRoute';
import SellerLayout from './components/layout/SellerLayout';
import { LoadingSpinner } from './components/ui/loading-spinner';
import { Button } from './components/ui/button';
import { Toaster } from 'react-hot-toast';

const SellerRegistrationPage = lazy(() => import('./views/sellerloginragistration/SellerRegistrationPage'));
const SellerLoginPage = lazy(() => import('./views/sellerloginragistration/SellerLoginPage'));
const OTPVerificationPage = lazy(() => import('./views/sellerloginragistration/OTPVerificationPage'));
const DashboardOverviewPage = lazy(() => import('./views/dashboard/DashboardOverviewPage'));

// Feature Pages
const AddProductPage = lazy(() => import('./views/productmanagement/addproduct'));
const ProductShowPage = lazy(() => import('./views/productmanagement/productshow'));
const OrdersPage = lazy(() => import('./views/orders/OrdersPage'));
const OrderDetailsPage = lazy(() => import('./views/orders/OrderDetailsPage'));
const CustomersPage = lazy(() => import('./views/customers/CustomersPage'));
const BookingsPage = lazy(() => import('./views/bookings/BookingsPage'));
const BookingDetailsPage = lazy(() => import('./views/bookings/BookingDetailsPage'));
const PaymentsPage = lazy(() => import('./views/payments/PaymentsPage'));
const PaymentTransactionsPage = lazy(() => import('./views/payments/PaymentTransactionsPage'));
const PaymentPayoutsPage = lazy(() => import('./views/payments/PaymentPayoutsPage'));
const PaymentSettingsPage = lazy(() => import('./views/payments/PaymentSettingsPage'));
const ShopReviewsRatingsPage = lazy(() => import('./views/reviews/ShopReviewsRatingsPage'));
const ProductReviewsRatingsPage = lazy(() => import('./views/reviews/ProductReviewsRatingsPage'));
const ServiceReviewsRatingsPage = lazy(() => import('./views/reviews/ServiceReviewsRatingsPage'));
const ProviderReviewsRatingsPage = lazy(() => import('./views/reviews/ProviderReviewsRatingsPage'));
const AccReviewPage = lazy(() => import('./views/settings/AccReviewPage'));
const ReportsPage = lazy(() => import('./views/reports/ReportsPage'));
const AnalyticsDashboard = lazy(() => import('./views/analytics/AnalyticsDashboard'));
const AnalyticsPerformancePage = lazy(() => import('./views/analytics/AnalyticsPerformancePage'));
const ProductBestsellersPage = lazy(() => import('./views/analytics/ProductBestsellersPage'));
const ProductMovementPage = lazy(() => import('./views/analytics/ProductMovementPage'));
const ProductCartPage = lazy(() => import('./views/analytics/ProductCartPage'));
const ServiceCompletionPage = lazy(() => import('./views/analytics/ServiceCompletionPage'));
const ServiceRetentionPage = lazy(() => import('./views/analytics/ServiceRetentionPage'));
const InventoryManagementPage = lazy(() => import('./views/inventory/InventoryManagementPage'));
const InventorySkuPage = lazy(() => import('./views/inventory/InventorySkuPage'));
const AddServicePage = lazy(() => import('./views/servicemanagement/addservice'));
const ServicesPage = lazy(() => import('./views/servicemanagement/servicesshow'));
const ServicePricingPoliciesPage = lazy(() => import('./views/servicemanagement/ServicePricingPoliciesPage'));
const ServicePackagesManagementPage = lazy(() => import('./views/servicemanagement/ServicePackagesManagementPage'));
const ServiceCategoriesPage = lazy(() => import('./views/servicemanagement/ServiceCategoriesPage'));
const DashboardStatsPage = lazy(() => import('./views/dashboard/DashboardStatsPage'));

// Manufacturer Pages
const DistributorManagement = lazy(() => import('./views/manufacturer/DistributorManagement'));
const WarehouseManagement = lazy(() => import('./views/manufacturer/WarehouseManagement'));
const BulkOrderRequests = lazy(() => import('./views/manufacturer/BulkOrderRequests'));

// Service Pages
const AvailabilityCalendar = lazy(() => import('./views/services/AvailabilityCalendar'));
const ServiceAreas = lazy(() => import('./views/services/ServiceAreas'));
const CalendarHoursPage = lazy(() => import('./views/services/CalendarHoursPage'));
const CalendarHolidaysPage = lazy(() => import('./views/services/CalendarHolidaysPage'));
const CalendarViewPage = lazy(() => import('./views/services/CalendarViewPage'));

// Digital Pages
const DigitalProductsPage = lazy(() => import('./views/digital/DigitalProductsPage'));
const DownloadsPage = lazy(() => import('./views/digital/DownloadsPage'));
const LicenseManagement = lazy(() => import('./views/digital/LicenseManagement'));

// Additional Pages
const MessagesPage = lazy(() => import('./views/communication/MessagesPage'));
const ShippingPage = lazy(() => import('./views/shipping/ShippingPage'));
const ShippingPartnersPage = lazy(() => import('./views/shipping/ShippingPartnersPage'));
const ShippingTrackingPage = lazy(() => import('./views/shipping/ShippingTrackingPage'));
const ShippingReturnsPage = lazy(() => import('./views/shipping/ShippingReturnsPage'));
const PromotionsPage = lazy(() => import('./views/marketing/PromotionsPage'));
const PromotionsCouponsPage = lazy(() => import('./views/marketing/PromotionsCouponsPage'));
const PromotionsFlashSalesPage = lazy(() => import('./views/marketing/PromotionsFlashSalesPage'));
const PromotionsCampaignsPage = lazy(() => import('./views/marketing/PromotionsCampaignsPage'));
const ProductPerformancePage = lazy(() => import('./views/analytics/ProductPerformancePage'));
const ServicePerformancePage = lazy(() => import('./views/analytics/ServicePerformancePage'));
const PortfolioPage = lazy(() => import('./views/portfolio/PortfolioPage'));
const PortfolioSamplesPage = lazy(() => import('./views/portfolio/PortfolioSamplesPage'));
const PortfolioCertificationsPage = lazy(() => import('./views/portfolio/PortfolioCertificationsPage'));
const PortfolioExperiencePage = lazy(() => import('./views/portfolio/PortfolioExperiencePage'));
const NotificationsPage = lazy(() => import('./views/notifications/NotificationsPage'));
const InquiriesPage = lazy(() => import('./views/inquiries/InquiriesPage'));
const Profileinfo = lazy(() => import('./views/settings/Profileinfo'));
const SpaceShopinfo = lazy(() => import('./views/settings/SpaceShopinfo'));
const BusinessDetailsPage = lazy(() => import('./views/settings/BusinessDetailsPage'));
const BankDetailsPage = lazy(() => import('./views/settings/BankDetailsPage'));
const SecurityPage = lazy(() => import('./views/settings/SecurityPage'));

// Delivery Fleet Pages (Goods & Hybrid sellers)
const DeliveryAgentsPage = lazy(() => import('./views/fleet/DeliveryAgentsPage'));
const DeliveryApplicationsPage = lazy(() => import('./views/fleet/DeliveryApplicationsPage'));
const DeliveryAssignmentsPage = lazy(() => import('./views/fleet/DeliveryAssignmentsPage'));
const DeliveryAnalyticsPage = lazy(() => import('./views/fleet/DeliveryAnalyticsPage'));

// Service Workforce Pages (Service & Hybrid sellers)
const ServiceExecutorsPage = lazy(() => import('./views/workforce/ServiceExecutorsPage'));
const ServiceApplicationsPage = lazy(() => import('./views/workforce/ServiceApplicationsPage'));
const ServiceAssignmentsPage = lazy(() => import('./views/workforce/ServiceAssignmentsPage'));
const ServiceWorkforceAnalyticsPage = lazy(() => import('./views/workforce/ServiceWorkforceAnalyticsPage'));

const PageLoader: React.FC = () => (
  <div className="min-h-[60vh] flex items-center justify-center">
    <LoadingSpinner size="lg" />
  </div>
);

function App() {
  return (
    <HelmetProvider>
      <AuthProvider>
        <ScrollToTop />
        <Suspense fallback={<PageLoader />}>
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
          <Route
            path="*"
            element={
              <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center text-foreground">
                <div className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
                  <p className="text-sm font-bold uppercase tracking-wider text-amber-600">404</p>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">Page Not Found</h1>
                  <p className="text-sm text-slate-600">
                    The seller portal page you requested does not exist or has been moved.
                  </p>
                  <div className="pt-2">
                    <Button asChild className="rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 font-bold text-slate-950 hover:brightness-105">
                      <Link to="/seller/dashboard">Go to Dashboard</Link>
                    </Button>
                  </div>
                </div>
              </div>
            }
          />
          </Routes>
        </Suspense>
        <Toaster position="top-right" />
      </AuthProvider>
    </HelmetProvider>
  );
}

export default App;
