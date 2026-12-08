import { get, post } from "@/shared/api/http";
import type { LoginCredentials, SignupCredentials, User } from "@/features/auth/domain/types";

/** Login and register set the httpOnly session cookie and return the user. */
export const authApi = {
  register(payload: SignupCredentials): Promise<User> {
    return post<User>("/api/v1/users/register", payload);
  },
  login(payload: LoginCredentials): Promise<User> {
    return post<User>("/api/v1/users/login", payload);
  },
  logout(): Promise<void> {
    return post<void>("/api/v1/users/logout");
  },
  me(): Promise<User> {
    return get<User>("/api/v1/users/me");
  },
};
