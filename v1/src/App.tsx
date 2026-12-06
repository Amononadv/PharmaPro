import { useState } from "react";
import { Routes, Route, Navigate } from "react-router";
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

export default function App() {
  const [auth, setAuth] = useState(
    () => sessionStorage.getItem("auth") === "1"
  );
  const set = (v: boolean) => {
    sessionStorage.setItem("auth", v ? "1" : "0");
    setAuth(v);
  };
  if (!auth) return <Login onLogin={() => set(true)} />;
  return (
    <Routes>
      <Route element={<Layout onLogout={() => set(false)} />}>
        <Route index element={<Dashboard />} />
        <Route path="sell" element={<Sell />} />
        <Route path="purchases" element={<Purchases />} />
        <Route path="inventory" element={<Inventory />} />
        <Route path="medicines" element={<Medicines />} />
        <Route path="reports" element={<Reports />} />
        <Route path="accounts" element={<Accounts />} />
        <Route path="users" element={<Users />} />
        <Route path="shifts" element={<Shifts />} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/" />} />
        <Route path="cosmetics" element={<Cosmetics />} />
        <Route path="paramedical" element={<Paramedical />} />
      </Route>
    </Routes>
  );
}
