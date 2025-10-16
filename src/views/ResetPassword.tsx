import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import zamzamLogo from "../assets/images/zamzam_logo_transparent_white.png";

const resetSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" }),
    confirmPassword: z
      .string()
      .min(6, { message: "Password must be at least 6 characters" }),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type ResetFormData = z.infer<typeof resetSchema>;

export default function ResetPassword() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Get email and token from URL parameters
  const email = searchParams.get("email") || location.state?.email || "";
  const token = searchParams.get("token") || location.state?.token || "";

  const [error, setError] = useState("");
  const backendBaseUrl = "";

  // Redirect if no token or email is provided
  useEffect(() => {
    if (!token || !email) {
      setError("Invalid reset link. Please request a new one.");
    }
  }, [token, email]);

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
      // Log outgoing request details for diagnostics
      console.log("[ResetPassword] submitting reset:", {
        backendBaseUrl,
        email,
        hasToken: Boolean(token),
        tokenPreview: token ? token.slice(0, 16) + "..." : null,
      });

      const res = await fetch(backendBaseUrl + "/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          token,
          newPassword: data.newPassword,
        }),
      });

      const text = await res.text();
      let responseData = null;
      try {
        responseData = text ? JSON.parse(text) : {};
      } catch {
        responseData = { raw: text };
      }

      console.log("[ResetPassword] response:", {
        status: res.status,
        ok: res.ok,
        body: responseData,
      });

      if (!res.ok) {
        throw new Error(responseData.message || "Reset failed");
      }

      navigate("/login", {
        replace: true,
        state: {
          message:
            "Password reset successful. You can now log in with your new password.",
        },
      });
    } catch (error) {
      console.error("Reset password error: ", error);
      setError(
        error instanceof Error
          ? error.message
          : "Password reset failed. The link may have expired."
      );
    }
  };

  return (
    <div className="flex bg-gradient-to-tr from-teal-500  to-slate-900 flex-col items-center justify-center min-h-screen">
      <img src={zamzamLogo} alt="Zamzam Logo" className="mb-2 max-w-sm" />
      <form
        onSubmit={handleSubmit(handleSubmitForm)}
        className="bg-white p-8 rounded shadow-md w-80 text-center dark:bg-gray-800 dark:text-gray-300"
      >
        <p className="text-teal-800 dark:text-teal-400">
          Welcome to Task Tracker
        </p>
        <h2 className="text-2xl mb-4">{t("Reset Password")}</h2>

        {email && (
          <p className="mb-4">
            {t("Enter your new password for")} <b>{email}</b>
          </p>
        )}
        {error && (
          <div className="text-red-500 mb-2 dark:text-red-500">{t(error)}</div>
        )}
        <input
          {...zRegister("newPassword")}
          className="w-full mb-4 p-2 border rounded"
          type="password"
          placeholder={t("New Password")}
          required
          disabled={!token || !email}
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
          disabled={!token || !email}
        />
        {errors.confirmPassword && (
          <span className="text-red-500">
            {t(errors.confirmPassword.message || "")}
          </span>
        )}
        <button
          className="w-full bg-teal-600 text-white py-2 rounded"
          type="submit"
          disabled={!token || !email}
        >
          {t("Reset Password")}
        </button>
      </form>
    </div>
  );
}
