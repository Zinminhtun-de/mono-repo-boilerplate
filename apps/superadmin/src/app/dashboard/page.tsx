"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@flowea/shareui";

import { getUser } from "@/lib/auth";

export default function DashboardPage() {
  const user = typeof window !== "undefined" ? getUser() : null;

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Welcome{user?.name ? `, ${user.name}` : ""}. This is your starter dashboard.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>You&apos;re signed in</CardTitle>
          <CardDescription>
            The boilerplate ships with auth, an API, realtime sockets, and the shared UI kit.
            Add your own pages under <code>src/app</code>.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Signed in as <span className="font-medium text-foreground">{user?.email ?? "—"}</span>
            {user?.role ? ` (${user.role})` : ""}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
