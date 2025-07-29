import { useState } from 'react';

const themes = [
  "light", "dark", "cupcake", "bumblebee", "emerald", "corporate",
  "synthwave", "retro", "cyberpunk", "valentine", "halloween", "garden",
  "forest", "aqua", "lofi", "pastel", "fantasy", "wireframe", "black",
  "luxury", "dracula", "cmyk", "autumn", "business", "acid", "lemonade",
  "night", "coffee", "winter", "dim", "nord", "sunset"
];

interface ThemeSwitcherProps {
  currentTheme: string;
  onThemeChange: (theme: string) => void;
}

export const ThemeSwitcher = ({ currentTheme, onThemeChange }: ThemeSwitcherProps) => {
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);

  const changeTheme = (theme: string) => {
    onThemeChange(theme);
    document.documentElement.setAttribute('data-theme', theme);
  };

  return (
    <div className="relative mr-1">
      <button
        onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
        className={`btn btn-xs gap-1 transition-all duration-200 ${
          themeDropdownOpen ? 'btn-primary' : 'btn-ghost hover:bg-base-200'
        }`}
      >
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        </svg>
        <span className="text-xs" style={{ textTransform: 'capitalize' }}>{currentTheme}</span>
      </button>

      {themeDropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setThemeDropdownOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-48 max-h-64 overflow-y-auto bg-base-100 rounded-lg shadow-lg border border-base-300 z-20"
            style={{ top: '100%', marginTop: '2px' }}>
            <div className="py-1">
              {themes.map((theme) => (
                <button
                  key={theme}
                  onClick={() => {
                    changeTheme(theme);
                    setThemeDropdownOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-sm hover:bg-base-200 transition-colors ${
                    currentTheme === theme
                      ? 'bg-primary text-primary-content font-medium'
                      : 'text-base-content hover:text-primary'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${
                      theme === 'light' ? 'bg-gray-200' :
                      theme === 'dark' ? 'bg-gray-800' :
                      theme === 'cyberpunk' ? 'bg-pink-500' :
                      theme === 'valentine' ? 'bg-pink-300' :
                      theme === 'forest' ? 'bg-green-600' :
                      theme === 'synthwave' ? 'bg-purple-600' :
                      'bg-primary'
                    }`}></div>
                    <span className="capitalize">{theme}</span>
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