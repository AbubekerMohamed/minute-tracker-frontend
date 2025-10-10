import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const forgotSchema = z.object({
  email: z.string().email({ message: "Invalid email address" }),
});
type ForgotFormData = z.infer<typeof forgotSchema>;

export const ForgotPassword: React.FC = () => {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotFormData>({
    resolver: zodResolver(forgotSchema),
  });

  const handleSubmitForm = async (data: ForgotFormData) => {
    setError("");
    try {
      const res = await fetch(backendBaseUrl + "/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed");
      navigate("/reset-password", { state: { email: data.email } });
    } catch {
      setError("Failed to send reset email");
    }
  };

  return (
    <div className="flex bg-gradient-to-tr from-teal-400 to-teal-600 flex-col items-center justify-center min-h-screen">
      <img
        src="src\assets\images\zamzam_logo_transparent_white.png"
        alt="Zamzam Logo"
        className="mb-2 max-w-sm"
      />
      <form
        onSubmit={handleSubmit(handleSubmitForm)}
        className="bg-white dark:bg-gray-800 p-8 rounded shadow-md w-96"
      >
        <h2 className="text-xl font-semibold mb-4">{t("Forgot Password")}</h2>
        {error && <div className="text-red-500 mb-2">{t(error)}</div>}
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
          className="w-full bg-teal-600 text-white dark:bg-teal-600 dark:text-white py-2  font-semibold rounded"
          type="submit"
        >
          {t("Send Reset Link")}
        </button>
      </form>
      <div className="mt-4 text-center">
        <span className="text-gray-600 dark:text-gray-300">{t("Back to")}</span>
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
