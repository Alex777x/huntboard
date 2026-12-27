"use client";

import * as React from "react";
import {
  X,
  User,
  Save,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Contact } from "@/types/database";
import { useI18n } from "@/components/providers/I18nProvider";

interface ContactDialogProps {
  isOpen: boolean;
  onClose: () => void;
  contact?: Contact | null;
  onSave: (contact: Partial<Contact>) => void;
  onDelete?: (id: string) => void;
}

export function ContactDialog({
  isOpen,
  onClose,
  contact,
  onSave,
  onDelete,
}: ContactDialogProps) {
  const { t } = useI18n();
  const [formData, setFormData] = React.useState<Partial<Contact>>({
    name: "",
    role: "Technical Recruiter",
    company_name: "",
    company_id: null,
    email: "",
    phone: "",
    linkedin_url: "",
    notes: "",
  });

  React.useEffect(() => {
    if (contact) {
      setFormData({
        ...contact,
        company_name: contact.company_name || contact.company_id || "",
      });
    } else {
      setFormData({
        name: "",
        role: "Technical Recruiter",
        company_name: "",
        company_id: null,
        email: "",
        phone: "",
        linkedin_url: "",
        notes: "",
      });
    }
  }, [contact, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!formData.name) return;
    onSave({
      ...formData,
      company_name: formData.company_name?.trim() || null,
      company_id: null,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]">
      <div className="relative w-full max-w-lg rounded-[16px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#19191b] p-6 text-[#171717] dark:text-[#ededed] shadow-[0_16px_48px_rgba(0,0,0,0.14)] dark:shadow-[0_16px_48px_rgba(0,0,0,0.5)] space-y-4">
        <div className="flex items-center justify-between border-b border-black/[0.08] dark:border-white/[0.08] pb-4">
          <h2 className="text-base font-medium text-[#171717] dark:text-[#ededed] flex items-center gap-2">
            <User className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
            <span>{contact ? t.common.edit : t.contacts.addContact}</span>
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-[8px] text-[#737373] hover:bg-[#f4f4f5] hover:text-[#171717] dark:text-[#85858b] dark:hover:bg-[#232325] dark:hover:text-[#ededed] transition-colors duration-150"
          >
            <X className="h-4 w-4 stroke-[1.5]" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Full name *
              </label>
              <Input
                required
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Marek Kowalski"
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Company name
              </label>
              <Input
                value={formData.company_name || ""}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                placeholder="e.g. Stripe, Adyen"
                className="text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Role / position
            </label>
            <Input
              value={formData.role || ""}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              placeholder="e.g. Senior Technical Recruiter, Engineering Manager"
              className="text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                Email address
              </label>
              <Input
                type="email"
                value={formData.email || ""}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="name@company.eu"
                className="text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                LinkedIn profile URL
              </label>
              <Input
                type="url"
                value={formData.linkedin_url || ""}
                onChange={(e) => setFormData({ ...formData, linkedin_url: e.target.value })}
                placeholder="https://linkedin.com/in/..."
                className="text-xs"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              Notes / interview context
            </label>
            <textarea
              rows={3}
              value={formData.notes || ""}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Communication style, interview stage feedback, follow-up timeline..."
              className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf]"
            />
          </div>

          <div className="flex items-center justify-between border-t border-black/[0.08] dark:border-white/[0.08] pt-4">
            {contact && onDelete ? (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onDelete(contact.id)}
              >
                <Trash2 className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{t.common.delete}</span>
              </Button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={onClose}
              >
                {t.common.cancel}
              </Button>
              <Button
                type="submit"
                size="sm"
              >
                <Save className="h-3.5 w-3.5 stroke-[1.5]" />
                <span>{contact ? t.common.saveChanges : t.contacts.addContact}</span>
              </Button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
