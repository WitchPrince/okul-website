import { client } from "./client";
import type { LoginInput, LoginResponse, RegisterInput, User } from "../types/user";

export async function register(data: RegisterInput) {
  return (await client.post<User>("/auth/register", data)).data;
}

export async function login(data: LoginInput) {
  return (await client.post<LoginResponse>("/auth/login", data)).data;
}

export async function getCurrentUser(signal?: AbortSignal) {
  return (await client.get<User>("/auth/me", { signal })).data;
}
