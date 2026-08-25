import type { EditorLanguage, LanguageOption } from '../types';

const LANGUAGES: LanguageOption[] = [
  { value: 'javascript', label: 'JavaScript' },
  { value: 'typescript', label: 'TypeScript' },
  { value: 'python', label: 'Python' },
  { value: 'html', label: 'HTML' },
  { value: 'css', label: 'CSS' },
];

interface LanguageSelectorProps {
  value: EditorLanguage;
  onChange: (language: EditorLanguage) => void;
}

export function LanguageSelector({ value, onChange }: LanguageSelectorProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as EditorLanguage)}
      className="rounded-md border border-gray-700 bg-gray-800 px-2 py-1 text-sm text-gray-300 outline-none transition-colors focus:border-blue-500"
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.value} value={lang.value}>
          {lang.label}
        </option>
      ))}
    </select>
  );
}
