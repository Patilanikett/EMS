
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useToast } from "@/hooks/use-toast";
import { api, getErrorMessage } from "@/lib/api";
import type { LoginInput, UserResponse } from "@/types";

export const meKeys = {
  all: ["me"] as const,
};

type LoginResult = {
  user?: UserResponse["user"];
  mfaSetupRequired?: boolean;
  mfaRequired?: boolean;
  tempToken?: string;
  qrCodeDataUrl?: string;
  email?: string;
  role?: string;
  message?: string;
  backupCodes?: string[];
};

type VerifyLoginInput = {
  tempToken: string;
  code: string;
};

export function useCurrentUser() {
  return useQuery({
    queryKey: meKeys.all,
    queryFn: async () => {
      const { data } = await api.get<UserResponse>("/auth/me");
      return data.user;
    },
    retry: false,
    staleTime: Infinity,
  });
}

export function useLogin() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (input: LoginInput) => {
      const { data } = await api.post<LoginResult>("/auth/login", input);
      return data;
    },
    onSuccess: (result) => {
      if (result.user) {
        queryClient.setQueryData(meKeys.all, result.user);
      }
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useVerify2faLogin() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (input: VerifyLoginInput) => {
      const { data } = await api.post<UserResponse>(
        "/auth/2fa/verify-login",
        input,
      );
      return data;
    },
    onSuccess: (result) => {
      queryClient.setQueryData(meKeys.all, result.user);
    },
    onError: (error: unknown) => {
      toast.error(getErrorMessage(error));
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      await api.post("/auth/logout");
    },
    onSuccess: () => {
      void queryClient.resetQueries({ queryKey: meKeys.all });
    },
  });
}
