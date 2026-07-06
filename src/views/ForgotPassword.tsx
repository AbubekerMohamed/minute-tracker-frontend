import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import zamzamLogo from "../assets/images/zamzam_logo_transparent_white.png";
const forgotSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
});
type ForgotFormData = z.infer<typeof forgotSchema>;

export const ForgotPassword: React.FC = () => {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const backendBaseUrl = "";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
  });

  const handleSubmitForm = async (data: ForgotFormData) => {
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      const res = await fetch(backendBaseUrl + "/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      // Stay on this page and show success message to check email
      setSuccess(
        t(
          "Please check your inbox and follow the link to set a new password."
        ) as string
      );
    } catch {
      setError("Failed to send reset email");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex bg-gradient-to-tr from-teal-500  to-slate-900 flex-col items-center justify-center min-h-screen">
      <img src={zamzamLogo} alt="Zamzam Logo" className="mb-2 max-w-sm" />
      <form
        onSubmit={handleSubmit(handleSubmitForm)}
        className="bg-[var(--theme-surface)] dark:bg-gray-800 p-8 rounded shadow-md w-96"
      >
        <h2 className="text-xl font-semibold mb-4">{t("Forgot Password")}</h2>
        {error && <div className="text-red-500 mb-2">{t(error)}</div>}
        {success && (
          <div className="text-green-600 dark:text-green-400 mb-2 text-sm">
            {success}
          </div>
        )}
        <label
          htmlFor="email"
          className="block text-sm font-medium mb-1 dark:text-gray-300"
        >
          {t("Email")}
        </label>
        <input
          id="email"
          {...register("email")}
          className="w-full mb-4 p-2 border rounded dark:bg-gray-700 dark:text-gray-300"
          type="email"
          placeholder={t("id@zamzambank.com")}
          required
        />
        {errors.email && (
          <span className="text-red-500 dark:text-red-500">
            {t(errors.email.message || "")}
          </span>
        )}
        <button
          className="w-full bg-teal-600 text-white dark:bg-teal-600 dark:text-white py-2  font-semibold rounded disabled:opacity-60"
          type="submit"
          disabled={submitting}
        >
          {submitting ? t("Sending...") : t("Send Reset Link")}
        </button>
      </form>
      <div className="mt-4 text-center">
        <span className="text-gray-600 dark:text-gray-300">
          {t("Back to")}{" "}
        </span>
        <Link
          to="/login"
          className="text-white dark:text-white hover:underline font-semibold"
        >
          {t("Login")}
        </Link>
      </div>
    </div>
  );
};
