import { useEffect, useState } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import MainLayout from "./layouts/MainLayout";
import LoginPage from "./pages/LoginPage";
import DashboardPage from "./pages/DashboardPage";
import BuildingsPage from "./pages/BuildingsPage";
import RoomsPage from "./pages/RoomsPage";
import TenantsPage from "./pages/TenantsPage";
import ContractsPage from "./pages/ContractsPage";
import MeterReadingsPage from "./pages/MeterReadingsPage";
import InvoicesPage from "./pages/InvoicesPage";
import PaymentsPage from "./pages/PaymentsPage";
import ExpensesPage from "./pages/ExpensesPage";
import UsersPage from "./pages/UsersPage";
import RoomTypePage from "./pages/RoomTypepage";
import UtilityPricesPage from "./pages/UtilityPricesPage";
import UtilityReadingsPage from "./pages/UtilityReadingsPage";
import VouchersPage from "./pages/VouchersPage";
import MaintenancePage from "./pages/MaintenancePage";
import TenantRoomDetailsPage from "./pages/TenantRoomDetailsPage";
import InvoicePrintPage from "./pages/invoice/InvoicePrintPage";
import DepositsSettlementPage from "./pages/DepositsSettlementPage";
import DocumentsPage from "./pages/DocumentsPage";
import RemindersPage from "./pages/RemindersPage";
import PaymentTrackerPage from "./pages/PaymentTrackerPage";
import InvoiceReportsPage from "./pages/report/InvoiceReportsPage";
import PaymentReportsPage from "./pages/report/PaymentReportsPage";
import DepositReportsPage from "./pages/report/DepositReportsPage";
import VoucherReportsPage from "./pages/report/VoucherReportsPage";
import ReconciliationExecutiveReportsPage from "./pages/report/ReconciliationExecutiveReportsPage";
import AnalyticsChartsPage from "./pages/report/AnalyticsChartsPage";
import ProfitLossReportsPage from "./pages/report/ProfitLossReportsPage";
import MonthlyBillsPage from "./pages/MonthlyBillsPage";

function applyTheme(isDark) {
  document.documentElement.classList.toggle("dark", isDark);
  localStorage.setItem("theme", isDark ? "dark" : "light");
}

const ProtectedRoute = ({ children, isDark, onToggleTheme }) => {
  const token = localStorage.getItem("auth_token");
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return (
    <MainLayout isDark={isDark} onToggleTheme={onToggleTheme}>
      {children}
    </MainLayout>
  );
};

export default function App() {
  const [isDark, setIsDark] = useState(
    () => localStorage.getItem("theme") === "dark",
  );

  useEffect(() => {
    applyTheme(isDark);
    const savedLang = localStorage.getItem("app_lang") || "km";
    document.documentElement.lang = savedLang;
  }, [isDark]);

  const handleToggleTheme = () => setIsDark((prev) => !prev);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <DashboardPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/buildings"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <BuildingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/rooms"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <RoomsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tenants"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <TenantsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/contracts"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <ContractsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/meter-readings"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <MeterReadingsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/invoices"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <InvoicesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payments"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <PaymentsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/expenses"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <ExpensesPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <UsersPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/roomtype"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <RoomTypePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/utility-prices"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <UtilityPricesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/utility-readings"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <UtilityReadingsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/vouchers"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <VouchersPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/maintenance"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <MaintenancePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/tenant-room-details"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <TenantRoomDetailsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/deposits"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <DepositsSettlementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/documents"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <DocumentsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/reminders"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <RemindersPage />
            </ProtectedRoute>
          }
        />
         <Route
          path="/monthlybill"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <MonthlyBillsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/payment-tracker"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <PaymentTrackerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/invoicesReport"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <InvoiceReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/payment-report"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <PaymentReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/deposit-report"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <DepositReportsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/voucher-report"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <VoucherReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/reconciliation-report"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <ReconciliationExecutiveReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/analytic-report"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <AnalyticsChartsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profit-report"
          element={
            <ProtectedRoute isDark={isDark} onToggleTheme={handleToggleTheme}>
              <ProfitLossReportsPage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/tenant-room-details/invoice/:invoiceId"
          element={<InvoicePrintPage />}
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
