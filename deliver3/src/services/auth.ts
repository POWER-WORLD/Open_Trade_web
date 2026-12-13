import type {
  AccountStatus,
  ApiAuthUser,
  ApiLoginResponse,
  ApiRole,
  AuthSession,
  LoginPayload,
  OpsRole,
  TokenScope,
  UpdatePasswordPayload,
} from "@/types/auth";
import type { ApplicationLoginResult, ApplicationRole } from "@/types/application";
import { apiRequest } from "@/services/http";
import { fromApiRole, toApiRole } from "@/features/auth/roles";

type ApiResponse<T> = {
  success: boolean;
  message: string;
  data: T;
  error: unknown;
};

function normalizeRole(role: string): OpsRole {
  if (role === "delivery-agent" || role === "service-executor") {
    return role;
  }
  return fromApiRole(role as ApiRole);
}

function resolveMustChangeFlag(
  data: Partial<ApiLoginResponse["data"]> | undefined,
  user: ApiAuthUser,
  override?: boolean
): boolean {
  if (typeof override === "boolean") {
    return override;
  }
  const tokenScope = data?.tokenScope ?? data?.token_scope ?? user.tokenScope ?? user.token_scope;
  if (tokenScope === "password_reset_only") {
    return true;
  }
  return Boolean(
    data?.must_change_password ??
      data?.mustChangePassword ??
      data?.passwordResetRequired ??
      data?.password_reset_required ??
      user.must_change_password ??
      user.mustChangePassword ??
      user.passwordResetRequired ??
      user.password_reset_required
  );
}

function resolveTokenScope(
  data: Partial<ApiLoginResponse["data"]> | undefined,
  user: ApiAuthUser,
  mustChangePassword: boolean
): TokenScope {
  const raw = data?.tokenScope ?? data?.token_scope ?? user.tokenScope ?? user.token_scope;
  if (raw === "password_reset_only" || raw === "full_access") {
    return raw;
  }
  return mustChangePassword ? "password_reset_only" : "full_access";
}

export function normalizeAuthSession(
  token: string,
  user: ApiAuthUser,
  data?: Partial<ApiLoginResponse["data"]>,
  mustChangeOverride?: boolean
): AuthSession {
  const mustChangePassword = resolveMustChangeFlag(data, user, mustChangeOverride);
  const tokenScope = resolveTokenScope(data, user, mustChangePassword);
  const workerId =
    user.employee_id ||
    user.deliver_agent_id ||
    user.executor_id ||
    user.employeeId ||
    "";

  return {
    token,
    mustChangePassword,
    passwordResetRequired: mustChangePassword,
    tokenScope,
    profile: {
      id: workerId,
      employeeId: workerId,
      name: user.name,
      email: user.email,
      phone: user.phone ?? null,
      shop_id: user.shop_id ?? null,
      shop_name: user.shop_name ?? null,
      role: normalizeRole(String(user.role)),
      status: (user.status as AccountStatus) || "active",
      mustChangePassword,
      must_change_password: mustChangePassword,
      passwordResetRequired: mustChangePassword,
      tokenScope,
    },
  };
}

function toApplicationLoginResult(session: AuthSession): ApplicationLoginResult {
  return {
    token: session.token,
    role: session.profile.role as ApplicationRole,
    employeeId: session.profile.employeeId,
    shop_id: session.profile.shop_id ?? null,
    shop_name: session.profile.shop_name ?? null,
    status: session.profile.status,
    name: session.profile.name,
    email: session.profile.email ?? "",
    mustChangePassword: session.mustChangePassword,
    passwordResetRequired: session.passwordResetRequired,
    tokenScope: session.tokenScope,
    isTemporaryPassword: session.mustChangePassword,
  };
}

export async function login(payload: LoginPayload): Promise<AuthSession> {
  const identifier = payload.employeeId.trim();
  const body = {
    ...(payload.role ? { role: toApiRole(payload.role) } : {}),
    ...(identifier.includes("@") ? { email: identifier } : { employee_id: identifier }),
    password: payload.password,
  };

  const response = await apiRequest<ApiLoginResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify(body),
  });

  return normalizeAuthSession(response.data.token, response.data.user, response.data);
}

export async function updatePassword(payload: UpdatePasswordPayload): Promise<AuthSession> {
  const headers: Record<string, string> = {};
  if (payload.token) {
    headers.Authorization = `Bearer ${payload.token}`;
  }

  const identifier = payload.employeeId?.trim();
  const body: Record<string, unknown> = {
    new_password: payload.newPassword,
  };

  if (payload.currentPassword) {
    body.current_password = payload.currentPassword;
  }
  if (identifier) {
    if (identifier.includes("@")) {
      body.email = identifier;
    } else {
      body.employee_id = identifier;
    }
  }
  if (payload.role) {
    body.role = toApiRole(payload.role);
  }

  const response = await apiRequest<ApiLoginResponse>("/auth/update-password", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  return normalizeAuthSession(response.data.token, response.data.user, response.data, false);
}

export async function fetchCurrentSession(token: string, signal?: AbortSignal): Promise<AuthSession> {
  const response = await apiRequest<
    ApiResponse<{
      user: ApiAuthUser;
      mustChangePassword?: boolean;
      must_change_password?: boolean;
      passwordResetRequired?: boolean;
      tokenScope?: TokenScope;
    }>
  >("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
    cache: "no-store",
    signal,
  });

  return normalizeAuthSession(token, response.data.user, response.data);
}

export async function loginEmployee(payload: {
  employeeId: string;
  password: string;
  role: ApplicationRole;
}): Promise<ApplicationLoginResult> {
  const session = await login(payload);
  return toApplicationLoginResult(session);
}

export async function updateInitialPassword(payload: {
  token?: string | null;
  employeeId?: string;
  currentPassword?: string;
  newPassword: string;
  role?: ApplicationRole;
}): Promise<ApplicationLoginResult> {
  const session = await updatePassword(payload);
  return toApplicationLoginResult(session);
}

export async function fetchCurrentEmployee(token: string, signal?: AbortSignal): Promise<ApplicationLoginResult> {
  const session = await fetchCurrentSession(token, signal);
  return toApplicationLoginResult(session);
}
