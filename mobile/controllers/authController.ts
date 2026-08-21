import { api, setUser, clearAuth, getToken, getUser } from "../api/api";

export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
}

export interface LoginResponse {
  message: string;
  token: string;
  user: User;
}

const authController = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const { data } = await api.post("/auth/login", { email, password });

    await setUser(data.token, data.user);
    return data;
  },

  getToken,
  getUser,
  logout: clearAuth,

  async isAuthenticated(): Promise<boolean> {
    const token = await getToken();
    return !!token;
  },
};

export default authController;