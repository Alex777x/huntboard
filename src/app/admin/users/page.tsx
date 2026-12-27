"use client";

import * as React from "react";
import {
  Search,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useI18n } from "@/components/providers/I18nProvider";
import { localeIncludes } from "@/lib/utils";
import { createClient } from "@/lib/supabase/client";

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: "seeker" | "recruiter" | "admin";
  isVerified: boolean;
  tokens: number;
  joinedDate: string;
}

export default function AdminUsersPage() {
  const { t, locale, fmt } = useI18n();
  const [users, setUsers] = React.useState<UserRecord[]>([]);
  const [search, setSearch] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function fetchUsers() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profilesData } = await supabase
        .from("profiles")
        .select("id, full_name, email, company_email, role, verified, is_verified_recruiter, created_at")
        .limit(200);

      const { data: tokenData } = await supabase
        .from("ai_token_balance")
        .select("profile_id, tokens_remaining")
        .limit(200);

      if (profilesData) {
        const mappedUsers = profilesData.map((p: any) => {
          const tok = tokenData?.find((td: any) => td.profile_id === p.id);
          return {
            id: p.id,
            name: p.full_name || "Unknown",
            email: p.email || p.company_email || "No email",
            role: p.role,
            isVerified: Boolean(p.verified || p.is_verified_recruiter),
            tokens: tok ? tok.tokens_remaining : 0,
            joinedDate: fmt.formatDate(p.created_at),
          };
        });
        setUsers(mappedUsers);
      }
      setLoading(false);
    }
    fetchUsers();
  }, [supabase, locale, fmt]);

  const filtered = users.filter(
    (u) =>
      localeIncludes(u.name, search, locale) ||
      localeIncludes(u.email, search, locale)
  );

  const toggleVerification = async (id: string) => {
    const current = users.find((u) => u.id === id)?.isVerified;
    const nextVerified = !current;
    const prevUsers = users;
    setUsers(
      users.map((u) => (u.id === id ? { ...u, isVerified: nextVerified } : u))
    );
    const { error } = await supabase
      .from("profiles")
      .update({ verified: nextVerified, is_verified_recruiter: nextVerified })
      .eq("id", id);
    if (error) {
      console.error("Failed to toggle verification:", error);
      setUsers(prevUsers);
    }
  };

  const changeRole = async (id: string, newRole: UserRecord["role"]) => {
    const prevUsers = users;
    setUsers(users.map((u) => (u.id === id ? { ...u, role: newRole } : u)));
    const { error } = await supabase.from("profiles").update({ role: newRole }).eq("id", id);
    if (error) {
      console.error("Failed to update role:", error);
      setUsers(prevUsers);
    }
  };

  if (loading) {
    return (
      <div className="py-12 text-sm text-[#737373] dark:text-[#85858b]">
        Loading…
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-[1.15] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
            {t.admin.usersTitle}
          </h1>
          <Badge variant="secondary" className="font-mono tabular-nums">
            {users.length} {t.common.active.toLowerCase()}
          </Badge>
        </div>
        <p className="mt-1 text-sm text-[#525252] dark:text-[#a1a1a6]">
          {t.admin.usersSubtitle}
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by user name or email"
          className="pl-9"
        />
      </div>

      {/* Users Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              <tr>
                <th className="py-3 pr-4 pl-5 font-medium">User</th>
                <th className="px-4 py-3 font-medium">System role</th>
                <th className="px-4 py-3 font-medium">Verification status</th>
                <th className="px-4 py-3 font-medium text-right">Token balance</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="py-3 pr-5 pl-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.08] dark:divide-white/[0.08]">
              {filtered.map((user) => (
                <tr
                  key={user.id}
                  className="hover:bg-[#f4f4f5] dark:hover:bg-[#232325] transition-colors duration-150"
                >
                  <td className="py-3 pr-4 pl-5">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-8 w-8 rounded-[6px]">
                        <AvatarFallback className="rounded-[6px]">
                          {user.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .slice(0, 2)
                            .toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-medium text-[#171717] dark:text-[#ededed]">
                          {user.name}
                        </div>
                        <div className="truncate text-xs text-[#737373] dark:text-[#85858b]">
                          {user.email}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={user.role}
                      onChange={(e) =>
                        changeRole(user.id, e.target.value as UserRecord["role"])
                      }
                      className="h-8 rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-2.5 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
                    >
                      <option value="seeker">Job seeker</option>
                      <option value="recruiter">Recruiter</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    {user.isVerified ? (
                      <Badge variant="success" className="gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 stroke-[1.5]" />
                        <span>Verified</span>
                      </Badge>
                    ) : (
                      <Badge variant="secondary">
                        Unverified
                      </Badge>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-mono text-xs font-medium tabular-nums text-[#171717] dark:text-[#ededed]">
                      {user.tokens}
                    </span>{" "}
                    <span className="text-xs text-[#737373] dark:text-[#85858b]">
                      tokens
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-xs tabular-nums text-[#525252] dark:text-[#a1a1a6]">
                    {user.joinedDate}
                  </td>
                  <td className="py-3 pr-5 pl-4 text-right">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleVerification(user.id)}
                    >
                      {user.isVerified ? "Revoke badge" : "Verify account"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
