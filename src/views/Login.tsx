import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import AppLoader from "../components/Common/Loader";
import { useAuth } from "../hooks/useAuth";
import { Eye, EyeOff } from "lucide-react";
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
  const {
    register: zRegister,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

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
        className="bg-white p-8 rounded shadow-md w-96"
      >
        <h2 className="text-xl font-semibold mb-2">
          {t("Login")}
          <span className="font-normal"> {t("to")} </span>
          <span className="text-teal-600 font-normal">MinuteTrack</span>
        </h2>
        {/* {error && <div className="text-red-500 mb-2">{error}</div>} */}
        <label htmlFor="email" className=" pb-1">
          {t("Email")}
        </label>
        <input
          id="email"
          className="w-full mb-2 p-2 border border-gray-300 rounded"
          type="email"
          placeholder={t("id@zamzambank.com")}
          {...zRegister("email")}
          required
        />
        {errors.email && (
          <span className="text-red-500 block">
            {t(errors.email.message || "")}
          </span>
        )}
        <label htmlFor="email" className=" pb-1">
          {t("Password")}
        </label>
        <div className="relative mb-4">
          <input
            className="w-full p-2 border border-gray-300 rounded pr-10"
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
          <span className="text-red-500 block">
            {t(errors.password.message || "")}
          </span>
        )}
        <button
          className="w-full bg-teal-600 text-white py-2 font-semibold rounded mt-2"
          type="submit"
        >
          {t("Login")}
        </button>

        {showVerification && (
          <div className="mt-4 border-t pt-4">
            <label htmlFor="code" className="pb-1 block">
              {t("Enter verification code")}
            </label>
            <input
              id="code"
              className="w-full mb-2 p-2 border border-gray-300 rounded"
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t("6-digit code")}
            />
            <button
              className="w-full bg-teal-700 text-white py-2 font-semibold rounded"
              onClick={handleVerify}
              type="button"
            >
              {t("Verify and Sign In")}
            </button>
          </div>
        )}
      </form>
      <div className="mt-4 text-center">
        <span className="text-gray-600">{t("Don't have an account?")}</span>
        <Link
          to="/register"
          className="text-white hover:underline font-semibold"
        >
          {t("Register")}
        </Link>
        <br />
        <Link to="/forgot-password" className="text-white hover:underline">
          {t("Forgot password?")}
        </Link>
      </div>
    </div>
  );
};
