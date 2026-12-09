import React from 'react';
import type { ExplanationLanguage } from '../types/aivora';
import type { TrilingualText } from '../utils/i18n';

interface SectionExplanationProps {
  text: TrilingualText;
  language: ExplanationLanguage;
  className?: string;
}

export const SectionExplanation: React.FC<SectionExplanationProps> = ({
  text,
  language,
  className = '',
}) => {
  const fontFamily =
    language === 'te'
      ? '"Noto Sans Telugu", "Satoshi", sans-serif'
      : language === 'hi'
        ? '"Noto Sans Devanagari", "Satoshi", sans-serif'
        : undefined;

  return (
    <p
      className={`text-xs sm:text-sm leading-relaxed text-[#B8B2A9] ${className}`}
      style={fontFamily ? { fontFamily } : undefined}
    >
      {text[language]}
    </p>
  );
};
