"use client";

import * as React from "react";
import {
  Plus,
  Search,
  ExternalLink,
  MapPin,
  AlertCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CompanyDialog } from "@/components/companies/CompanyDialog";
import { Company } from "@/types/database";
import { safeHref, localeIncludes } from "@/lib/utils";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function CompaniesPage() {
  const { t, locale } = useI18n();
  const [companies, setCompanies] = React.useState<Company[]>([]);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          return;
        }

        const { data, error } = await supabase
          .from("companies")
          .select("*").limit(100)
          .eq("profile_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (data) setCompanies(data as Company[]);
      } catch (err) {
        console.error("Failed to fetch companies:", err);
      }
    };
    fetchCompanies();
  }, []);
  const [search, setSearch] = React.useState("");
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingCompany, setEditingCompany] = React.useState<Company | null>(null);

  const filtered = React.useMemo(() => {
    if (!search.trim()) return companies;
    return companies.filter(
      (c) =>
        localeIncludes(c.name, search, locale) ||
        localeIncludes(c.industry, search, locale) ||
        localeIncludes(c.notes, search, locale)
    );
  }, [companies, search, locale]);

  const handleSave = async (data: Partial<Company>) => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const previousCompanies = companies;

    if (editingCompany) {
      setCompanies((prev) =>
        prev.map((c) => (c.id === editingCompany.id ? ({ ...c, ...data } as Company) : c))
      );
      if (user) {
        const { error } = await supabase
          .from("companies")
          .update({ ...data, updated_at: new Date().toISOString() })
          .eq("id", editingCompany.id);
        if (error) {
          console.error("Error updating company:", error);
          setCompanies(previousCompanies);
          setErrorMessage(error.message);
        }
      }
    } else {
      const profileId = user?.id || "00000000-0000-0000-0000-000000000001";
      const newCompPayload = {
        profile_id: profileId,
        name: data.name || "New Company",
        website: data.website || "",
        industry: data.industry || "",
        size: data.size || "100-500",
        location: data.location || "Remote",
        notes: data.notes || "",
        logo_url: null,
      };

      if (user) {
        const { data: inserted, error } = await supabase
          .from("companies")
          .insert(newCompPayload)
          .select()
          .single();

        if (error) {
          console.error("Error inserting company:", error);
          setErrorMessage(error.message);
          return;
        }

        if (inserted) {
          setCompanies([inserted as Company, ...companies]);
          return;
        }
      }

      const fallbackComp: Company = {
        ...newCompPayload,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setCompanies([fallbackComp, ...companies]);
    }
  };

  const handleDelete = async (id: string) => {
    const previousCompanies = companies;
    setCompanies(companies.filter((c) => c.id !== id));
    setIsDialogOpen(false);
    const supabase = createClient();
    const { error } = await supabase.from("companies").delete().eq("id", id);
    if (error) {
      console.error("Error deleting company:", error);
      setCompanies(previousCompanies);
      setErrorMessage(error.message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Error Banner */}
      {errorMessage && (
        <div className="rounded-[12px] border border-[#dc2626]/25 bg-[#dc2626]/10 p-4 text-xs font-medium text-[#dc2626] dark:text-[#e5484d] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 stroke-[1.5] shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="text-[#dc2626] dark:text-[#e5484d] hover:opacity-80 transition-opacity duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3">
            <h1 className="text-[28px] font-medium leading-[1.15] tracking-[-0.015em] text-[#171717] dark:text-[#ededed]">
              {t.companies.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {companies.length} {t.common.active}
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.companies.subtitle}
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingCompany(null);
            setIsDialogOpen(true);
          }}
          size="sm"
        >
          <Plus className="h-4 w-4 stroke-[1.5]" />
          <span>{t.companies.addCompany}</span>
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 stroke-[1.5] -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.companies.searchPlaceholder}
          className="pl-9 text-xs"
        />
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((c) => (
          <Card
            key={c.id}
            onClick={() => {
              setEditingCompany(c);
              setIsDialogOpen(true);
            }}
            className="cursor-pointer p-5 flex flex-col justify-between space-y-4 hover:border-[#0f766e]/40 dark:hover:border-[#2dd4bf]/35 transition-colors duration-150"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] font-mono text-xs font-medium text-[#171717] dark:text-[#ededed]">
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="space-y-0.5">
                    <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-1.5">
                      <span>{c.name}</span>
                      {c.website && (
                        <a
                          href={safeHref(c.website)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-[#737373] hover:text-[#0f766e] dark:text-[#85858b] dark:hover:text-[#2dd4bf] transition-colors duration-150"
                        >
                          <ExternalLink className="h-3.5 w-3.5 stroke-[1.5]" />
                        </a>
                      )}
                    </h2>
                    {c.industry && (
                      <span className="text-xs text-[#525252] dark:text-[#a1a1a6] block">
                        {c.industry}
                      </span>
                    )}
                  </div>
                </div>

                {c.size && (
                  <Badge variant="outline" className="font-mono tabular-nums shrink-0">
                    {c.size}
                  </Badge>
                )}
              </div>

              {c.notes && (
                <p className="text-xs text-[#525252] dark:text-[#a1a1a6] bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] leading-relaxed">
                  {c.notes}
                </p>
              )}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-xs text-[#525252] dark:text-[#a1a1a6]">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <span>{c.location || "Remote"}</span>
              </div>
              <span className="text-[#0f766e] dark:text-[#2dd4bf] font-medium">
                Edit details
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* Dialog */}
      <CompanyDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        company={editingCompany}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
