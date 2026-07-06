import { useLocation, useNavigate } from "react-router-dom";

export default function Verification() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || "";

  return (
    <div className="flex flex-col items-center justify-center min-h-screen">
      <div className="bg-[var(--theme-surface)] p-8 rounded shadow-md w-80 text-center dark:bg-gray-800 dark:text-gray-300">
        <h2 className="text-2xl mb-4">Check your email</h2>
        <p className="mb-4">
          A verification link has been sent to <b>{email}</b>. Please check your
          inbox and follow the instructions to verify your account.
        </p>
        <button
          className="w-full bg-teal-600 text-white py-2 rounded dark:bg-teal-900 dark:text-white"
          onClick={() => navigate("/login", { replace: true })}
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}
