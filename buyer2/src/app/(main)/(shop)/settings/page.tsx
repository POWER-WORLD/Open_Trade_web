"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { buyerApi } from "@/services/api";
import { getUser, setUser } from "@/services/auth";
import type { BuyerProfile } from "@/types/account";

const PHONE_REGEX = /^\+?[1-9]\d{9,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

type SettingsFormState = {
  full_name: string;
  email: string;
  phone: string;
  current_password: string;
  new_password: string;
  confirm_password: string;
};

type SettingsFormErrors = Partial<Record<keyof SettingsFormState, string>>;

const INITIAL_FORM_STATE: SettingsFormState = {
  full_name: "",
  email: "",
  phone: "",
  current_password: "",
  new_password: "",
  confirm_password: "",
};

export default function SettingsPage() {
  const router = useRouter();
  const [profile, setProfile] = useState<BuyerProfile | null>(null);
  const [formState, setFormState] = useState<SettingsFormState>(INITIAL_FORM_STATE);
  const [formErrors, setFormErrors] = useState<SettingsFormErrors>({});
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      setIsLoading(true);
      setError("");

      try {
        const response = await buyerApi.getProfile();
        const profilePayload = (response?.data?.profile ?? null) as BuyerProfile | null;

        if (!profilePayload) {
          throw new Error("Profile information is unavailable.");
        }

        if (isMounted) {
          setProfile(profilePayload);
          setFormState((previous) => ({
            ...previous,
            full_name: profilePayload.full_name,
            email: profilePayload.email,
            phone: profilePayload.phone,
          }));
        }
      } catch (requestError) {
        if (isMounted) {
          const message = requestError instanceof Error ? requestError.message : "Unable to load account settings.";
          setError(message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    void loadProfile();

    return () => {
      isMounted = false;
    };
  }, []);

  const wantsPasswordChange = useMemo(
    () =>
      Boolean(
        formState.current_password.trim() ||
          formState.new_password.trim() ||
          formState.confirm_password.trim(),
      ),
    [formState.current_password, formState.new_password, formState.confirm_password],
  );

  const handleInputChange = (field: keyof SettingsFormState) => (event: ChangeEvent<HTMLInputElement>) => {
    const nextValue = event.target.value;

    setFormState((previous) => ({
      ...previous,
      [field]: nextValue,
    }));

    setFormErrors((previous) => {
      if (!previous[field]) {
        return previous;
      }

      const nextErrors = { ...previous };
      delete nextErrors[field];
      return nextErrors;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const validationErrors = validateForm(formState);

    if (Object.keys(validationErrors).length > 0) {
      setFormErrors(validationErrors);
      return;
    }

    setFormErrors({});
    setIsSaving(true);

    try {
      const updateResponse = await buyerApi.updateProfile({
        full_name: formState.full_name.trim(),
        email: formState.email.trim().toLowerCase(),
        phone: formState.phone.trim(),
      });

      if (wantsPasswordChange) {
        await buyerApi.changePassword({
          current_password: formState.current_password,
          new_password: formState.new_password,
        });
      }

      const updatedProfile = (updateResponse?.data?.profile ?? null) as BuyerProfile | null;

      if (updatedProfile) {
        setProfile(updatedProfile);
        setFormState((previous) => ({
          ...previous,
          full_name: updatedProfile.full_name,
          email: updatedProfile.email,
          phone: updatedProfile.phone,
          current_password: "",
          new_password: "",
          confirm_password: "",
        }));

        const existingUser = getUser();

        if (existingUser) {
          setUser({
            ...existingUser,
            full_name: updatedProfile.full_name,
            fullName: updatedProfile.full_name,
            email: updatedProfile.email,
            phone: updatedProfile.phone,
          });
        }
      }

      router.push("/profile?updated=1");
      router.refresh();
    } catch (requestError) {
      const message = requestError instanceof Error ? requestError.message : "Unable to save account settings.";
      setError(message);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <RequireAuth>
      <AccountPageShell
        title="Account Settings"
        subtitle="Update your profile details and password with secure validation and reliable save behavior."
      >
        <ResponseAlert message={error} variant="error" className="mb-4" />

        {isLoading ? (
          <article className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-600 shadow-sm sm:p-6">
            Loading your account settings...
          </article>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <form className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" onSubmit={handleSubmit}>
              <div className="mb-5 border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900">Profile Information</h2>
                <p className="mt-1 text-sm text-slate-600">Keep your account details accurate for orders and communication.</p>
              </div>

              <div className="space-y-4">
                <InputField
                  id="full_name"
                  label="Full Name"
                  value={formState.full_name}
                  onChange={handleInputChange("full_name")}
                  error={formErrors.full_name}
                  autoComplete="name"
                  placeholder="Jane Doe"
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField
                    id="email"
                    label="Email Address"
                    type="email"
                    value={formState.email}
                    onChange={handleInputChange("email")}
                    error={formErrors.email}
                    autoComplete="email"
                    placeholder="you@example.com"
                  />

                  <InputField
                    id="phone"
                    label="Phone Number"
                    type="tel"
                    value={formState.phone}
                    onChange={handleInputChange("phone")}
                    error={formErrors.phone}
                    autoComplete="tel"
                    placeholder="+15551234567"
                  />
                </div>
              </div>

              <div className="mt-7 border-t border-slate-200 pt-5">
                <h3 className="text-lg font-bold text-slate-900">Password Change</h3>
                <p className="mt-1 text-sm text-slate-600">Leave these fields empty if you do not want to update your password.</p>

                <div className="mt-4 grid grid-cols-1 gap-4">
                  <InputField
                    id="current_password"
                    label="Current Password"
                    type="password"
                    value={formState.current_password}
                    onChange={handleInputChange("current_password")}
                    error={formErrors.current_password}
                    autoComplete="current-password"
                    placeholder="Current password"
                  />

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <InputField
                      id="new_password"
                      label="New Password"
                      type="password"
                      value={formState.new_password}
                      onChange={handleInputChange("new_password")}
                      error={formErrors.new_password}
                      autoComplete="new-password"
                      placeholder="New secure password"
                    />

                    <InputField
                      id="confirm_password"
                      label="Confirm New Password"
                      type="password"
                      value={formState.confirm_password}
                      onChange={handleInputChange("confirm_password")}
                      error={formErrors.confirm_password}
                      autoComplete="new-password"
                      placeholder="Repeat new password"
                    />
                  </div>
                </div>

                {wantsPasswordChange ? (
                  <p className="mt-3 text-xs text-slate-500">
                    Password must be 8-128 characters and include upper, lower, number, and special character.
                  </p>
                ) : null}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-5">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
                  {isSaving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>

            <aside className="space-y-4">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Account Summary</h3>
                {profile ? (
                  <dl className="mt-3 space-y-2 text-sm">
                    <SummaryRow label="User ID" value={profile.user_id} />
                    <SummaryRow label="Buyer ID" value={profile.buyer_id} />
                    <SummaryRow label="Email verified" value={profile.email_verified ? "Yes" : "No"} />
                    <SummaryRow label="Phone verified" value={profile.phone_verified ? "Yes" : "No"} />
                  </dl>
                ) : (
                  <p className="mt-3 text-sm text-slate-600">Profile summary unavailable.</p>
                )}
              </article>

              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Tips</h3>
                <ul className="mt-3 space-y-2 text-sm text-slate-700">
                  <li className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">Use an active phone number for order updates.</li>
                  <li className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">Keep your email current for account recovery.</li>
                  <li className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">Choose a unique password to secure your buyer account.</li>
                </ul>
              </article>
            </aside>
          </div>
        )}
      </AccountPageShell>
    </RequireAuth>
  );
}

type InputFieldProps = {
  id: string;
  label: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  error?: string;
  type?: string;
  autoComplete?: string;
  placeholder?: string;
};

function InputField({
  id,
  label,
  value,
  onChange,
  error,
  type = "text",
  autoComplete,
  placeholder,
}: InputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className={`w-full rounded-xl border bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition focus:ring-2 ${
          error
            ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
            : "border-slate-300 focus:border-slate-500 focus:ring-slate-200"
        }`}
      />
      {error ? <p className="mt-1 text-xs font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}

type SummaryRowProps = {
  label: string;
  value: string;
};

function SummaryRow({ label, value }: SummaryRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right font-semibold text-slate-900">{value}</dd>
    </div>
  );
}

function validateForm(formState: SettingsFormState): SettingsFormErrors {
  const errors: SettingsFormErrors = {};

  const fullName = formState.full_name.trim();
  const email = formState.email.trim();
  const phone = formState.phone.trim();
  const currentPassword = formState.current_password;
  const newPassword = formState.new_password;
  const confirmPassword = formState.confirm_password;

  if (fullName.length < 2 || fullName.length > 120) {
    errors.full_name = "Full name must be between 2 and 120 characters.";
  }

  if (!EMAIL_REGEX.test(email)) {
    errors.email = "Please provide a valid email address.";
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.phone = "Phone must be in a valid international format, for example +15551234567.";
  }

  const wantsPasswordChange = Boolean(
    currentPassword.trim() || newPassword.trim() || confirmPassword.trim(),
  );

  if (wantsPasswordChange) {
    if (!currentPassword.trim()) {
      errors.current_password = "Current password is required to set a new password.";
    }

    if (!newPassword.trim()) {
      errors.new_password = "New password is required.";
    } else if (!PASSWORD_REGEX.test(newPassword)) {
      errors.new_password =
        "Password must be 8-128 chars and include upper, lower, number, and special character.";
    }

    if (!confirmPassword.trim()) {
      errors.confirm_password = "Please confirm your new password.";
    } else if (newPassword !== confirmPassword) {
      errors.confirm_password = "Confirm password does not match the new password.";
    }

    if (currentPassword && newPassword && currentPassword === newPassword) {
      errors.new_password = "New password must be different from current password.";
    }
  }

  return errors;
}
