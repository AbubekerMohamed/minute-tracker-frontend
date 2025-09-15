import React from "react";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import { uploadFile, getFileViewUrl } from "../services/appwrite";
import { useNavigate } from "react-router-dom";

const Profile: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = React.useState("");
  const [role, setRole] = React.useState<string>("");
  const [avatarFileId, setAvatarFileId] = React.useState<string | undefined>(
    undefined
  );
  const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState<
    string | undefined
  >(undefined);
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [resetStep, setResetStep] = React.useState<
    "idle" | "code-sent" | "done"
  >("idle");
  const [resetCode, setResetCode] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");

  React.useEffect(() => {
    if (user) {
      setName(user.name || "");
      setRole(user.role);
      if (user.avatar) {
        // If avatar looks like an ID, show through view URL; else use as-is
        const maybeId = user.avatar;
        const url = maybeId.startsWith("http")
          ? maybeId
          : getFileViewUrl(maybeId);
        setAvatarPreviewUrl(url);
        setAvatarFileId(maybeId);
      }
    }
  }, [user]);

  if (!user && !loading) {
    navigate("/login");
  }

  const onPickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const uploaded = await uploadFile(file);
      setAvatarFileId(uploaded.id);
      setAvatarPreviewUrl(getFileViewUrl(uploaded.id));
    } catch (err) {
      setError("Failed to upload avatar");
    } finally {
      setBusy(false);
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
      // Refresh profile in memory
      const profileRes = await authFetch("/api/auth/profile");
      const fresh = await profileRes.json();
      // Locally update preview message
      setMessage("Profile updated");
      // Best-effort: if profile response lacks avatar URL, fallback to existing preview
      if (!fresh.avatar && avatarPreviewUrl) {
        fresh.avatar = avatarPreviewUrl;
      }
      // Force reload to update sidebar info quickly
      // eslint-disable-next-line no-restricted-globals
      location.reload();
    } catch (err) {
      setError("Failed to update profile");
    } finally {
      setBusy(false);
    }
  };

  const sendResetCode = async () => {
    if (!user?.email) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await authFetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email }),
      });
      if (!res.ok) throw new Error("Failed");
      setResetStep("code-sent");
      setMessage("Reset code sent to your email");
    } catch {
      setError("Failed to send reset code");
    } finally {
      setBusy(false);
    }
  };

  const doResetPassword = async () => {
    if (!user?.email || !resetCode || !newPassword) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await authFetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          code: resetCode,
          newPassword,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setResetStep("done");
      setMessage("Password reset successfully");
      setResetCode("");
      setNewPassword("");
    } catch {
      setError("Failed to reset password");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto rounded-xl shadow-lg p-6 md:p-8 mt-10 border">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Edit Profile</h2>
      {message && <div className="mb-3 text-green-600 text-sm">{message}</div>}
      {error && <div className="mb-3 text-red-600 text-sm">{error}</div>}
      <div className="space-y-5">
        <div>
          <label className="block text-sm font-medium mb-1">Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Role</label>
          <input
            type="text"
            value={role}
            readOnly
            className="w-full border border-gray-200 bg-gray-50 text-gray-600 rounded-lg px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Avatar</label>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-full bg-gray-200 overflow-hidden flex items-center justify-center">
              {avatarPreviewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarPreviewUrl}
                  alt="avatar"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-xs text-gray-500">No avatar</span>
              )}
            </div>
            <input type="file" accept="image/*" onChange={onPickAvatar} />
          </div>
        </div>
        <div className="flex gap-2 justify-end">
          <button
            type="button"
            className="bg-gray-200 text-gray-700 rounded px-4 py-2"
            onClick={() => navigate(-1)}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={saveProfile}
            className="bg-teal-600 text-white rounded px-4 py-2"
          >
            Save Changes
          </button>
        </div>
      </div>

      <div className="mt-8 border-t pt-6">
        <h3 className="text-lg font-semibold mb-2">Reset Password</h3>
        {resetStep === "idle" && (
          <button
            type="button"
            className="bg-gray-100 text-gray-800 rounded px-3 py-2"
            onClick={sendResetCode}
            disabled={busy}
          >
            Send Reset Code
          </button>
        )}
        {resetStep !== "idle" && (
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Code</label>
              <input
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">
                New Password
              </label>
              <input
                type="password"
                className="w-full border border-gray-300 rounded-lg px-3 py-2"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                className="bg-teal-600 text-white rounded px-4 py-2"
                onClick={doResetPassword}
                disabled={busy || !resetCode || !newPassword}
              >
                Reset Password
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
