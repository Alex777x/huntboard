"use client";

import * as React from "react";
import {
  Plus,
  Search,
  Mail,
  ExternalLink,
  AlertCircle,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { ContactDialog } from "@/components/contacts/ContactDialog";
import { Contact } from "@/types/database";
import { safeHref, localeIncludes } from "@/lib/utils";
import { useI18n } from "@/components/providers/I18nProvider";
import { createClient } from "@/lib/supabase/client";

export default function ContactsPage() {
  const { t, locale } = useI18n();
  const [contacts, setContacts] = React.useState<Contact[]>([]);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  React.useEffect(() => {
    const fetchContacts = async () => {
      try {
        const supabase = createClient();
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          return;
        }

        const { data, error } = await supabase
          .from("contacts")
          .select("*").limit(100)
          .eq("profile_id", user.id)
          .order("created_at", { ascending: false });

        if (error) throw error;
        if (data) setContacts(data as Contact[]);
      } catch (err: unknown) {
        console.error("Failed to fetch contacts:", err);
      }
    };
    fetchContacts();
  }, []);
  const [search, setSearch] = React.useState("");
  const [isDialogOpen, setIsDialogOpen] = React.useState(false);
  const [editingContact, setEditingContact] = React.useState<Contact | null>(null);

  const filtered = React.useMemo(() => {
    if (!search.trim()) return contacts;
    return contacts.filter(
      (c) =>
        localeIncludes(c.name, search, locale) ||
        (c.company_name && localeIncludes(c.company_name, search, locale)) ||
        (c.company_id && localeIncludes(c.company_id, search, locale)) ||
        (c.role && localeIncludes(c.role, search, locale)) ||
        (c.notes && localeIncludes(c.notes, search, locale))
    );
  }, [contacts, search, locale]);

  const handleSave = async (data: Partial<Contact>) => {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const previousContacts = contacts;
    const companyName = data.company_name || data.company_id || null;

    if (editingContact) {
      setContacts((prev) =>
        prev.map((c) =>
          c.id === editingContact.id
            ? ({ ...c, ...data, company_name: companyName } as Contact)
            : c
        )
      );
      if (user) {
        const { error } = await supabase
          .from("contacts")
          .update({
            ...data,
            company_name: companyName,
            company_id: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", editingContact.id);

        if (error) {
          console.error("Error updating contact:", error);
          setContacts(previousContacts);
          setErrorMessage(error.message);
        }
      }
    } else {
      const profileId = user?.id || "00000000-0000-0000-0000-000000000001";
      const newContactPayload = {
        profile_id: profileId,
        name: data.name || "New Contact",
        role: data.role || "Recruiter",
        company_name: companyName,
        company_id: null,
        email: data.email || null,
        phone: data.phone || null,
        linkedin_url: data.linkedin_url || null,
        notes: data.notes || null,
      };

      if (user) {
        const { data: inserted, error } = await supabase
          .from("contacts")
          .insert(newContactPayload)
          .select()
          .single();

        if (error) {
          console.error("Error inserting contact:", error);
          setErrorMessage(error.message);
          return;
        }

        if (inserted) {
          setContacts([inserted as Contact, ...contacts]);
          return;
        }
      }

      const fallbackContact: Contact = {
        ...newContactPayload,
        id: crypto.randomUUID(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setContacts([fallbackContact, ...contacts]);
    }
  };

  const handleDelete = async (id: string) => {
    const previousContacts = contacts;
    setContacts(contacts.filter((c) => c.id !== id));
    setIsDialogOpen(false);
    const supabase = createClient();
    const { error } = await supabase.from("contacts").delete().eq("id", id);
    if (error) {
      console.error("Error deleting contact:", error);
      setContacts(previousContacts);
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
              {t.contacts.title}
            </h1>
            <Badge variant="secondary" className="font-mono tabular-nums">
              {contacts.length} {t.common.active}
            </Badge>
          </div>
          <p className="text-sm text-[#525252] dark:text-[#a1a1a6]">
            {t.contacts.subtitle}
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingContact(null);
            setIsDialogOpen(true);
          }}
          size="sm"
        >
          <Plus className="h-4 w-4 stroke-[1.5]" />
          <span>{t.contacts.addContact}</span>
        </Button>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 stroke-[1.5] -translate-y-1/2 text-[#737373] dark:text-[#85858b]" />
        <Input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.contacts.searchPlaceholder}
          className="pl-9 text-xs"
        />
      </div>

      {/* Contacts List */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <Card
            key={c.id}
            onClick={() => {
              setEditingContact(c);
              setIsDialogOpen(true);
            }}
            className="cursor-pointer p-5 flex flex-col justify-between space-y-4 hover:border-[#0f766e]/40 dark:hover:border-[#2dd4bf]/35 transition-colors duration-150"
          >
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar className="h-10 w-10 shrink-0 border border-black/[0.08] dark:border-white/[0.08]">
                    <AvatarFallback className="bg-[#f4f4f5] dark:bg-[#232325] text-[#171717] dark:text-[#ededed] font-mono text-xs font-medium">
                      {c.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 space-y-0.5">
                    <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] truncate">
                      {c.name}
                    </h2>
                    {c.role && (
                      <p className="text-xs text-[#525252] dark:text-[#a1a1a6] truncate">
                        {c.role}
                      </p>
                    )}
                  </div>
                </div>

                {(c.company_name || c.company_id) && (
                  <Badge variant="outline" className="shrink-0">
                    {c.company_name || c.company_id}
                  </Badge>
                )}
              </div>

              {(c.email || c.linkedin_url) && (
                <div className="space-y-2 text-xs">
                  {c.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b] shrink-0" />
                      <a
                        href={safeHref(`mailto:${c.email}`)}
                        onClick={(e) => e.stopPropagation()}
                        className="text-[#525252] dark:text-[#a1a1a6] hover:text-[#0f766e] dark:hover:text-[#2dd4bf] truncate transition-colors duration-150"
                      >
                        {c.email}
                      </a>
                    </div>
                  )}
                  {c.linkedin_url && (
                    <div className="flex items-center gap-2">
                      <ExternalLink className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b] shrink-0" />
                      <a
                        href={safeHref(c.linkedin_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[#0f766e] dark:text-[#2dd4bf] hover:underline"
                      >
                        LinkedIn profile
                      </a>
                    </div>
                  )}
                </div>
              )}

              {c.notes && (
                <p className="text-xs text-[#525252] dark:text-[#a1a1a6] bg-[#f4f4f5] dark:bg-[#232325] p-3 rounded-[8px] border border-black/[0.08] dark:border-white/[0.08] leading-relaxed">
                  {c.notes}
                </p>
              )}
            </div>

            <div className="pt-3 border-t border-black/[0.08] dark:border-white/[0.08] text-right">
              <span className="text-[#0f766e] dark:text-[#2dd4bf] text-xs font-medium">
                Edit contact
              </span>
            </div>
          </Card>
        ))}
      </div>

      {/* Dialog */}
      <ContactDialog
        isOpen={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        contact={editingContact}
        onSave={handleSave}
        onDelete={handleDelete}
      />
    </div>
  );
}
