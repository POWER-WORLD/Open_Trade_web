"use client";

import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useEffect, useMemo, useState } from "react";

import { AccountPageShell } from "@/components/account/AccountPageShell";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { ResponseAlert } from "@/components/ui/ResponseAlert";
import { SkeletonBlock } from "@/components/ui/SkeletonLoader";
import { buyerApi } from "@/services/api";
import { getUser, setUser } from "@/services/auth";
import { uploadFileDirectToCloudinary } from "@/services/cloudinaryUpload";
import type { BuyerProfile } from "@/types/account";

const PHONE_REGEX = /^\+?[1-9]\d{9,14}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,128}$/;

type SettingsFormState = {
  buyer_full_name: string;
  buyer_email: string;
  buyer_phone_number: string;
  current_password: string;
  new_password: string;
  confirm_password: string;
};

type SettingsFormErrors = Partial<Record<keyof SettingsFormState, string>>;

const INITIAL_FORM_STATE: SettingsFormState = {
  buyer_full_name: "",
  buyer_email: "",
  buyer_phone_number: "",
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

  // Avatar states
  const [avatarUrl, setAvatarUrl] = useState("");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [avatarMessage, setAvatarMessage] = useState<{ text: string; variant: "success" | "error" } | null>(null);

  // Email update modal states
  const [isEmailModalOpen, setIsEmailModalOpen] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState("");
  const [emailOtpInput, setEmailOtpInput] = useState("");
  const [emailStep, setEmailStep] = useState<1 | 2>(1);
  const [isSendingEmailOtp, setIsSendingEmailOtp] = useState(false);
  const [isUpdatingEmail, setIsUpdatingEmail] = useState(false);
  const [emailModalError, setEmailModalError] = useState("");
  const [emailModalSuccess, setEmailModalSuccess] = useState("");
  const [emailTimer, setEmailTimer] = useState(60);

  // Phone update modal states
  const [isPhoneModalOpen, setIsPhoneModalOpen] = useState(false);
  const [newPhoneInput, setNewPhoneInput] = useState("");
  const [isUpdatingPhone, setIsUpdatingPhone] = useState(false);
  const [phoneModalError, setPhoneModalError] = useState("");
  const [phoneModalSuccess, setPhoneModalSuccess] = useState("");

  // Phone verification steps
  const [phoneStep, setPhoneStep] = useState<1 | 2>(1);
  const [phoneOtpInput, setPhoneOtpInput] = useState("");
  const [phoneTimer, setPhoneTimer] = useState(60);
  const [isSendingPhoneOtp, setIsSendingPhoneOtp] = useState(false);

  // Countdown timer for resend
  useEffect(() => {
    if (!isEmailModalOpen || emailStep === 1 || emailTimer <= 0) return;
    const interval = setInterval(() => {
      setEmailTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isEmailModalOpen, emailStep, emailTimer]);

  // Countdown timer for phone resend
  useEffect(() => {
    if (!isPhoneModalOpen || phoneStep === 1 || phoneTimer <= 0) return;
    const interval = setInterval(() => {
      setPhoneTimer((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isPhoneModalOpen, phoneStep, phoneTimer]);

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
          setAvatarUrl(profilePayload.buyer_profile_image || "");
          setFormState((previous) => ({
            ...previous,
            buyer_full_name: profilePayload.buyer_full_name,
            buyer_email: profilePayload.buyer_email,
            buyer_phone_number: profilePayload.buyer_phone_number,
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

  const handleOpenEmailUpdate = () => {
    if (!profile) return;
    setNewEmailInput("");
    setEmailOtpInput("");
    setEmailStep(1);
    setEmailModalError("");
    setEmailModalSuccess("");
    setIsEmailModalOpen(true);
  };

  const handleOpenPhoneUpdate = () => {
    if (!profile) return;
    setNewPhoneInput(profile.buyer_phone_number);
    setPhoneOtpInput("");
    setPhoneStep(1);
    setPhoneModalError("");
    setPhoneModalSuccess("");
    setIsPhoneModalOpen(true);
  };

  const handleStartEmailVerification = async () => {
    if (!profile) return;
    setNewEmailInput(profile.buyer_email);
    setEmailOtpInput("");
    setEmailStep(2);
    setEmailModalError("");
    setEmailModalSuccess("");
    setIsEmailModalOpen(true);

    setIsSendingEmailOtp(true);
    try {
      await buyerApi.sendUpdateProfileOtp({ buyer_email: profile.buyer_email });
      setEmailTimer(60);
      setEmailModalSuccess("Verification code sent to your email.");
    } catch (err: any) {
      setEmailModalError(err?.message || "Failed to send verification code.");
      setEmailStep(1);
    } finally {
      setIsSendingEmailOtp(false);
    }
  };

  const handleStartPhoneVerification = async () => {
    if (!profile) return;
    setNewPhoneInput(profile.buyer_phone_number);
    setPhoneOtpInput("");
    setPhoneStep(2);
    setPhoneModalError("");
    setPhoneModalSuccess("");
    setIsPhoneModalOpen(true);

    setIsSendingPhoneOtp(true);
    try {
      await buyerApi.sendUpdateProfileOtp({ buyer_phone_number: profile.buyer_phone_number });
      setPhoneTimer(60);
      setPhoneModalSuccess("Verification code sent to your email for your phone number.");
    } catch (err: any) {
      setPhoneModalError(err?.message || "Failed to send verification code.");
      setPhoneStep(1);
    } finally {
      setIsSendingPhoneOtp(false);
    }
  };

  const handleAvatarUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setAvatarMessage({ text: "Please select a valid image file.", variant: "error" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setAvatarMessage({ text: "Image file size should not exceed 5MB.", variant: "error" });
      return;
    }

    setAvatarMessage(null);
    setIsUploadingAvatar(true);

    try {
      const uploadResult = await uploadFileDirectToCloudinary({
        file,
        folder: "buyer_avatars",
      });

      const nextAvatarUrl = uploadResult.secureUrl;
      const response = await buyerApi.updateProfile({
        buyer_profile_image: nextAvatarUrl,
      });

      const updatedProfile = (response?.data?.profile ?? null) as BuyerProfile | null;
      if (updatedProfile) {
        setProfile(updatedProfile);
        setAvatarUrl(updatedProfile.buyer_profile_image || nextAvatarUrl);
        const existingUser = getUser();
        if (existingUser) {
          setUser({
            ...existingUser,
            buyer_profile_image: updatedProfile.buyer_profile_image || nextAvatarUrl,
          });
        }
      } else {
        setAvatarUrl(nextAvatarUrl);
      }

      setAvatarMessage({ text: "Profile photo updated successfully!", variant: "success" });
    } catch (err: any) {
      setAvatarMessage({ text: err?.message || "Failed to upload profile photo.", variant: "error" });
    } finally {
      setIsUploadingAvatar(false);
      event.target.value = "";
    }
  };

  const handleRemoveAvatar = async () => {
    setAvatarMessage(null);
    setIsUploadingAvatar(true);

    try {
      const response = await buyerApi.updateProfile({
        buyer_profile_image: null,
      });

      const updatedProfile = (response?.data?.profile ?? null) as BuyerProfile | null;
      if (updatedProfile) {
        setProfile(updatedProfile);
        setAvatarUrl("");
        const existingUser = getUser();
        if (existingUser) {
          setUser({
            ...existingUser,
            buyer_profile_image: undefined,
          });
        }
      } else {
        setAvatarUrl("");
      }

      setAvatarMessage({ text: "Profile photo removed successfully.", variant: "success" });
    } catch (err: any) {
      setAvatarMessage({ text: err?.message || "Failed to remove profile photo.", variant: "error" });
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleSendEmailOtp = async (e: FormEvent) => {
    e.preventDefault();
    setEmailModalError("");
    setEmailModalSuccess("");

    if (!EMAIL_REGEX.test(newEmailInput.trim())) {
      setEmailModalError("Please provide a valid email address.");
      return;
    }

    if (newEmailInput.trim().toLowerCase() === profile?.buyer_email.toLowerCase()) {
      setEmailModalError("New email must be different from current email.");
      return;
    }

    setIsSendingEmailOtp(true);
    try {
      await buyerApi.sendUpdateProfileOtp({ buyer_email: newEmailInput.trim().toLowerCase() });
      setEmailStep(2);
      setEmailTimer(60);
      setEmailModalSuccess("Verification code sent to your new email address.");
    } catch (err: any) {
      setEmailModalError(err?.message || "Failed to send verification code. Please try again.");
    } finally {
      setIsSendingEmailOtp(false);
    }
  };

  const handleResendEmailOtp = async () => {
    if (emailTimer > 0 || isSendingEmailOtp) return;
    setEmailModalError("");
    setEmailModalSuccess("");
    setIsSendingEmailOtp(true);
    try {
      await buyerApi.sendUpdateProfileOtp({ buyer_email: newEmailInput.trim().toLowerCase() });
      setEmailTimer(60);
      setEmailModalSuccess("A new verification code has been sent.");
    } catch (err: any) {
      setEmailModalError(err?.message || "Failed to resend code.");
    } finally {
      setIsSendingEmailOtp(false);
    }
  };

  const handleResendPhoneOtp = async () => {
    if (phoneTimer > 0 || isSendingPhoneOtp) return;
    setPhoneModalError("");
    setPhoneModalSuccess("");
    setIsSendingPhoneOtp(true);
    try {
      await buyerApi.sendUpdateProfileOtp({ buyer_phone_number: newPhoneInput.trim() });
      setPhoneTimer(60);
      setPhoneModalSuccess("A new verification code has been sent.");
    } catch (err: any) {
      setPhoneModalError(err?.message || "Failed to resend code.");
    } finally {
      setIsSendingPhoneOtp(false);
    }
  };

  const handleVerifyAndUpdateEmail = async (e: FormEvent) => {
    e.preventDefault();
    setEmailModalError("");
    setEmailModalSuccess("");

    if (emailOtpInput.length !== 6 || !/^\d+$/.test(emailOtpInput)) {
      setEmailModalError("Please enter a valid 6-digit verification code.");
      return;
    }

    setIsUpdatingEmail(true);
    try {
      const updateResponse = await buyerApi.updateProfile({
        buyer_full_name: formState.buyer_full_name.trim(),
        buyer_email: newEmailInput.trim().toLowerCase(),
        buyer_phone_number: formState.buyer_phone_number.trim(),
        buyer_email_otp: emailOtpInput,
      });

      const updatedProfile = (updateResponse?.data?.profile ?? null) as BuyerProfile | null;
      if (updatedProfile) {
        setProfile(updatedProfile);
        setFormState((prev) => ({
          ...prev,
          buyer_email: updatedProfile.buyer_email,
        }));

        const existingUser = getUser();
        if (existingUser) {
          setUser({
            ...existingUser,
            buyer_email: updatedProfile.buyer_email,
          });
        }
      }

      setEmailModalSuccess("Email address updated successfully!");
      setTimeout(() => {
        setIsEmailModalOpen(false);
      }, 1000);
    } catch (err: any) {
      setEmailModalError(err?.message || "Verification failed. Please check your code.");
    } finally {
      setIsUpdatingEmail(false);
    }
  };

  const handleUpdatePhone = async (e: FormEvent) => {
    e.preventDefault();
    setPhoneModalError("");
    setPhoneModalSuccess("");

    if (phoneStep === 1) {
      if (!PHONE_REGEX.test(newPhoneInput.trim())) {
        setPhoneModalError("Phone must be in a valid international format, for example +15551234567.");
        return;
      }

      setIsUpdatingPhone(true);
      try {
        const updateResponse = await buyerApi.updateProfile({
          buyer_full_name: formState.buyer_full_name.trim(),
          buyer_email: formState.buyer_email.trim().toLowerCase(),
          buyer_phone_number: newPhoneInput.trim(),
        });

        const updatedProfile = (updateResponse?.data?.profile ?? null) as BuyerProfile | null;
        if (updatedProfile) {
          setProfile(updatedProfile);
          setFormState((prev) => ({
            ...prev,
            buyer_phone_number: updatedProfile.buyer_phone_number,
          }));

          const existingUser = getUser();
          if (existingUser) {
            setUser({
              ...existingUser,
              buyer_phone_number: updatedProfile.buyer_phone_number,
            });
          }
        }

        setPhoneModalSuccess("Phone number updated successfully!");
        setTimeout(() => {
          setIsPhoneModalOpen(false);
        }, 1000);
      } catch (err: any) {
        setPhoneModalError(err?.message || "Failed to update phone number.");
      } finally {
        setIsUpdatingPhone(false);
      }
    } else {
      if (phoneOtpInput.length !== 6 || !/^\d+$/.test(phoneOtpInput)) {
        setPhoneModalError("Please enter a valid 6-digit verification code.");
        return;
      }

      setIsUpdatingPhone(true);
      try {
        const updateResponse = await buyerApi.updateProfile({
          buyer_full_name: formState.buyer_full_name.trim(),
          buyer_email: formState.buyer_email.trim().toLowerCase(),
          buyer_phone_number: newPhoneInput.trim(),
          buyer_phone_otp: phoneOtpInput,
        });

        const updatedProfile = (updateResponse?.data?.profile ?? null) as BuyerProfile | null;
        if (updatedProfile) {
          setProfile(updatedProfile);
          setFormState((prev) => ({
            ...prev,
            buyer_phone_number: updatedProfile.buyer_phone_number,
          }));

          const existingUser = getUser();
          if (existingUser) {
            setUser({
              ...existingUser,
              buyer_phone_number: updatedProfile.buyer_phone_number,
            });
          }
        }

        setPhoneModalSuccess("Phone number verified successfully!");
        setTimeout(() => {
          setIsPhoneModalOpen(false);
        }, 1000);
      } catch (err: any) {
        setPhoneModalError(err?.message || "Verification failed. Please check your code.");
      } finally {
        setIsUpdatingPhone(false);
      }
    }
  };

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
        buyer_full_name: formState.buyer_full_name.trim(),
        buyer_email: formState.buyer_email.trim().toLowerCase(),
        buyer_phone_number: formState.buyer_phone_number.trim(),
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
          buyer_full_name: updatedProfile.buyer_full_name,
          buyer_email: updatedProfile.buyer_email,
          buyer_phone_number: updatedProfile.buyer_phone_number,
          current_password: "",
          new_password: "",
          confirm_password: "",
        }));

        const existingUser = getUser();

        if (existingUser) {
          setUser({
            ...existingUser,
            buyer_full_name: updatedProfile.buyer_full_name,
            buyer_email: updatedProfile.buyer_email,
            buyer_phone_number: updatedProfile.buyer_phone_number,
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

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
            <div className="space-y-4">
              <form className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" onSubmit={handleSubmit}>
              <div className="mb-5 border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900">Profile Information</h2>
                <p className="mt-1 text-sm text-slate-600">Keep your account details accurate for orders and communication.</p>
              </div>

              <div className="space-y-4">
                {/* Avatar / Profile Picture */}
                <div className="flex flex-wrap items-center gap-5 p-4 rounded-xl border border-slate-200 bg-slate-50/70">
                  <div className="relative flex-shrink-0">
                    {avatarUrl ? (
                      <div className="relative h-20 w-20 overflow-hidden rounded-full border-2 border-primary shadow-sm bg-white">
                        <img
                          src={avatarUrl}
                          alt={formState.buyer_full_name || "Profile Photo"}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-900 text-2xl font-bold text-white shadow-sm">
                        {formState.buyer_full_name ? formState.buyer_full_name.charAt(0).toUpperCase() : "U"}
                      </div>
                    )}
                    {isUploadingAvatar && (
                      <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-900/60 text-white">
                        <i className="fa-solid fa-circle-notch animate-spin text-lg" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1 min-w-[200px]">
                    <p className="text-sm font-bold text-slate-800">Profile Photo</p>
                    <p className="text-xs text-slate-500">Supports JPG, PNG, or WEBP (up to 5MB).</p>
                    {avatarMessage && (
                      <p className={`text-xs font-semibold ${avatarMessage.variant === "success" ? "text-emerald-600" : "text-rose-600"}`}>
                        {avatarMessage.text}
                      </p>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <label className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm transition hover:bg-slate-50 ${isUploadingAvatar ? "pointer-events-none opacity-50" : ""}`}>
                        <i className="fa-solid fa-camera text-primary" />
                        <span>{avatarUrl ? "Change Photo" : "Upload Photo"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handleAvatarUpload}
                          disabled={isUploadingAvatar}
                        />
                      </label>
                      {avatarUrl && (
                        <button
                          type="button"
                          onClick={handleRemoveAvatar}
                          disabled={isUploadingAvatar}
                          className="inline-flex items-center gap-1 rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition disabled:opacity-50"
                        >
                          <i className="fa-solid fa-trash-can text-xs" />
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <InputField
                  id="buyer_full_name"
                  label="Full Name"
                  value={formState.buyer_full_name}
                  onChange={handleInputChange("buyer_full_name")}
                  error={formErrors.buyer_full_name}
                  autoComplete="name"
                  placeholder="Jane Doe"
                  disabled={isLoading || isSaving}
                />

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <InputField
                     id="buyer_email"
                     label="Email Address"
                     type="email"
                     value={formState.buyer_email}
                     onChange={handleInputChange("buyer_email")}
                     error={formErrors.buyer_email}
                     autoComplete="email"
                     placeholder="you@example.com"
                     disabled={true}
                  />

                  <InputField
                     id="buyer_phone_number"
                     label="Phone Number"
                     type="tel"
                     value={formState.buyer_phone_number}
                     onChange={handleInputChange("buyer_phone_number")}
                     error={formErrors.buyer_phone_number}
                     autoComplete="tel"
                     placeholder="+15551234567"
                     disabled={true}
                  />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Email and phone updates require secure verification. Use the dedicated settings below.
                </p>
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
                    disabled={isLoading || isSaving}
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
                      disabled={isLoading || isSaving}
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
                      disabled={isLoading || isSaving}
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
                  disabled={isLoading || isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  <i className="fa-solid fa-floppy-disk" aria-hidden="true" />
                  {isSaving ? "Saving changes..." : "Save changes"}
                </button>
              </div>
            </form>

            {/* Dedicated Contact & Verification Status Section */}
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 border-b border-slate-200 pb-4">
                <h2 className="text-xl font-bold text-slate-900">Contact & Security Verification</h2>
                <p className="mt-1 text-sm text-slate-600">Securely verify and update your contact information.</p>
              </div>
              
              <div className="space-y-4">
                {/* Email Verification Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Email Address</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {isLoading ? (
                        <SkeletonBlock rounded="md" className="mt-1 h-4 w-40" />
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-slate-900">{profile?.buyer_email}</p>
                          {profile?.buyer_email_verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                              <i className="fa-solid fa-circle-check text-[10px]" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                              <i className="fa-solid fa-triangle-exclamation text-[10px]" /> Unverified
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 self-start sm:self-center">
                    {!profile?.buyer_email_verified && !isLoading && (
                      <button
                        type="button"
                        onClick={handleStartEmailVerification}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-300 rounded-xl hover:bg-emerald-100 transition"
                      >
                        Verify Email
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleOpenEmailUpdate}
                      disabled={isLoading}
                      className="px-3 py-1.5 text-xs font-semibold text-primary border border-primary/30 rounded-xl hover:bg-primary/10 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Update Email
                    </button>
                  </div>
                </div>

                {/* Phone Verification Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 transition">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Mobile Number</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      {isLoading ? (
                        <SkeletonBlock rounded="md" className="mt-1 h-4 w-32" />
                      ) : (
                        <>
                          <p className="text-sm font-semibold text-slate-900">{profile?.buyer_phone_number}</p>
                          {profile?.buyer_phone_verified ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                              <i className="fa-solid fa-circle-check text-[10px]" /> Verified
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700 border border-amber-200">
                              <i className="fa-solid fa-triangle-exclamation text-[10px]" /> Unverified
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 self-start sm:self-center">
                    {!profile?.buyer_phone_verified && !isLoading && (
                      <button
                        type="button"
                        onClick={handleStartPhoneVerification}
                        className="px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-300 rounded-xl hover:bg-emerald-100 transition"
                      >
                        Verify Mobile
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleOpenPhoneUpdate}
                      disabled={isLoading}
                      className="px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Update Mobile
                    </button>
                  </div>
                </div>
              </div>
            </article>
          </div>

          <aside className="space-y-4">
              <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="text-sm font-bold uppercase tracking-[0.12em] text-slate-500">Account Summary</h3>
                {profile || isLoading ? (
                  <dl className="mt-3 space-y-2 text-sm">
                    <SummaryRow label="User ID" value={profile?.user_id ?? ""} isLoading={isLoading} />
                    <SummaryRow label="Buyer ID" value={profile?.buyer_id ?? ""} isLoading={isLoading} />
                    <SummaryRow label="Email verified" value={profile?.buyer_email_verified ? "Yes" : "No"} isLoading={isLoading} />
                    <SummaryRow label="Phone verified" value={profile?.buyer_phone_verified ? "Yes" : "No"} isLoading={isLoading} />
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
      </AccountPageShell>

      {/* Email Update Modal */}
      {isEmailModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 transform scale-100 transition-all duration-300">
            <button
              type="button"
              onClick={() => setIsEmailModalOpen(false)}
              disabled={isUpdatingEmail || isSendingEmailOtp}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition"
            >
              <i className="fa-solid fa-xmark text-sm" />
            </button>

            <div className="text-center mb-6">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary-dark">
                <i className="fa-regular fa-envelope text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Update Email Address</h3>
              <p className="mt-2 text-sm text-slate-600">
                {emailStep === 1
                  ? "Enter your new email address to receive a verification code."
                  : `We sent a 6-digit verification code to ${newEmailInput}`}
              </p>
            </div>

            {emailStep === 1 ? (
              <form onSubmit={handleSendEmailOtp} className="space-y-4">
                <InputField
                  id="new_email"
                  label="New Email Address"
                  type="email"
                  value={newEmailInput}
                  onChange={(e) => setNewEmailInput(e.target.value)}
                  placeholder="you@example.com"
                  error={emailModalError}
                  disabled={isSendingEmailOtp}
                />
                <ResponseAlert message={emailModalSuccess} variant="success" />
                <button
                  type="submit"
                  disabled={isSendingEmailOtp || !newEmailInput.trim()}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSendingEmailOtp ? (
                    <>
                      <i className="fa-solid fa-circle-notch animate-spin" />
                      Sending Code...
                    </>
                  ) : (
                    "Send Verification Code"
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyAndUpdateEmail} className="space-y-4">
                <div>
                  <label htmlFor="email-otp-input" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Verification Code
                  </label>
                  <input
                    id="email-otp-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={emailOtpInput}
                    onChange={(e) => setEmailOtpInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    required
                    disabled={isUpdatingEmail}
                    className="w-full text-center tracking-[0.5em] text-2xl font-bold rounded-2xl border border-slate-300 bg-slate-50 py-3 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/15"
                  />
                </div>
                <ResponseAlert message={emailModalError} variant="error" />
                <ResponseAlert message={emailModalSuccess} variant="success" />

                <button
                  type="submit"
                  disabled={isUpdatingEmail || emailOtpInput.length !== 6}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isUpdatingEmail ? (
                    <>
                      <i className="fa-solid fa-circle-notch animate-spin" />
                      Verifying & Saving...
                    </>
                  ) : (
                    "Verify & Update Email"
                  )}
                </button>

                <div className="mt-4 text-center text-sm border-t border-slate-200 pt-3">
                  <p className="text-slate-600">
                    Didn't receive the code?{" "}
                    {emailTimer > 0 ? (
                      <span className="font-semibold text-slate-500">Resend in {emailTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendEmailOtp}
                        disabled={isSendingEmailOtp}
                        className="font-bold text-primary hover:text-primary-dark hover:underline disabled:opacity-50"
                      >
                        Resend Code
                      </button>
                    )}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Phone Update Modal */}
      {isPhoneModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm transition-opacity duration-300">
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white/95 p-6 shadow-2xl backdrop-blur-xl sm:p-8 transform scale-100 transition-all duration-300">
            <button
              type="button"
              onClick={() => setIsPhoneModalOpen(false)}
              disabled={isUpdatingPhone || isSendingPhoneOtp}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-700 transition"
            >
              <i className="fa-solid fa-xmark text-sm" />
            </button>

            <div className="text-center mb-6">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
                <i className="fa-solid fa-phone text-2xl" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {phoneStep === 1 ? "Update Mobile Number" : "Verify Mobile Number"}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                {phoneStep === 1
                  ? "Enter your new mobile number below. No OTP verification is required."
                  : `We sent a 6-digit verification code to your email for phone: ${newPhoneInput}`}
              </p>
            </div>

            {phoneStep === 1 ? (
              <form onSubmit={handleUpdatePhone} className="space-y-4">
                <InputField
                  id="new_phone"
                  label="New Mobile Number"
                  type="tel"
                  value={newPhoneInput}
                  onChange={(e) => setNewPhoneInput(e.target.value)}
                  placeholder="+15551234567"
                  error={phoneModalError}
                  disabled={isUpdatingPhone}
                />
                <ResponseAlert message={phoneModalSuccess} variant="success" />

                <button
                  type="submit"
                  disabled={isUpdatingPhone || !newPhoneInput.trim()}
                  className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
                  style={{ backgroundColor: "#0f172a" }}
                >
                  {isUpdatingPhone ? (
                    <>
                      <i className="fa-solid fa-circle-notch animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Save Phone Number"
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleUpdatePhone} className="space-y-4">
                <div>
                  <label htmlFor="phone-otp-input" className="mb-1.5 block text-sm font-semibold text-slate-700">
                    Verification Code
                  </label>
                  <input
                    id="phone-otp-input"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={phoneOtpInput}
                    onChange={(e) => setPhoneOtpInput(e.target.value.replace(/\D/g, ""))}
                    placeholder="123456"
                    required
                    disabled={isUpdatingPhone}
                    className="w-full text-center tracking-[0.5em] text-2xl font-bold rounded-2xl border border-slate-300 bg-slate-50 py-3 outline-none transition focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/15"
                  />
                </div>
                <ResponseAlert message={phoneModalError} variant="error" />
                <ResponseAlert message={phoneModalSuccess} variant="success" />

                <button
                  type="submit"
                  disabled={isUpdatingPhone || phoneOtpInput.length !== 6}
                  className="w-full rounded-xl bg-primary py-3 text-sm font-bold text-dark-bg transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isUpdatingPhone ? (
                    <>
                      <i className="fa-solid fa-circle-notch animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Verify & Update Phone"
                  )}
                </button>

                <div className="mt-4 text-center text-sm border-t border-slate-200 pt-3">
                  <p className="text-slate-600">
                    Didn't receive the code?{" "}
                    {phoneTimer > 0 ? (
                      <span className="font-semibold text-slate-500">Resend in {phoneTimer}s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleResendPhoneOtp}
                        disabled={isSendingPhoneOtp}
                        className="font-bold text-primary hover:text-primary-dark hover:underline disabled:opacity-50"
                      >
                        Resend Code
                      </button>
                    )}
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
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
  disabled?: boolean;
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
  disabled = false,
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
        disabled={disabled}
        className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none transition focus:ring-2 ${
          disabled
            ? "bg-slate-100 text-slate-500 border-slate-200 cursor-not-allowed"
            : "bg-white text-slate-900 border-slate-300 focus:border-slate-500 focus:ring-slate-200"
        } ${
          error
            ? "border-rose-300 focus:border-rose-400 focus:ring-rose-200"
            : ""
        }`}
      />
      {error ? <p className="mt-1 text-xs font-medium text-rose-600">{error}</p> : null}
    </div>
  );
}

type SummaryRowProps = {
  label: string;
  value: string;
  isLoading?: boolean;
};

function SummaryRow({ label, value, isLoading = false }: SummaryRowProps) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
      <dt className="text-slate-500">{label}</dt>
      {isLoading ? (
        <dd><SkeletonBlock rounded="md" className="h-4 w-24" /></dd>
      ) : (
        <dd className="text-right font-semibold text-slate-900">{value}</dd>
      )}
    </div>
  );
}

function validateForm(formState: SettingsFormState): SettingsFormErrors {
  const errors: SettingsFormErrors = {};

  const fullName = formState.buyer_full_name.trim();
  const email = formState.buyer_email.trim();
  const phone = formState.buyer_phone_number.trim();
  const currentPassword = formState.current_password;
  const newPassword = formState.new_password;
  const confirmPassword = formState.confirm_password;

  if (fullName.length < 2 || fullName.length > 120) {
    errors.buyer_full_name = "Full name must be between 2 and 120 characters.";
  }

  if (!EMAIL_REGEX.test(email)) {
    errors.buyer_email = "Please provide a valid email address.";
  }

  if (!PHONE_REGEX.test(phone)) {
    errors.buyer_phone_number = "Phone must be in a valid international format, for example +15551234567.";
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
