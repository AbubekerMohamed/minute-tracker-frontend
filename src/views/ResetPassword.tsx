import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const resetSchema = z.object({
  newPassword: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
  confirmPassword: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

type ResetFormData = z.infer<typeof resetSchema>;

export default function ResetPassword() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || "";
  const token = location.state?.token || "";
  const [error, setError] = useState("");
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  const {
    register: zRegister,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
  });

  const handleSubmitForm = async (data: ResetFormData) => {
    setError("");
    try {
      const res = await fetch(backendBaseUrl + "/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          email, 
          token,
          newPassword: data.newPassword 
        }),
      });
      if (!res.ok) throw new Error("Reset failed");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Reset password error: ", error);
      setError("Password reset failed. The link may have expired.");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <form
        onSubmit={handleSubmit(handleSubmitForm)}
        className="bg-white p-8 rounded shadow-md w-80 text-center"
      >
        <h2 className="text-2xl mb-4">{t("Reset Password")}</h2>
        <p className="mb-4">
          {t("Enter your new password for")} <b>{email}</b>
        </p>
        {error && <div className="text-red-500 mb-2">{t(error)}</div>}
        <input
          {...zRegister("newPassword")}
          className="w-full mb-4 p-2 border rounded"
          type="password"
          placeholder={t("New Password")}
          required
        />
        {errors.newPassword && (
          <span className="text-red-500">
            {t(errors.newPassword.message || "")}
          </span>
        )}
        <input
          {...zRegister("confirmPassword")}
          className="w-full mb-4 p-2 border rounded"
          type="password"
          placeholder={t("Confirm Password")}
          required
        />
        {errors.confirmPassword && (
          <span className="text-red-500">
            {t(errors.confirmPassword.message || "")}
          </span>
        )}
        <button
          className="w-full bg-teal-600 text-white py-2 rounded"
          type="submit"
        >
          {t("Reset Password")}
        </button>
      </form>
    </div>
  );
}
