"use client";

import { useRouter } from "next/navigation";
import axios from "axios";
import { LoginPage, toast } from "@flowea/shareui";

import { api } from "@/lib/api";
import { setToken, setUser, type AuthUser } from "@/lib/auth";

type LoginResponse = { token: string; user: AuthUser };

export default function Login() {
  const router = useRouter();

  return (
    <LoginPage
      brand={
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">Flowea</h1>
          <p className="text-sm text-muted-foreground">Admin console</p>
        </div>
      }
      title="Sign in"
      description="Use your account credentials."
      onSubmit={async (values) => {
        try {
          const res = await api.post<LoginResponse>("/auth/login", values);
          setToken(res.data.token);
          setUser(res.data.user);
          toast.success("Signed in", { description: res.data.user.email });
          router.push("/dashboard");
        } catch (err) {
          const message =
            axios.isAxiosError(err) && err.response?.data?.error
              ? (err.response.data.error as string)
              : "Sign in failed";
          throw new Error(message);
        }
      }}
    />
  );
}
