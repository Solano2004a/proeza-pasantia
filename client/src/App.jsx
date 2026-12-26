import { Routes, Route, Navigate } from "react-router-dom";
import Login from "./components/login/Login";
import AdminPanel from "./components/AdminPanel";
import { ProfileProvider } from "./contexts/ProfileContext";
import ForgotPassword from "./components/login/ForgotPassword";

export default function App() {
  return (
    <ProfileProvider>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/main-panel" element={<AdminPanel />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ProfileProvider>
  );
}
