import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const resetSchema = z.object({
  code: z.string().length(6, { message: "Code must be 6 digits" }),
  newPassword: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
});
type ResetFormData = z.infer<typeof resetSchema>;

export default function ResetPassword() {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || "";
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
        body: JSON.stringify({ email, ...data }),
      });
      if (!res.ok) throw new Error("Reset failed");
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Reset password error: ", error);
      setError("Invalid code or expired, or reset failed");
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
          {t("Enter the 6-digit code sent to")} <b>{email}</b>{" "}
          {t("and your new password.")}
        </p>
        {error && <div className="text-red-500 mb-2">{t(error)}</div>}
        <input
          {...zRegister("code")}
          className="w-full mb-2 p-2 border rounded text-center"
          type="text"
          placeholder={t("6-digit code")}
          required
          maxLength={6}
        />
        {errors.code && (
          <span className="text-red-500">{t(errors.code.message || "")}</span>
        )}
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
