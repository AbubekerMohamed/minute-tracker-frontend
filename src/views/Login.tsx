import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import AppLoader from "../components/Common/Loader";
import { useAuth } from "../hooks/useAuth";
import { Eye, EyeOff, RefreshCw } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const loginSchema = z.object({
  email: z
    .string()
    .email({ message: "Invalid email address" })
    .refine((email) => email.endsWith("@zamzambank.com"), {
      message: "We only allow @zamzambank.com email addresses",
    }),
  password: z.string().min(1, { message: "Password is required" }),
});
type LoginFormData = z.infer<typeof loginSchema>;

export const Login: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [obscurePassword, setObscurePassword] = useState(true);
  const { isAuthenticated, loading, login, verifyAndLogin } = useAuth();
  const [showVerification, setShowVerification] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState("");
  const [code, setCode] = useState("");
  const [countdown, setCountdown] = useState(3600); // 1 hour in seconds
  const [isResendDisabled, setIsResendDisabled] = useState(true);
  const [resending, setResending] = useState(false);

  const {
    register: zRegister,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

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

  // Reset to dashboard on login
  useEffect(() => {
    if (loading) return;
    // If authenticated, redirect to dashboard
    if (isAuthenticated) {
      navigate("/dashboard", { replace: true });
    }
  }, [isAuthenticated, navigate, loading]);
  if (loading) {
    return <AppLoader />;
  }

  const handleSubmitForm = async (data: LoginFormData) => {
    try {
      const result = await login(data.email, data.password);
      if (typeof result === "object" && result !== null) {
        if (result.success) {
          navigate("/dashboard", { replace: true });
          return;
        }
        if (result.needsVerification && result.email) {
          setVerifyEmail(result.email);
          setShowVerification(true);
          setCountdown(3600); // Reset countdown to 1 hour
          setIsResendDisabled(true);
          toast.success(
            "Verification code sent to your email. Please enter it below."
          );
          return;
        }
      } else if (result) {
        navigate("/dashboard", { replace: true });
        return;
      }
      toast.error("Invalid email or password");
    } catch (error) {
      console.error("Login error: ", error);
      // Check if it's our custom error message
      if (error instanceof Error && error.message) {
        toast.error(error.message);
      } else {
        toast.error("Invalid email or password");
      }
    }
  };

  const handleResendCode = async () => {
    if (!verifyEmail || resending) return;

    setResending(true);
    try {
      // Call the same login function to resend the code
      const result = await login(verifyEmail, "resend-verification");
      if (
        typeof result === "object" &&
        result !== null &&
        result.needsVerification
      ) {
        setCountdown(3600); // Reset countdown to 1 hour
        setIsResendDisabled(true);
        toast.success("Verification code resent to your email");
      } else {
        toast.error("Failed to resend verification code");
      }
    } catch (error) {
      console.error("Resend code error: ", error);
      toast.error("Failed to resend verification code");
    } finally {
      setResending(false);
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyEmail || !code) {
      toast.error("Enter the verification code");
      return;
    }
    try {
      const ok = await verifyAndLogin(verifyEmail, code);
      if (ok) {
        toast.success("Verified and signed in");
        navigate("/dashboard", { replace: true });
      } else {
        toast.error("Invalid or expired code");
      }
    } catch (err) {
      if (err instanceof Error && err.message) {
        toast.error(err.message);
      } else {
        toast.error("Verification failed");
      }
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
        <h2 className="text-xl font-semibold mb-2">
          {t("Login")}
          <span className="font-normal"> {t("to")} </span>
          <span className="text-teal-600 font-normal">Task Tracker</span>
        </h2>
        {/* {error && <div className="text-red-500 mb-2">{error}</div>} */}
        <label htmlFor="email" className=" pb-1 dark:text-gray-300">
          {t("Email")}
        </label>
        <input
          id="email"
          className="w-full mb-2 p-2 border border-gray-300 rounded dark:bg-gray-700 dark:text-gray-300"
          type="email"
          placeholder={t("id@zamzambank.com")}
          {...zRegister("email")}
          required
        />
        {errors.email && (
          <span className="text-red-500 block dark:text-red-500">
            {t(errors.email.message || "")}
          </span>
        )}
        <label htmlFor="email" className=" pb-1 dark:text-gray-300">
          {t("Password")}
        </label>
        <div className="relative mb-4">
          <input
            className="w-full p-2 border border-gray-300 rounded pr-10 dark:bg-gray-700 dark:text-gray-300"
            type={obscurePassword ? "password" : "text"}
            placeholder={t("Password")}
            {...zRegister("password")}
            required
          />
          <div
            className="absolute inset-y-0 right-0 flex items-center pr-3 cursor-pointer"
            onClick={() => setObscurePassword(!obscurePassword)}
          >
            {obscurePassword ? <Eye /> : <EyeOff />}
          </div>
        </div>
        {errors.password && (
          <span className="text-red-500 block dark:text-red-500">
            {t(errors.password.message || "")}
          </span>
        )}
        <button
          className="w-full bg-teal-600 text-white dark:bg-teal-600 dark:text-white py-2 font-semibold rounded mt-2"
          type="submit"
        >
          {t("Login")}
        </button>

        {showVerification && (
          <div className="mt-4 border-t pt-4">
            <label htmlFor="code" className="pb-1 block dark:text-gray-300">
              {t("Enter verification code")}
            </label>
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                {isResendDisabled ? (
                  <span>Code expires in: {formatCountdown()}</span>
                ) : (
                  <span>Code expired</span>
                )}
              </span>
            </div>
            <input
              id="code"
              className="w-full mb-2 p-2 border border-gray-300 rounded dark:bg-gray-700 dark:text-gray-300"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t("6-digit code")}
            />
            <div className="flex flex-col space-y-2">
              <button
                className="w-full bg-teal-700 text-white dark:bg-teal-700 dark:text-white py-2 font-semibold rounded"
                onClick={handleVerify}
                type="button"
              >
                {t("Verify and Sign In")}
              </button>
              <button
                className={`w-full flex items-center justify-center py-2 font-semibold rounded ${
                  isResendDisabled
                    ? "bg-gray-300 text-gray-500 cursor-not-allowed dark:bg-gray-300 dark:text-gray-500"
                    : "bg-teal-600 text-white dark:bg-teal-600 dark:text-white"
                }`}
                onClick={handleResendCode}
                disabled={isResendDisabled || resending}
                type="button"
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
            </div>
          </div>
        )}
      </form>
      <div className="mt-4 text-center">
        <span className="text-gray-600 dark:text-gray-300">
          {t("Don't have an account?")}
        </span>
        <Link
          to="/register"
          className="text-white dark:text-white hover:underline font-semibold"
        >
          {t("Register")}
        </Link>
        <br />
        <Link
          to="/forgot-password"
          className="text-white dark:text-white hover:underline"
        >
          {t("Forgot password?")}
        </Link>
      </div>
    </div>
  );
};
