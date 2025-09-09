import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface SettingsMenuProps {
  totalImages: number;
  onRefresh: () => void;
  onOpenAlbumDirDialog: () => void;
}

export const SettingsMenu = ({ totalImages, onRefresh, onOpenAlbumDirDialog }: SettingsMenuProps) => {
  const [settingsDropdownOpen, setSettingsDropdownOpen] = useState(false);
  const { t } = useTranslation();

  return (
    <div className="relative mr-2">
      <button
        onClick={() => setSettingsDropdownOpen(!settingsDropdownOpen)}
        className={`btn btn-xs gap-1 transition-all duration-200 ${
          settingsDropdownOpen ? 'btn-primary' : 'btn-ghost hover:bg-base-200'
        }`}
      >
        <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
        <span className="text-xs">{t('header.settings')}</span>
      </button>

      {settingsDropdownOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setSettingsDropdownOpen(false)}
          />
          <div className="absolute right-0 mt-1 w-48 bg-base-100 rounded-lg shadow-lg border border-base-300 z-20"
            style={{ top: '100%', marginTop: '2px' }}>
            <div className="py-1">
              <button
                onClick={() => {
                  onOpenAlbumDirDialog();
                  setSettingsDropdownOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-base-200 transition-colors text-base-content hover:text-primary"
              >
                <div className="flex items-center space-x-2">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                  </svg>
                  <span>{t('settings.albumDir')} ({totalImages})</span>
                </div>
              </button>
              <button
                onClick={() => {
                  onRefresh();
                  setSettingsDropdownOpen(false);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-base-200 transition-colors text-base-content hover:text-primary"
              >
                <div className="flex items-center space-x-2">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                  <span>{t('settings.refreshImages')}</span>
                </div>
              </button>
              <button
                disabled
                className="w-full text-left px-3 py-2 text-sm opacity-50 cursor-not-allowed transition-colors text-base-content"
              >
                <div className="flex items-center space-x-2">
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                      d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                  </svg>
                  <span>{t('settings.modelConfig')}</span>
                </div>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};