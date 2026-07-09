import { apiClient } from "./client";
import { User, LoginRequest, RegisterRequest, Token } from "@/types";

export const authApi = {
  // 회원가입
  register: (data: RegisterRequest): Promise<User> =>
    apiClient.request("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
      skipAuth: true,
    }),

  // 로그인
  login: async (data: LoginRequest): Promise<Token> => {
    const response = await apiClient.request<Token>("/auth/login/json", {
      method: "POST",
      body: JSON.stringify(data),
      skipAuth: true,
    });
    apiClient.setTokens(response.access_token, response.refresh_token);
    return response;
  },

  // 로그아웃
  logout: (): void => {
    apiClient.clearTokens();
  },

  // 현재 사용자 정보
  getMe: (): Promise<User> => apiClient.get("/auth/me"),

  // 토큰 갱신
  refresh: async (refreshToken: string): Promise<Token> => {
    const response = await apiClient.request<Token>("/auth/refresh", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
      skipAuth: true,
    });
    apiClient.setTokens(response.access_token, response.refresh_token);
    return response;
  },

  // 로그인 상태 확인
  isLoggedIn: (): boolean => {
    return !!apiClient.getAccessToken();
  },
};
