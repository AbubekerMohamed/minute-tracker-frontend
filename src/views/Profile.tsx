import React from "react";
import { useAuth } from "../hooks/useAuth";
import { authFetch } from "../services/api";
import { uploadFile, getFileViewUrl, getAvatarUrl } from "../services/appwrite";
import { useNavigate } from "react-router-dom";
import { FormSheet } from "../components/Common/FormSheet";
import {
  FormGrid,
  FormField,
  MinimalInput,
  MinimalToggle,
} from "../components/Common/FormFields";
import { toast } from "react-hot-toast";
import {
  Camera,
  Lock,
  Mail,
  User as UserIcon,
  ShieldCheck,
} from "lucide-react";

const Profile: React.FC = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = React.useState("");
  const [avatarFileId, setAvatarFileId] = React.useState<string | undefined>(
    undefined,
  );
  const [avatarPreviewUrl, setAvatarPreviewUrl] = React.useState<
    string | undefined
  >(undefined);
  const [busy, setBusy] = React.useState(false);
  const [isUploading, setIsUploading] = React.useState(false);
  const [oldPassword, setOldPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [changingPwd, setChangingPwd] = React.useState(false);
  const [showChangePassword, setShowChangePassword] = React.useState(false);
  const [pwdErrors, setPwdErrors] = React.useState<{
    old?: string;
    new?: string;
    confirm?: string;
  }>({});

  React.useEffect(() => {
    if (user) {
      setName(user.name || "");
      if (user.avatar) {
        setAvatarPreviewUrl(getAvatarUrl(user.avatar));
        setAvatarFileId(user.avatar);
      }
    }
  }, [user]);

  if (!user && !loading) navigate("/login");

  const onPickAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const uploaded = await uploadFile(file);
      setAvatarFileId(uploaded.id);
      setAvatarPreviewUrl(getFileViewUrl(uploaded.id));
      toast.success("Avatar uploaded");
    } catch {
      toast.error("Failed to upload avatar");
    } finally {
      setIsUploading(false);
      e.target.value = "";
    }
  };

  const saveProfile = async () => {
    if (!user) return;
    setBusy(true);
    try {
      const res = await authFetch(`/api/users/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, avatar: avatarFileId }),
      });
      if (!res.ok) throw new Error();
      toast.success("Profile updated successfully!");
      setTimeout(() => location.reload(), 1000);
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setBusy(false);
    }
  };

  const changePassword = async () => {
    if (!user) return;
    // Client-side validation
    const errors: { old?: string; new?: string; confirm?: string } = {};
    if (!oldPassword) errors.old = "Current password is required.";
    if (!newPassword) errors.new = "New password is required.";
    else if (newPassword.length < 8)
      errors.new = "Password must be at least 8 characters.";
    else if (!/[A-Z]/.test(newPassword))
      errors.new = "Must contain at least one uppercase letter.";
    else if (!/[0-9]/.test(newPassword))
      errors.new = "Must contain at least one number.";
    if (!confirmPassword) errors.confirm = "Please confirm your new password.";
    else if (newPassword !== confirmPassword)
      errors.confirm = "Passwords do not match.";
    setPwdErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setChangingPwd(true);
    try {
      const res = await authFetch(`/api/auth/change-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ oldPassword, newPassword }),
      });
      if (!res.ok) throw new Error();
      toast.success("Password changed successfully");
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPwdErrors({});
      setShowChangePassword(false);
    } catch {
      toast.error("Failed to change password");
    } finally {
      setChangingPwd(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--theme-background)]">
        <div className="animate-spin rounded-full h-8 w-8 border-t-2 border-[var(--color-primary)]"></div>
      </div>
    );
  }

  const actions = (
    <div className="flex gap-2">
      <button
        onClick={saveProfile}
        disabled={busy}
        className="px-4 py-1.5 bg-[var(--color-primary)] text-white rounded-[4px] font-bold text-[13px] hover:opacity-90 disabled:opacity-50 transition-all shadow-sm"
      >
        {busy ? "Saving..." : "Save Changes"}
      </button>
      <button
        onClick={() => navigate(-1)}
        className="px-4 py-1.5 bg-[var(--theme-surface)] dark:bg-slate-700 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600 rounded-[4px] font-bold text-[13px] hover:bg-[#FAF9F5] transition-colors"
      >
        Discard
      </button>
    </div>
  );

  return (
    <FormSheet title="User Profile" actions={actions}>
      <div className="max-w-5xl mx-auto py-10">
        {/* Profile Header Card */}
        <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 rounded-2xl border border-slate-100 dark:border-slate-800 p-8 mb-8">
          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Avatar Section */}
            <div className="relative group shrink-0">
              <div className="h-32 w-32 rounded-2xl overflow-hidden border-2 border-slate-200 dark:border-slate-700 bg-[#FAF9F5] dark:bg-slate-900 flex items-center justify-center shadow-lg">
                {avatarPreviewUrl ? (
                  <img
                    src={avatarPreviewUrl}
                    alt="Profile"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                ) : (
                  <UserIcon className="h-16 w-16 text-slate-300 dark:text-slate-700" />
                )}
              </div>
              <label className="absolute bottom-[-8px] right-[-8px] h-10 w-10 bg-[var(--theme-surface)] dark:bg-slate-800 border-2 border-slate-200 dark:border-slate-700 rounded-full flex items-center justify-center cursor-pointer shadow-xl hover:bg-[#FAF9F5] transition-colors group-hover:scale-110">
                <Camera className="h-5 w-5 text-[var(--color-primary)]" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={onPickAvatar}
                  className="hidden"
                />
              </label>
              {isUploading && (
                <div className="absolute inset-0 bg-[var(--theme-surface)]/60 dark:bg-slate-900/60 backdrop-blur-[2px] flex items-center justify-center rounded-2xl">
                  <div className="animate-spin rounded-full h-6 w-6 border-t-2 border-[var(--color-primary)]"></div>
                </div>
              )}
            </div>
            
            {/* User Info */}
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
                {user?.name}
              </h1>
              <p className="text-sm font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-widest mb-3">
                {(user as any)?.isSuperAdmin
                  ? "System Administrator"
                  : "Department Member"}
              </p>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {user?.email}
              </p>
            </div>
          </div>
        </div>

        {/* Form Sections */}
        <div className="space-y-8">
          {/* Account Information */}
          <section>
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
                <UserIcon className="h-5 w-5 text-[var(--color-primary)]" />
              </div>
              <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Account Information</h2>
            </div>
            <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-xl border border-slate-100 dark:border-slate-800">
              <FormGrid>
                <FormField label="Full Name">
                  <div className="relative">
                    <UserIcon className="absolute left-0 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-300" />
                    <MinimalInput
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your name"
                      className="pl-7"
                    />
                  </div>
                </FormField>
              </FormGrid>
            </div>
          </section>

          {/* Security & Access */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[var(--color-primary)]/10">
                  <ShieldCheck className="h-5 w-5 text-[var(--color-primary)]" />
                </div>
                <h2 className="text-lg font-semibold text-slate-800 dark:text-white">Security & Access</h2>
              </div>
              <MinimalToggle
                label={showChangePassword ? "Collapse" : "Change Password"}
                checked={showChangePassword}
                onChange={setShowChangePassword}
              />
            </div>

            {showChangePassword && (
              <div className="space-y-6 animate-in slide-in-from-top-4 duration-500">
                <div className="bg-[#FAF9F5]/50 dark:bg-slate-900/50 p-6 rounded-xl border border-slate-100 dark:border-slate-800">
                  <FormGrid>
                    <FormField label="Current Password">
                      <div className="space-y-1">
                        <MinimalInput
                          type="password"
                          value={oldPassword}
                          onChange={(e) => {
                            setOldPassword(e.target.value);
                            if (pwdErrors.old)
                              setPwdErrors((p) => ({ ...p, old: undefined }));
                          }}
                          placeholder="••••••••"
                        />
                        {pwdErrors.old && (
                          <p className="text-[11px] font-semibold text-rose-500 mt-1">
                            {pwdErrors.old}
                          </p>
                        )}
                      </div>
                    </FormField>
                    <div />
                    <FormField label="New Password">
                      <div className="space-y-1">
                        <MinimalInput
                          type="password"
                          value={newPassword}
                          onChange={(e) => {
                            setNewPassword(e.target.value);
                            if (pwdErrors.new)
                              setPwdErrors((p) => ({ ...p, new: undefined }));
                          }}
                          placeholder="••••••••"
                        />
                        {pwdErrors.new && (
                          <p className="text-[11px] font-semibold text-rose-500 mt-1">
                            {pwdErrors.new}
                          </p>
                        )}
                      </div>
                    </FormField>
                    <FormField label="Confirm New Password">
                      <div className="space-y-1">
                        <MinimalInput
                          type="password"
                          value={confirmPassword}
                          onChange={(e) => {
                            setConfirmPassword(e.target.value);
                            if (pwdErrors.confirm)
                              setPwdErrors((p) => ({
                              ...p,
                              confirm: undefined,
                            }));
                          }}
                          placeholder="••••••••"
                        />
                        {pwdErrors.confirm && (
                          <p className="text-[11px] font-semibold text-rose-500 mt-1">
                            {pwdErrors.confirm}
                          </p>
                        )}
                      </div>
                    </FormField>
                  </FormGrid>
                  <div className="flex justify-end mt-6">
                    <button
                      onClick={changePassword}
                      disabled={changingPwd}
                      className="px-6 py-2 bg-[var(--color-primary)] text-white rounded-[4px] font-bold text-[13px] hover:opacity-90 disabled:opacity-50 transition-all"
                    >
                      {changingPwd ? "Updating..." : "Update Password"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </FormSheet>
  );
};

export default Profile;
