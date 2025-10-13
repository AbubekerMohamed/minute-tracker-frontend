import React from "react";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import { uploadFile, getFileViewUrl, getAvatarUrl } from "../services/appwrite";
import { useNavigate } from "react-router-dom";

const Profile: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = React.useState("");
  const [avatarFileId, setAvatarFileId] = React.useState<string | undefined>(
    undefined
  );
  const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState<
    string | undefined
  >(undefined);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [isUploading, setIsUploading] = React.useState(false);
  // Change password local state
  const [oldPassword, setOldPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [changingPwd, setChangingPwd] = React.useState(false);
  const [pwdMessage, setPwdMessage] = React.useState<string | null>(null);
  const [pwdError, setPwdError] = React.useState<string | null>(null);
  const [showChangePassword, setShowChangePassword] = React.useState(false);

  React.useEffect(() => {
    if (user) {
      setName(user.name || "");
      if (user.avatar) {
        const url = getAvatarUrl(user.avatar);
        setAvatarPreviewUrl(url);
        setAvatarFileId(user.avatar);
      }
    }
  }, [user]);

  if (!user && !loading) {
    navigate("/login");
  }

  const onPickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setError(null);

    try {
      const uploaded = await uploadFile(file);
      setAvatarFileId(uploaded.id);
      setAvatarPreviewUrl(getFileViewUrl(uploaded.id));
    } catch {
      setError("Failed to upload avatar");
    } finally {
      setIsUploading(false);
      // Reset input to allow re-uploading same file
      e.target.value = "";
    }
  };

  const saveProfile = async () => {
    if (!user) return;
    setBusy(true);
    setMessage(null);
    setError(null);

    try {
      const res = await authFetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatar: avatarFileId }),
      });

      if (!res.ok) throw new Error("Failed to update profile");

      // Refresh user data
      const profileRes = await authFetch("/api/auth/profile");
      await profileRes.json();

      setMessage("Profile updated successfully!");
      setTimeout(() => location.reload(), 1500);
    } catch {
      setError("Failed to update profile. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    if (!user) return;
    setChangingPwd(true);
    setPwdMessage(null);
    setPwdError(null);

    try {
      if (!oldPassword || !newPassword || !confirmPassword) {
        setPwdError("Please fill in all password fields");
        return;
      }
      if (newPassword !== confirmPassword) {
        setPwdError("New passwords do not match");
        return;
      }
      if (newPassword.length < 6) {
        setPwdError("New password must be at least 6 characters");
        return;
      }

      const res = await authFetch(`/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({} as { message: string }));
        throw new Error(data?.message || "Failed to change password");
      }
      setPwdMessage("Password changed successfully");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch {
      setPwdError("Failed to change password");
    } finally {
      setChangingPwd(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-300">
            Your Profile
          </h1>
          <p className="text-gray-600 dark:text-gray-300 mt-2">
            Manage your personal information
          </p>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl overflow-hidden transition-all duration-300 hover:shadow-2xl">
          <div className="p-1 bg-gradient-to-r from-teal-500 to-teal-600"></div>

          <div className="p-6 sm:p-8">
            {message && (
              <div className="mb-5 p-3 rounded-lg bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 flex items-center animate-fadeIn">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-green-600 mr-2"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-green-700">{message}</span>
              </div>
            )}

            {error && (
              <div className="mb-5 p-3 rounded-lg bg-red-50 border border-red-200 flex items-center animate-fadeIn">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-5 w-5 text-red-600 mr-2"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                    clipRule="evenodd"
                  />
                </svg>
                <span className="text-red-700">{error}</span>
              </div>
            )}

            <div className="space-y-6">
              {/* Avatar Section */}
              <div className="flex flex-col items-center">
                <div className="relative group">
                  <div className="h-32 w-32 rounded-full bg-gradient-to-br from-teal-100 to-cyan-100 flex items-center justify-center overflow-hidden border-4 border-white shadow-lg">
                    {avatarPreviewUrl ? (
                      <img
                        src={avatarPreviewUrl}
                        alt="Profile"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="text-teal-500 text-4xl">
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={1.5}
                            d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                          />
                        </svg>
                      </div>
                    )}
                  </div>

                  {isUploading && (
                    <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center rounded-full">
                      <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-b-2 border-white"></div>
                    </div>
                  )}
                </div>

                <label className="mt-4 cursor-pointer flex items-center justify-center px-4 py-2 bg-teal-600 text-white rounded-full hover:bg-teal-700 transition-colors duration-300 shadow-md hover:shadow-lg">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5 mr-2"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z"
                      clipRule="evenodd"
                    />
                  </svg>
                  Change Photo
                  <input
                    type="file"
                    accept="image/png, image/jpeg,image/jpg"
                    onChange={onPickAvatar}
                    className="hidden"
                  />
                </label>
                <p className="mt-2 text-sm text-gray-500">
                  JPG, PNG or JPEG (max 5MB)
                </p>
              </div>

              {/* Name Field */}
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-medium text-gray-700 mb-2"
                >
                  Full Name
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-5 w-5 text-gray-400"
                      viewBox="0 0 20 20"
                      fill="currentColor"
                    >
                      <path
                        fillRule="evenodd"
                        d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
                        clipRule="evenodd"
                      />
                    </svg>
                  </div>
                  <input
                    id="name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 border bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-300"
                    placeholder="Enter your full name"
                  />
                </div>
              </div>

              {/* Change Password Section */}
              <div className="pt-2 border-t border-gray-100 dark:border-gray-700">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-300">
                    Change Password
                  </h2>
                  {!showChangePassword ? (
                    <button
                      type="button"
                      onClick={() => setShowChangePassword(true)}
                      className="px-4 py-2 bg-teal-600 hover:bg-teal-700 text-white rounded-xl transition-colors duration-300"
                    >
                      Change Password
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setShowChangePassword(false)}
                      className="px-4 py-2 bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-xl transition-colors duration-300 border border-gray-300 dark:border-gray-700"
                    >
                      Hide
                    </button>
                  )}
                </div>

                {showChangePassword && (
                  <>
                    {pwdMessage && (
                      <div className="mb-4 p-3 rounded-lg bg-green-50 dark:bg-green-900/30 border border-green-200 dark:border-green-800 text-green-700">
                        {pwdMessage}
                      </div>
                    )}
                    {pwdError && (
                      <div className="mb-4 p-3 rounded-lg bg-red-50 dark:bg-red-900/30 border border-red-200 dark:border-red-800 text-red-700">
                        {pwdError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label
                          htmlFor="oldPassword"
                          className="block text-sm font-medium text-gray-700 mb-2"
                        >
                          Current Password
                        </label>
                        <input
                          id="oldPassword"
                          type="password"
                          value={oldPassword}
                          onChange={(e) => setOldPassword(e.target.value)}
                          className="w-full px-4 py-3 border bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-300"
                          placeholder="Enter current password"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="newPassword"
                          className="block text-sm font-medium text-gray-700 mb-2"
                        >
                          New Password
                        </label>
                        <input
                          id="newPassword"
                          type="password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-4 py-3 border bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-300"
                          placeholder="Enter new password"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="confirmPassword"
                          className="block text-sm font-medium text-gray-700 mb-2"
                        >
                          Confirm New Password
                        </label>
                        <input
                          id="confirmPassword"
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          className="w-full px-4 py-3 border bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-700 rounded-xl focus:ring-2 focus:ring-teal-500 focus:border-teal-500 transition duration-300"
                          placeholder="Re-enter new password"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={changePassword}
                          disabled={changingPwd}
                          className={`px-4 py-3 text-center text-white rounded-xl font-medium transition-all duration-300 ${
                            changingPwd
                              ? "bg-teal-400 cursor-not-allowed"
                              : "bg-teal-600 hover:bg-teal-700 shadow-md hover:shadow-lg"
                          }`}
                        >
                          {changingPwd ? "Updating..." : "Update Password"}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  className="flex-1 px-4 py-3 text-center bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 rounded-xl hover:bg-gray-50 transition-colors duration-300 font-medium"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={saveProfile}
                  className={`flex-1 px-4 py-3 text-center text-white rounded-xl font-medium transition-all duration-300 flex items-center justify-center ${
                    busy
                      ? "bg-teal-400 cursor-not-allowed"
                      : "bg-teal-600 hover:bg-teal-700 shadow-md hover:shadow-lg"
                  }`}
                >
                  {busy ? (
                    <>
                      <svg
                        className="animate-spin -ml-1 mr-3 h-5 w-5 text-white"
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                      >
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                        ></circle>
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                        ></path>
                      </svg>
                      Saving...
                    </>
                  ) : (
                    "Save Changes"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
