import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import AppLoader from "../components/Common/Loader";
import { useAuth } from "../hooks/useAuth";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { RefreshCw } from "lucide-react";

const registerSchema = z.object({
  email: z
    .string()
    .email({ message: "Invalid email address" })
    .refine((email) => email.endsWith("@zamzambank.com"), {
      message: "Only @zamzambank.com email addresses are allowed",
    }),
  password: z
    .string()
    .min(6, { message: "Password must be at least 6 characters" }),
  name: z.string().min(2, { message: "Name is required" }),
});
type RegisterFormData = z.infer<typeof registerSchema>;

export default function Register() {
  const { t } = useTranslation();
  const [error, setError] = useState("");
  const [showVerification, setShowVerification] = useState(false);
  const [code, setCode] = useState("");
  const [verifyEmail, setVerifyEmail] = useState(""); // for verification step
  const [countdown, setCountdown] = useState(3600); // 1 hour in seconds
  const [isResendDisabled, setIsResendDisabled] = useState(true);
  const [resending, setResending] = useState(false);
  const navigate = useNavigate();
  const backendBaseUrl =
    import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";
  const { isAuthenticated, loading } = useAuth();

  const {
    register: zRegister,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: zodResolver(registerSchema),
  });

  // Reset to dashboard on login
  useEffect(() => {
    if (loading) return;
    // If not authenticated, redirect to login
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate, loading]);

  // Countdown timer effect
  useEffect(() => {
    let timer: number;
    if (showVerification && countdown > 0) {
      timer = window.setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            setIsResendDisabled(false);
            clearInterval(timer);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [showVerification, countdown]);

  // Format countdown time as MM:SS
  const formatCountdown = () => {
    const minutes = Math.floor(countdown / 60);
    const seconds = countdown % 60;
    return `${minutes.toString().padStart(2, "0")}:${seconds
      .toString()
      .padStart(2, "0")}`;
  };

  if (loading) {
    return <AppLoader />;
  }

  const handleSubmitForm = async (data: RegisterFormData) => {
    setError("");
    try {
      console.log("Registration request: ", data);
      const res = await fetch(backendBaseUrl + "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      console.log("Registration response: ", res);

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errorMessage = errorData.message || "Registration failed";
        toast.error(errorMessage);
        setError(errorMessage);
        return;
      }

      setVerifyEmail(data.email); // store for verification
      setShowVerification(true);
      setCountdown(3600); // Reset countdown to 1 hour
      setIsResendDisabled(true); // Disable resend button
    } catch (error: unknown) {
      console.log("The registration error is: ", error);
      const errorMessage = "Registration failed";
      toast.error(errorMessage);
      setError(errorMessage);
    }
  };

  const handleResendCode = async () => {
    setError("");
    setResending(true);
    try {
      // Use the same registration data but with a resend flag
      const res = await fetch(backendBaseUrl + "/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: verifyEmail,
          resendVerification: true,
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        const errorMessage = errorData.message || "Failed to resend code";
        toast.error(errorMessage);
        setError(errorMessage);
      } else {
        toast.success("Verification code resent successfully");
        setCountdown(3600); // Reset countdown to 1 hour
        setIsResendDisabled(true); // Disable resend button
      }
    } catch (error: unknown) {
      console.log("The resend error is: ", error);
      const errorMessage = "Failed to resend code";
      toast.error(errorMessage);
      setError(errorMessage);
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      const res = await fetch(backendBaseUrl + "/api/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verifyEmail, code }),
      });
      if (!res.ok) throw new Error("Verification failed");
      navigate("/login", { replace: true });
    } catch (error: unknown) {
      console.log("The verification error is: ", error);
      setError("Verification failed or code expired");
    }
  };

  if (showVerification) {
    return (
      <div className="flex bg-gradient-to-tr from-teal-400 to-teal-600 flex-col items-center justify-center min-h-screen">
        <img
          src="src/assets/images/zamzam_logo_transparent_white.png"
          alt="Zamzam Logo"
          className="mb-2 max-w-sm"
        />
        <form
          onSubmit={handleVerify}
          className="bg-white p-8 rounded shadow-md w-80 text-center dark:bg-gray-800 dark:text-gray-300"
        >
          <h2 className="text-2xl mb-4">{t("Verify Your Email")}</h2>
          <p className="mb-4">
            {t("Enter the 6-digit code sent to")} <b>{verifyEmail}</b>.
          </p>
          <p className="text-sm text-gray-600 mb-2 dark:text-gray-300">
            {t("Code expires in")}:{" "}
            <span className="font-medium">{formatCountdown()}</span>
          </p>
          {error && (
            <div className="text-red-500 mb-2 dark:text-red-500">
              {t(error)}
            </div>
          )}
          <input
            className="w-full mb-4 p-2 border rounded text-center dark:bg-gray-700 dark:text-gray-300"
            type="text"
            placeholder={t("6-digit code")}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            required
            maxLength={6}
          />
          <button
            className="w-full bg-teal-600 text-white py-2 rounded mb-2 dark:bg-teal-900 dark:text-white"
            type="submit"
          >
            {t("Verify")}
          </button>
          <button
            type="button"
            onClick={handleResendCode}
            disabled={isResendDisabled || resending}
            className={`w-full py-2 rounded flex items-center justify-center ${
              isResendDisabled
                ? "bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-300 dark:text-gray-500"
                : "bg-white text-teal-600 border border-teal-600 hover:bg-teal-50"
            }`}
          >
            {resending ? (
              <>
                <RefreshCw className="animate-spin mr-2 h-4 w-4" />
                {t("Resending...")}
              </>
            ) : (
              t("Resend Code")
            )}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex bg-gradient-to-tr from-teal-400 to-teal-600 flex-col items-center justify-center min-h-screen">
      <img
        src="src/assets/images/zamzam_logo_transparent_white.png"
        alt="Zamzam Logo"
        className="mb-2 max-w-sm"
      />
      <form
        onSubmit={handleSubmit(handleSubmitForm)}
        className="bg-white p-8 rounded shadow-md w-96 dark:bg-gray-800 dark:text-gray-300"
      >
        <h2 className="text-xl font-semibold mb-2">
          {t("Register")}
          <span className="text-xl font-normal"> {t("to")} </span>
          <span className="text-teal-600 font-normal">Task Tracker</span>
        </h2>
        {error && (
          <div className="text-red-500 mb-2 dark:text-red-500">{t(error)}</div>
        )}
        <label htmlFor="name" className=" pb-1">
          {t("Name")}
        </label>
        <input
          id="name"
          className="w-full mb-2 p-2 border rounded border-gray-300  focus:border-teal-300 dark:bg-gray-700 dark:text-gray-300"
          type="text"
          placeholder={t("Your name")}
          {...zRegister("name")}
        />
        {errors.name && (
          <span className="text-red-500 block dark:text-red-500">
            {t(errors.name.message || "")}
          </span>
        )}
        <label htmlFor="email" className=" pb-1">
          {t("Email")}
        </label>
        <input
          id="email"
          className="w-full mb-2 p-2 border rounded border-gray-300 dark:bg-gray-700 dark:text-gray-300"
          type="email"
          placeholder={t("id@zamzambank.com")}
          {...zRegister("email")}
        />
        {errors.email && (
          <span className="text-red-500 block dark:text-red-500">
            {t(errors.email.message || "")}
          </span>
        )}
        <label htmlFor="password" className=" pb-1">
          {t("Password")}
        </label>
        <input
          id="password"
          className="w-full mb-4 p-2 border rounded border-gray-300 dark:bg-gray-700 dark:text-gray-300"
          type="password"
          placeholder={t("Password")}
          {...zRegister("password")}
        />
        {errors.password && (
          <span className="text-red-500 block dark:text-red-500">
            {t(errors.password.message || "")}
          </span>
        )}
        <button
          className="w-full bg-teal-600 text-white py-2 rounded font-semibold dark:bg-teal-900 dark:text-white"
          type="submit"
        >
          {t("Register")}
        </button>
      </form>
      <div className="mt-4 text-center">
        <span className="text-gray-600 dark:text-gray-300">
          {t("Already have an account?")}
        </span>
        <Link
          to="/login"
          className="text-white hover:underline font-semibold dark:text-white"
        >
          {t("Login")}
        </Link>
      </div>
    </div>
  );
}
