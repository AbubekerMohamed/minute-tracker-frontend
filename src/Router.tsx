import { BrowserRouter, Routes, Route } from "react-router-dom";
import App from "./App";
import { Login } from "./views/Login";
import Register from "./views/Register";
import Verification from "./views/Verification";
import { ForgotPassword } from "./views/ForgotPassword";
import ResetPassword from "./views/ResetPassword";

export default function Router() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/verification" element={<Verification />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/*" element={<App />} />
      </Routes>
    </BrowserRouter>
  );
}
