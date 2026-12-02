import Head from "next/head";
import { FormEvent, useEffect, useState } from "react";
import ProtectedRoute from "../src/components/ProtectedRoute";
import { useAuth } from "../src/context/AuthContext";
import { authAPI } from "../src/services/api";

const inputClass =
  "appearance-none block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm placeholder-gray-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm";

const buttonClass =
  "inline-flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50";

type Status = { type: "success" | "error"; message: string } | null;

const StatusMessage = ({ status }: { status: Status }) =>
  status ? (
    <div
      className={`mb-4 p-3 rounded border ${
        status.type === "success"
          ? "bg-green-100 border-green-400 text-green-700"
          : "bg-red-100 border-red-400 text-red-700"
      }`}
    >
      {status.message}
    </div>
  ) : null;

const errorMessage = (err: unknown) =>
  err instanceof Error ? err.message : "An unknown error occurred";

const ProfilePage = () => {
  const { user, updateUser } = useAuth();

  // Username form
  const [username, setUsername] = useState("");
  const [usernameStatus, setUsernameStatus] = useState<Status>(null);
  const [savingUsername, setSavingUsername] = useState(false);

  // Password form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordStatus, setPasswordStatus] = useState<Status>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) setUsername(user.username);
  }, [user?.username]);

  const handleUsernameSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUsernameStatus(null);

    const trimmed = username.trim();
    if (!trimmed) {
      setUsernameStatus({ type: "error", message: "Username cannot be empty" });
      return;
    }
    if (trimmed === user?.username) {
      setUsernameStatus({ type: "error", message: "That's already your username" });
      return;
    }

    setSavingUsername(true);
    try {
      const updated = await authAPI.updateProfile({ username: trimmed });
      updateUser({ username: updated.username });
      setUsernameStatus({ type: "success", message: "Username updated" });
    } catch (err) {
      setUsernameStatus({ type: "error", message: errorMessage(err) });
    } finally {
      setSavingUsername(false);
    }
  };

  const handlePasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setPasswordStatus(null);

    if (!currentPassword || !newPassword) {
      setPasswordStatus({ type: "error", message: "Please fill in all fields" });
      return;
    }
    if (newPassword.length < 6) {
      setPasswordStatus({
        type: "error",
        message: "New password must be at least 6 characters long",
      });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordStatus({ type: "error", message: "New passwords do not match" });
      return;
    }

    setSavingPassword(true);
    try {
      await authAPI.updateProfile({ currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordStatus({ type: "success", message: "Password updated" });
    } catch (err) {
      setPasswordStatus({ type: "error", message: errorMessage(err) });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <ProtectedRoute>
      <Head>
        <title>Profile | Simple Recipes</title>
      </Head>

      <div className="max-w-xl mx-auto space-y-8">
        <h1 className="text-3xl font-extrabold text-gray-900">Profile</h1>

        <section className="bg-white py-6 px-4 shadow sm:rounded-lg sm:px-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Username</h2>
          <StatusMessage status={usernameStatus} />
          <form className="space-y-4" onSubmit={handleUsernameSubmit}>
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-gray-700"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <button type="submit" disabled={savingUsername} className={buttonClass}>
              {savingUsername ? "Saving..." : "Save username"}
            </button>
          </form>
        </section>

        <section className="bg-white py-6 px-4 shadow sm:rounded-lg sm:px-8">
          <h2 className="text-lg font-medium text-gray-900 mb-4">
            Change password
          </h2>
          <StatusMessage status={passwordStatus} />
          <form className="space-y-4" onSubmit={handlePasswordSubmit}>
            <div>
              <label
                htmlFor="current-password"
                className="block text-sm font-medium text-gray-700"
              >
                Current password
              </label>
              <input
                id="current-password"
                name="current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label
                htmlFor="new-password"
                className="block text-sm font-medium text-gray-700"
              >
                New password
              </label>
              <input
                id="new-password"
                name="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label
                htmlFor="confirm-password"
                className="block text-sm font-medium text-gray-700"
              >
                Confirm new password
              </label>
              <input
                id="confirm-password"
                name="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <button type="submit" disabled={savingPassword} className={buttonClass}>
              {savingPassword ? "Saving..." : "Change password"}
            </button>
          </form>
        </section>
      </div>
    </ProtectedRoute>
  );
};

export default ProfilePage;
