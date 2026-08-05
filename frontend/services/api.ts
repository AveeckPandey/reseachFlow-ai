import axios from "axios";
import { auth } from "@/lib/firebase";

import type { ResearchResponse } from "@/types/research";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000",
});

export async function getAuthToken(forceRefresh = false): Promise<string | null> {
  const firebaseUser = auth.currentUser;
  if (firebaseUser) {
    const idToken = await firebaseUser.getIdToken(forceRefresh);
    if (typeof window !== "undefined") {
      localStorage.setItem("token", idToken);
    }
    return idToken;
  }

  if (typeof window !== "undefined") {
    return localStorage.getItem("token");
  }

  return null;
}

// Automatically inject the current Firebase ID token into API requests.
api.interceptors.request.use(async (config) => {
  const token = await getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export async function runResearch(query: string): Promise<ResearchResponse> {
  const response = await api.post<ResearchResponse>("/research", { query });
  return response.data;
}

export default api;
