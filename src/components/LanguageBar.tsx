import React from 'react';
import { Globe } from 'lucide-react';
import type { ExplanationLanguage } from '../types/aivora';
import { LANGUAGE_LABELS } from '../utils/i18n';

interface LanguageBarProps {
  language: ExplanationLanguage;
  onChange: (lang: ExplanationLanguage) => void;
}

const PROMPT_TEXT: Record<ExplanationLanguage, string> = {
  en: 'Choose display language',
  te: 'ప్రదర్శన భాషను ఎంచుకోండి',
  hi: 'प्रदर्शन भाषा चुनें',
};

export const LanguageBar: React.FC<LanguageBarProps> = ({ language, onChange }) => {
  return (
    <div className="border-b border-[#1E1D1A] bg-[#141311]">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-3 px-6 py-2.5">
        <div className="flex items-center gap-2 text-xs text-[#A9A39A]">
          <Globe className="h-3.5 w-3.5 text-[#D5B477]" />
          <span>{PROMPT_TEXT[language]}</span>
        </div>

        <div
          role="group"
          aria-label="Choose display language"
          className="flex flex-wrap items-center gap-1 rounded-sm border border-[#262421] bg-[#121212] p-0.5"
        >
          {LANGUAGE_LABELS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={language === item.id}
              onClick={() => onChange(item.id)}
              className={`px-3 py-1 text-xs font-medium rounded-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === item.id
                  ? 'bg-[#D5B477] text-[#121212]'
                  : 'text-[#A9A39A] hover:text-[#F4F0E8]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
