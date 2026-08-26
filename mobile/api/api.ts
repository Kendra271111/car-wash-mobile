import axios from "axios";
import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";

const API_URL =  process.env.EXPO_PUBLIC_API_URL || "http://localhost:3000/api";

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const getToken = async () => {
  return await SecureStore.getItemAsync("token");
};

export const getUser = async () => {
  const user = await SecureStore.getItemAsync("user");
  return user ? JSON.parse(user) : null;
};

export const setUser = async (token: string, user: object) => {
  await SecureStore.setItemAsync("token", token);
  await SecureStore.setItemAsync("user", JSON.stringify(user));
};

export const clearAuth = async () => {
  await SecureStore.deleteItemAsync("token");
  await SecureStore.deleteItemAsync("user");
};

api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await clearAuth();
      await logout();
    }
    return Promise.reject(error);
  }
);

let isLoggingOut = false;

export async function logout() {
  if (isLoggingOut) return;
  isLoggingOut = true;

  try {
    await SecureStore.deleteItemAsync("token");
    await SecureStore.deleteItemAsync("user");
  } finally {
    router.replace("/login");
    isLoggingOut = false;
  }
}