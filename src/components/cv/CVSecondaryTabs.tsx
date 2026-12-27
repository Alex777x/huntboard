"use client";

import * as React from "react";
import { Plus, Trash2, Shield, FileCheck, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CVData, EducationItem, LanguageItem } from "@/types/cv";
import { useI18n } from "@/components/providers/I18nProvider";

const LANGUAGE_PROFICIENCY_OPTIONS = [
  "Native",
  "Fluent / Bilingual (C2)",
  "Advanced (C1)",
  "Upper-Intermediate (B2)",
  "Intermediate (B1)",
  "Elementary (A2)",
  "Beginner (A1)",
  "Custom...",
];

const GDPR_TEMPLATES = [
  {
    label: "EU standard (English)",
    text: "I hereby consent to my personal data being processed for the purpose of current and future recruitment processes.",
  },
  {
    label: "Poland RODO (Polish)",
    text: "Wyrażam zgodę na przetwarzanie moich danych osobowych dla potrzeb niezbędnych do realizacji procesu rekrutacji (zgodnie z ustawą z dnia 10 maja 2018 roku o ochronie danych osobowych (Dz. Ustaw z 2018, poz. 1000) oraz zgodnie z Rozporządzeniem Parlamentu Europejskiego i Rady (UE) 2016/679 z dnia 27 kwietnia 2016 r. (RODO)).",
  },
  {
    label: "Poland RODO (English)",
    text: "I hereby consent to the processing of my personal data for the needs of the recruitment process in accordance with Regulation (EU) 2016/679 of the European Parliament and of the Council (GDPR).",
  },
];

interface CVSecondaryTabsProps {
  activeTab: "personal" | "experience" | "skills" | "languages" | "education" | "gdpr";
  cvData: CVData;
  onChange: (data: CVData) => void;
  onOpenSkillsAI: () => void;
}

export function CVSecondaryTabs({
  activeTab,
  cvData,
  onChange,
  onOpenSkillsAI,
}: CVSecondaryTabsProps) {
  const { t } = useI18n();
  const [skillInput, setSkillInput] = React.useState("");

  // Skills
  const handleAddSkill = (e: React.KeyboardEvent<HTMLInputElement> | React.MouseEvent) => {
    if ("key" in e && e.key !== "Enter") return;
    e.preventDefault();
    if (!skillInput.trim()) return;

    const newItems = skillInput
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && !cvData.skills.includes(s));

    if (newItems.length > 0) {
      onChange({
        ...cvData,
        skills: [...cvData.skills, ...newItems],
      });
    }
    setSkillInput("");
  };

  const handleRemoveSkill = (skill: string) => {
    onChange({
      ...cvData,
      skills: cvData.skills.filter((s) => s !== skill),
    });
  };

  // Education
  const handleAddEducation = () => {
    const newEdu: EducationItem = {
      id: `edu-${crypto.randomUUID()}`,
      institution: "University / Academy Name",
      degree: "Bachelor's degree in Computer Science",
      startDate: "2019",
      endDate: "2023",
    };
    onChange({
      ...cvData,
      education: [...cvData.education, newEdu],
    });
  };

  const handleUpdateEducation = (id: string, updates: Partial<EducationItem>) => {
    onChange({
      ...cvData,
      education: cvData.education.map((edu) =>
        edu.id === id ? { ...edu, ...updates } : edu
      ),
    });
  };

  const handleDeleteEducation = (id: string) => {
    onChange({
      ...cvData,
      education: cvData.education.filter((edu) => edu.id !== id),
    });
  };

  // Languages
  const handleAddLanguage = () => {
    const newLang: LanguageItem = {
      language: "English",
      proficiency: "Upper-Intermediate (B2)",
    };
    onChange({
      ...cvData,
      languages: [...cvData.languages, newLang],
    });
  };

  const handleUpdateLanguage = (idx: number, updates: Partial<LanguageItem>) => {
    const updated = [...cvData.languages];
    updated[idx] = { ...updated[idx], ...updates };
    onChange({ ...cvData, languages: updated });
  };

  const handleDeleteLanguage = (idx: number) => {
    onChange({
      ...cvData,
      languages: cvData.languages.filter((_, i) => i !== idx),
    });
  };

  // GDPR Consent
  const handleToggleGDPR = (enabled: boolean) => {
    onChange({
      ...cvData,
      gdprConsent: {
        enabled,
        text:
          cvData.gdprConsent?.text ||
          "I hereby consent to my personal data being processed for the purpose of current and future recruitment processes.",
      },
    });
  };

  const handleGDPRTextChange = (text: string) => {
    onChange({
      ...cvData,
      gdprConsent: {
        enabled: cvData.gdprConsent?.enabled ?? true,
        text,
      },
    });
  };

  return (
    <>
      {/* Tab: Skills */}
      {activeTab === "skills" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
              {t.cv.skills.addLabel}
            </label>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={onOpenSkillsAI}
            >
              <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>Extract skills from CV</span>
            </Button>
          </div>

          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder={t.cv.skills.addPlaceholder}
                value={skillInput}
                onChange={(e) => setSkillInput(e.target.value)}
                onKeyDown={handleAddSkill}
                className="text-xs"
              />
              <Button
                type="button"
                onClick={handleAddSkill}
                className="shrink-0"
              >
                {t.cv.skills.addBtn}
              </Button>
            </div>
            <p className="text-xs text-[#737373] dark:text-[#85858b]">
              {t.cv.skills.hint}
            </p>
          </div>

          <div className="rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4">
            <div className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] mb-3">
              {t.cv.skills.cloudTitle}{" "}
              <span className="font-mono tabular-nums">({cvData.skills.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {cvData.skills.map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="gap-1.5 py-1 px-2.5 bg-white dark:bg-[#19191b] border-black/[0.08] dark:border-white/[0.08] text-[#171717] dark:text-[#ededed]"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveSkill(skill)}
                    className="text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] transition-colors duration-150"
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab: Languages */}
      {activeTab === "languages" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.cv.languages.subtitle}
            </span>
            <Button type="button" size="sm" onClick={handleAddLanguage}>
              <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.cv.languages.addLanguage}</span>
            </Button>
          </div>

          <div className="space-y-3">
            {cvData.languages.map((lang, idx) => {
              const isPreset = LANGUAGE_PROFICIENCY_OPTIONS.includes(lang.proficiency);

              return (
                <div
                  key={idx}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 p-3 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325]"
                >
                  <Input
                    value={lang.language}
                    placeholder={t.cv.languages.languagePlaceholder}
                    onChange={(e) => handleUpdateLanguage(idx, { language: e.target.value })}
                    className="bg-white dark:bg-[#19191b] text-xs sm:w-1/3 h-9"
                  />

                  <select
                    value={isPreset ? lang.proficiency : "Custom..."}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === "Custom...") {
                        handleUpdateLanguage(idx, { proficiency: "" });
                      } else {
                        handleUpdateLanguage(idx, { proficiency: val });
                      }
                    }}
                    className="h-9 flex-1 rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#19191b] px-3 text-xs text-[#171717] dark:text-[#ededed] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] transition-colors duration-150"
                  >
                    {LANGUAGE_PROFICIENCY_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>

                  {!isPreset && (
                    <Input
                      value={lang.proficiency}
                      placeholder={t.cv.languages.proficiencyPlaceholder}
                      onChange={(e) => handleUpdateLanguage(idx, { proficiency: e.target.value })}
                      className="bg-white dark:bg-[#19191b] text-xs sm:w-1/3 h-9"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => handleDeleteLanguage(idx)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-[8px] text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] self-center transition-colors duration-150 shrink-0"
                    title="Delete language"
                  >
                    <Trash2 className="h-4 w-4 stroke-[1.5]" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab: Education */}
      {activeTab === "education" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#525252] dark:text-[#a1a1a6]">
              {t.cv.education.subtitle}
            </span>
            <Button type="button" size="sm" onClick={handleAddEducation}>
              <Plus className="h-3.5 w-3.5 stroke-[1.5]" />
              <span>{t.cv.education.addEducation}</span>
            </Button>
          </div>

          {cvData.education.map((edu) => (
            <div
              key={edu.id}
              className="rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325] p-4 space-y-3 relative"
            >
              <button
                type="button"
                onClick={() => handleDeleteEducation(edu.id)}
                className="absolute top-3 right-3 inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#737373] hover:text-[#dc2626] dark:text-[#85858b] dark:hover:text-[#e5484d] transition-colors duration-150"
                title="Delete education"
              >
                <Trash2 className="h-4 w-4 stroke-[1.5]" />
              </button>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pr-8">
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.education.institution}
                  </label>
                  <Input
                    value={edu.institution}
                    onChange={(e) => handleUpdateEducation(edu.id, { institution: e.target.value })}
                    className="bg-white dark:bg-[#19191b] text-xs h-8"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                    {t.cv.education.degree}
                  </label>
                  <Input
                    value={edu.degree}
                    onChange={(e) => handleUpdateEducation(edu.id, { degree: e.target.value })}
                    className="bg-white dark:bg-[#19191b] text-xs h-8"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tab: GDPR / RODO Consent */}
      {activeTab === "gdpr" && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-[#f4f4f5] dark:bg-[#232325]">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                <h4 className="text-sm font-medium text-[#171717] dark:text-[#ededed]">
                  {t.cv.gdpr.title}
                </h4>
              </div>
              <p className="text-xs text-[#525252] dark:text-[#a1a1a6]">
                {t.cv.gdpr.subtitle}
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <input
                type="checkbox"
                id="gdprToggle"
                checked={cvData.gdprConsent?.enabled ?? true}
                onChange={(e) => handleToggleGDPR(e.target.checked)}
                className="rounded-[4px] border-black/[0.15] dark:border-white/[0.15] accent-[#0f766e] dark:accent-[#2dd4bf] h-4 w-4 cursor-pointer"
              />
              <label
                htmlFor="gdprToggle"
                className="text-xs font-medium text-[#171717] dark:text-[#ededed] cursor-pointer select-none"
              >
                {t.cv.gdpr.toggle}
              </label>
            </div>
          </div>

          {(cvData.gdprConsent?.enabled ?? true) && (
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6] flex items-center gap-1.5">
                  <FileCheck className="h-3.5 w-3.5 stroke-[1.5] text-[#737373] dark:text-[#85858b]" />
                  <span>{t.cv.gdpr.templatesLabel}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {GDPR_TEMPLATES.map((tmpl) => (
                    <Button
                      key={tmpl.label}
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleGDPRTextChange(tmpl.text)}
                    >
                      {tmpl.label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-medium text-[#525252] dark:text-[#a1a1a6]">
                  {t.cv.gdpr.textLabel}
                </label>
                <textarea
                  rows={4}
                  value={
                    cvData.gdprConsent?.text ??
                    "I hereby consent to my personal data being processed for the purpose of current and future recruitment processes."
                  }
                  onChange={(e) => handleGDPRTextChange(e.target.value)}
                  placeholder="I hereby consent to my personal data being processed..."
                  className="w-full rounded-[8px] border border-black/[0.10] dark:border-white/[0.10] bg-white dark:bg-[#232325] p-3 text-xs text-[#171717] dark:text-[#ededed] placeholder:text-[#737373] dark:placeholder:text-[#85858b] focus-visible:outline-none focus-visible:border-[#0f766e] focus-visible:ring-1 focus-visible:ring-[#0f766e] dark:focus-visible:border-[#2dd4bf] dark:focus-visible:ring-[#2dd4bf] leading-relaxed transition-colors duration-150"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
