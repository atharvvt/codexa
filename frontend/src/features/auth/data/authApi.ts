import { get, post } from "@/shared/api/http";
import type {
  AuthToken,
  LoginCredentials,
  SignupCredentials,
  User,
} from "@/features/auth/domain/types";

export const authApi = {
  register(payload: SignupCredentials): Promise<User> {
    return post<User>("/api/v1/users/register", payload);
  },
  login(payload: LoginCredentials): Promise<AuthToken> {
    return post<AuthToken>("/api/v1/users/login", payload);
  },
  me(): Promise<User> {
    return get<User>("/api/v1/users/me");
  },
};
