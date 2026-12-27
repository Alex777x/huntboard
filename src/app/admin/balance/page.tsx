"use client";

import * as React from "react";
import { Coins, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function AdminBalancePage() {
  const { t } = useI18n();
  const [users, setUsers] = React.useState<{ id: string; email: string; name: string; tokens: number }[]>([]);
  const [selectedUserId, setSelectedUserId] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [tokensToAdd, setTokensToAdd] = React.useState("100");
  const [reason, setReason] = React.useState("Early adopter token grant");
  const [successMessage, setSuccessMessage] = React.useState("");
  const supabase = React.useMemo(() => createClient(), []);

  React.useEffect(() => {
    async function fetchData() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name, email, company_email")
        .limit(200);
      const { data: balances } = await supabase
        .from("ai_token_balance")
        .select("profile_id, tokens_remaining")
        .limit(200);

      if (profiles) {
        const merged = profiles.map((p: any) => {
          const bal = balances?.find((b: any) => b.profile_id === p.id);
          return {
            id: p.id,
            email: p.email || p.company_email || "No email",
            name: p.full_name || "Unknown",
            tokens: bal ? bal.tokens_remaining : 0,
          };
        });
        setUsers(merged);
        if (merged.length > 0) setSelectedUserId(merged[0].id);
      }
      setLoading(false);
    }
    fetchData();
  }, [supabase]);

  const handleTopup = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const count = parseInt(tokensToAdd);
    if (!count || count <= 0 || !selectedUserId) return;

    const userObj = users.find((u) => u.id === selectedUserId);
    if (!userObj) return;

    const prevUsers = users;
    setUsers(
      users.map((u) =>
        u.id === selectedUserId ? { ...u, tokens: u.tokens + count } : u
      )
    );

    const { data: newBalance, error: rpcError } = await supabase.rpc(
      "increment_token_balance",
      {
        p_profile_id: selectedUserId,
        p_amount: count,
      }
    );

    if (rpcError) {
      console.error("Failed to top up tokens via RPC:", rpcError);
      setUsers(prevUsers);
      return;
    }

    if (typeof newBalance === "number") {
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUserId ? { ...u, tokens: newBalance } : u
        )
      );
    }

    setSuccessMessage(`Granted +${count} tokens to ${userObj.email}`);
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  if (loading) {
    return (
      <div className="py-12 text-sm text-[#737373] dark:text-[#85858b]">
        Loading…
      </div>
    );
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[28px] leading-[1.15] tracking-[-0.015em] font-medium text-[#171717] dark:text-[#ededed]">
            {t.admin.balanceTitle}
          </h1>
          <Badge variant="secondary">
            Quota ledger
          </Badge>
        </div>
        <p className="mt-1 text-sm text-[#525252] dark:text-[#a1a1a6]">
          {t.admin.balanceSubtitle}
        </p>
      </div>

      {successMessage && (
        <div className="rounded-[8px] border border-[#16a34a]/25 bg-[#16a34a]/10 p-3 text-xs font-medium text-[#15803d] dark:text-[#4cc38a] flex items-center gap-2">
          <Check className="h-4 w-4 stroke-[1.5] shrink-0" />
          <span className="tabular-nums">{successMessage}</span>
        </div>
      )}

      <Card className="p-6">
        <form onSubmit={handleTopup} className="space-y-5">
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              User account
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="h-9 w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] px-3 text-sm text-[#171717] dark:text-[#ededed] tabular-nums focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
            >
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email}) — {u.tokens} tokens
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Tokens to add
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <Input
                type="number"
                required
                value={tokensToAdd}
                onChange={(e) => setTokensToAdd(e.target.value)}
                placeholder="100"
                className="font-mono tabular-nums"
              />
              <div className="flex items-center gap-2">
                {[50, 100, 250, 500].map((amount) => (
                  <Button
                    key={amount}
                    type="button"
                    variant="outline"
                    onClick={() => setTokensToAdd(amount.toString())}
                    className="h-9 px-3 font-mono text-xs tabular-nums"
                  >
                    +{amount}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Transaction note
            </label>
            <Input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Invoice #91823"
            />
          </div>

          <Button type="submit" className="w-full">
            <Coins className="h-4 w-4 stroke-[1.5]" />
            <span>Grant tokens</span>
          </Button>
        </form>
      </Card>
    </div>
  );
}
