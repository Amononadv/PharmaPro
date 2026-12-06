import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router";
import {
  apiFetch,
  clearAuthSession,
  getStoredUser,
  hasPermission,
  type AuthUser,
} from "./api";
import Layout from "./components/Layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Sell from "./pages/Sell";
import Purchases from "./pages/Purchases";
import Inventory from "./pages/Inventory";
import Medicines from "./pages/Medicines";
import Reports from "./pages/Reports";
import Accounts from "./pages/Accounts";
import Users from "./pages/Users";
import Shifts from "./pages/Shifts";
import Settings from "./pages/Settings";
import Cosmetics from "./pages/Cosmetics";
import Paramedical from "./pages/Paramedical";

const ROUTE_ORDER = [
  ["dashboard", "/"],
  ["sell", "/sell"],
  ["purchases", "/purchases"],
  ["inventory", "/inventory"],
  ["medicines", "/medicines"],
  ["cosmetics", "/cosmetics"],
  ["paramedical", "/paramedical"],
  ["reports", "/reports"],
  ["accounts", "/accounts"],
  ["users", "/users"],
  ["shifts", "/shifts"],
  ["settings", "/settings"],
] as const;

function firstAllowedPath(user: AuthUser | null): string {
  for (const [perm, path] of ROUTE_ORDER) {
    if (hasPermission(user, perm)) return path;
  }
  return "/sell";
}

function Guard({
  user,
  perm,
  children,
}: {
  user: AuthUser | null;
  perm: string;
  children: JSX.Element;
}) {
  if (!hasPermission(user, perm)) {
    return <Navigate to={firstAllowedPath(user)} replace />;
  }
  return children;
}

export default function App() {
  const [auth, setAuth] = useState(
    () => sessionStorage.getItem("auth") === "1"
  );
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());

  useEffect(() => {
    if (!auth) return;
    apiFetch<{ success: boolean; user: AuthUser }>("/auth/me")
      .then((res) => {
        if (res?.user) {
          setUser(res.user);
          localStorage.setItem("user", JSON.stringify(res.user));
        }
      })
      .catch(() => {
        // keep stored user if offline
      });
  }, [auth]);

  const handleLogin = (loggedUser: AuthUser) => {
    setUser(loggedUser);
    setAuth(true);
  };

  const handleLogout = async () => {
    try {
      await apiFetch("/auth/logout", { method: "POST" });
    } catch {
      // ignore offline errors
    }
    clearAuthSession();
    setUser(null);
    setAuth(false);
  };

  if (!auth) return <Login onLogin={handleLogin} />;

  const fallback = firstAllowedPath(user);

  return (
    <Routes>
      <Route element={<Layout user={user} onLogout={handleLogout} />}>
        <Route
          index
          element={
            <Guard user={user} perm="dashboard">
              <Dashboard />
            </Guard>
          }
        />
        <Route
          path="sell"
          element={
            <Guard user={user} perm="sell">
              <Sell />
            </Guard>
          }
        />
        <Route
          path="purchases"
          element={
            <Guard user={user} perm="purchases">
              <Purchases />
            </Guard>
          }
        />
        <Route
          path="inventory"
          element={
            <Guard user={user} perm="inventory">
              <Inventory />
            </Guard>
          }
        />
        <Route
          path="medicines"
          element={
            <Guard user={user} perm="medicines">
              <Medicines />
            </Guard>
          }
        />
        <Route
          path="cosmetics"
          element={
            <Guard user={user} perm="cosmetics">
              <Cosmetics />
            </Guard>
          }
        />
        <Route
          path="paramedical"
          element={
            <Guard user={user} perm="paramedical">
              <Paramedical />
            </Guard>
          }
        />
        <Route
          path="reports"
          element={
            <Guard user={user} perm="reports">
              <Reports />
            </Guard>
          }
        />
        <Route
          path="accounts"
          element={
            <Guard user={user} perm="accounts">
              <Accounts />
            </Guard>
          }
        />
        <Route
          path="users"
          element={
            <Guard user={user} perm="users">
              <Users />
            </Guard>
          }
        />
        <Route
          path="shifts"
          element={
            <Guard user={user} perm="shifts">
              <Shifts />
            </Guard>
          }
        />
        <Route
          path="settings"
          element={
            <Guard user={user} perm="settings">
              <Settings />
            </Guard>
          }
        />
        <Route path="*" element={<Navigate to={fallback} replace />} />
      </Route>
    </Routes>
  );
}
