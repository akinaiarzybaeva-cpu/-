import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AuthProvider from './context/AuthProvider.jsx';
import PublicLayout from './layouts/PublicLayout.jsx';
import AuthLayout from './layouts/AuthLayout.jsx';
import DashboardLayout from './layouts/DashboardLayout.jsx';
import { CabinetRedirect, GuestOnly, RequireAuth } from './components/auth/RouteGuards.jsx';
import HomePage from './pages/HomePage.jsx';
import MastersPage from './pages/MastersPage.jsx';
import MasterPage from './pages/MasterPage.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import LoginPage from './pages/auth/LoginPage.jsx';
import RegisterPage from './pages/auth/RegisterPage.jsx';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/auth/ResetPasswordPage.jsx';
import SettingsPage from './pages/cabinet/shared/SettingsPage.jsx';
import CustomerOverview from './pages/cabinet/customer/CustomerOverview.jsx';
import FavoritesPage from './pages/cabinet/customer/FavoritesPage.jsx';
import MasterOverview from './pages/cabinet/master/MasterOverview.jsx';
import MasterProfileEdit from './pages/cabinet/master/MasterProfileEdit.jsx';
import PortfolioPage from './pages/cabinet/master/PortfolioPage.jsx';
import StaffOverview from './pages/cabinet/staff/StaffOverview.jsx';
import ContactRequestsPage from './pages/cabinet/staff/ContactRequestsPage.jsx';
import MastersDirectoryPage from './pages/cabinet/staff/MastersDirectoryPage.jsx';
import MasterDetailPage from './pages/cabinet/staff/MasterDetailPage.jsx';
import UsersPage from './pages/cabinet/admin/UsersPage.jsx';
import ManagersPage from './pages/cabinet/admin/ManagersPage.jsx';
import CatalogPage from './pages/cabinet/admin/CatalogPage.jsx';
import CommissionPage from './pages/cabinet/admin/CommissionPage.jsx';
import SiteSettingsPage from './pages/cabinet/admin/SiteSettingsPage.jsx';
import LogsPage from './pages/cabinet/admin/LogsPage.jsx';
import OrdersListPage from './pages/cabinet/orders/OrdersListPage.jsx';
import OrderDetailPage from './pages/cabinet/orders/OrderDetailPage.jsx';
import NewOrderPage from './pages/cabinet/orders/NewOrderPage.jsx';
import MasterOffersPage from './pages/cabinet/orders/MasterOffersPage.jsx';

/** Кабинет роли: защита по роли (права всё равно проверяет сервер) + каркас с боковым меню. */
const cabinet = (role, children) => (
  <Route element={<RequireAuth roles={[role]} />}>
    <Route element={<DashboardLayout />}>{children}</Route>
  </Route>
);

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route element={<GuestOnly />}>
              <Route path="login" element={<LoginPage />} />
              <Route path="register" element={<RegisterPage />} />
              <Route path="forgot-password" element={<ForgotPasswordPage />} />
            </Route>
            <Route path="reset-password" element={<ResetPasswordPage />} />
          </Route>

          {cabinet(
            'CUSTOMER',
            <Route path="customer">
              <Route index element={<CustomerOverview />} />
              <Route path="orders" element={<OrdersListPage />} />
              <Route path="orders/new" element={<NewOrderPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="favorites" element={<FavoritesPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>,
          )}
          {cabinet(
            'MASTER',
            <Route path="master">
              <Route index element={<MasterOverview />} />
              <Route path="offers" element={<MasterOffersPage />} />
              <Route path="orders" element={<OrdersListPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="profile" element={<MasterProfileEdit />} />
              <Route path="portfolio" element={<PortfolioPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>,
          )}
          {cabinet(
            'MANAGER',
            <Route path="manager">
              <Route index element={<StaffOverview />} />
              <Route path="orders" element={<OrdersListPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="requests" element={<ContactRequestsPage />} />
              <Route path="masters" element={<MastersDirectoryPage />} />
              <Route path="masters/:id" element={<MasterDetailPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>,
          )}
          {cabinet(
            'ADMIN',
            <Route path="admin">
              <Route index element={<StaffOverview />} />
              <Route path="orders" element={<OrdersListPage />} />
              <Route path="orders/:id" element={<OrderDetailPage />} />
              <Route path="users" element={<UsersPage />} />
              <Route path="masters" element={<MastersDirectoryPage />} />
              <Route path="masters/:id" element={<MasterDetailPage />} />
              <Route path="managers" element={<ManagersPage />} />
              <Route path="catalog" element={<CatalogPage />} />
              <Route path="commission" element={<CommissionPage />} />
              <Route path="requests" element={<ContactRequestsPage />} />
              <Route path="site" element={<SiteSettingsPage />} />
              <Route path="logs" element={<LogsPage />} />
              <Route path="settings" element={<SettingsPage />} />
            </Route>,
          )}

          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="masters" element={<MastersPage />} />
            <Route path="masters/:id" element={<MasterPage />} />
            <Route path="services/:slug" element={<CategoryPage />} />
            <Route element={<RequireAuth />}>
              <Route path="account" element={<CabinetRedirect />} />
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
