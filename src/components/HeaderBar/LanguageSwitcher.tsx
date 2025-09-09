import { useState } from 'react';
// import { useTranslation } from 'react-i18next';
import { changeLanguage } from '../../i18n';

interface LanguageSwitcherProps {
  currentLanguage: string;
}

export const LanguageSwitcher = ({ currentLanguage }: LanguageSwitcherProps) => {
  // const { t } = useTranslation();
  const [langDropdownOpen, setLangDropdownOpen] = useState(false);

  const languages = [
    { code: 'zh', name: '中文' },
    { code: 'en', name: 'English' }
  ];

  const handleLanguageChange = async (langCode: string) => {
    await changeLanguage(langCode);
    setLangDropdownOpen(false);
  };

  return (
    <div className="relative mr-1">
      <button
        onClick={() => setLangDropdownOpen(!langDropdownOpen)}
        className={`btn btn-xs gap-1 transition-all duration-200 ${
          langDropdownOpen ? 'btn-primary' : 'btn-ghost hover:bg-base-200'
        }`}
      >
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129" />
        </svg>
        <span className="text-xs">{currentLanguage === 'zh' ? '中文' : 'EN'}</span>
      </button>

      {langDropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setLangDropdownOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-32 bg-base-100 rounded-lg shadow-lg border border-base-300 z-20"
            style={{ top: '100%', marginTop: '2px' }}>
            <div className="py-1">
              {languages.map((lang) => (
                <button
                  key={lang.code}
                  onClick={() => handleLanguageChange(lang.code)}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-base-200 transition-colors ${
                    currentLanguage === lang.code
                      ? 'bg-primary text-primary-content font-medium'
                      : 'text-base-content hover:text-primary'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <span>{lang.name}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};