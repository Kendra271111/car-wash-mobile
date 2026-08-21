import * as SecureStore from "expo-secure-store";

const TOKEN_KEY = "access_token";
const USER_KEY = "user";

export type User = {
  id: number;
  email: string;
  name: string;
  role: string;
};

export async function saveToken(token: string) {
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function getToken() {
  return await SecureStore.getItemAsync(TOKEN_KEY);
}

export async function removeToken() {
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function saveUser(user: User) {
  await SecureStore.setItemAsync(
    USER_KEY,
    JSON.stringify(user)
  );
}

export async function getUser(): Promise<User | null> {
  const user = await SecureStore.getItemAsync(USER_KEY);

  if (!user) {
    return null;
  }

  return JSON.parse(user);
}

export async function removeUser() {
  await SecureStore.deleteItemAsync(USER_KEY);
}

export async function setUser(token: string, user: User) {
  await Promise.all([
    saveToken(token),
    saveUser(user),
  ]);
}

export async function clearAuth() {
  await Promise.all([
    removeToken(),
    removeUser(),
  ]);
}