import { useState, useEffect } from 'react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { platform } from '@tauri-apps/plugin-os';
import { open } from '@tauri-apps/plugin-dialog';
import { invoke } from '@tauri-apps/api/core';

const themes = [
  "light", "dark", "cupcake", "bumblebee", "emerald", "corporate",
  "synthwave", "retro", "cyberpunk", "valentine", "halloween", "garden",
  "forest", "aqua", "lofi", "pastel", "fantasy", "wireframe", "black",
  "luxury", "dracula", "cmyk", "autumn", "business", "acid", "lemonade",
  "night", "coffee", "winter", "dim", "nord", "sunset"
];

interface HeaderBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  searchState: boolean;
  onScanDirectories: (directories: string[]) => void;
  onRefresh: () => void;
  totalImages: number;
}

export const HeaderBar = ({ 
  searchValue, 
  onSearchChange, 
  onSearchSubmit, 
  searchState, 
  onScanDirectories,
  onRefresh,
  totalImages
}: HeaderBarProps) => {
  const [themeDropdownOpen, setThemeDropdownOpen] = useState(false);
  const [settingsDropdownOpen, setSettingsDropdownOpen] = useState(false);
  const [albumDirDialogOpen, setAlbumDirDialogOpen] = useState(false);
  const [albumDirs, setAlbumDirs] = useState<string[]>([]);
  const [osType] = useState<'windows' | 'macos' | 'linux'>(platform() as 'windows' | 'macos' | 'linux');
  const [currentTheme, setCurrentTheme] = useState('dark');

  const changeTheme = (theme: string) => {
    setCurrentTheme(theme);
    document.documentElement.setAttribute('data-theme', theme);
  };

  const currentWindow = getCurrentWindow();
  const minimize = () => currentWindow?.minimize();
  const maximize = () => currentWindow?.toggleMaximize();
  const close = () => currentWindow?.close();

  // 加载和保存相册目录
  useEffect(() => {
    const savedDirs = localStorage.getItem('albumDirs');
    if (savedDirs) {
      setAlbumDirs(JSON.parse(savedDirs));
    }

    // 设置初始主题
    document.documentElement.setAttribute('data-theme', currentTheme);
  }, []);

  const saveAlbumDirs = async (dirs: string[]) => {
    setAlbumDirs(dirs);
    localStorage.setItem('albumDirs', JSON.stringify(dirs));
  };

  const handleAddAlbumDir = async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: true,
        title: '选择相册目录',
      });
      
      if (selected) {
        const newDirs = Array.isArray(selected) ? selected : [selected];
        const uniqueDirs = [...new Set([...albumDirs, ...newDirs])];
        saveAlbumDirs(uniqueDirs);
        await invoke('scan_directories', { directories: uniqueDirs });
      }
    } catch (error) {
      console.error('选择目录失败:', error);
    }
  };

  const handleRemoveAlbumDir = async (dirToRemove: string) => {
    const newDirs = albumDirs.filter(dir => dir !== dirToRemove);
    saveAlbumDirs(newDirs);
    await invoke('clear_path_images', { path: dirToRemove });
  };

  return (
    <div className="flex-shrink-0 bg-base-100 border-b border-base-300 shadow-sm">
      <div className="flex items-center justify-between px-6 py-3">
        {/* 左侧区域：macOS窗口控制或标题 */}
        <div className="flex items-center space-x-3" style={{ minWidth: '120px' }}>
          {osType === 'macos' ? (
            /* macOS风格窗口控制按钮 - 放在左侧 */
            <div className="flex items-center space-x-1.5">
              <button
                className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-600 transition-colors duration-150 flex items-center justify-center"
                onClick={close}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                title="关闭"
              >
                <svg className="w-2 h-2 text-white opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              <button
                className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-600 transition-colors duration-150 flex items-center justify-center"
                onClick={minimize}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                title="最小化"
              >
                <svg className="w-2 h-2 text-gray-800 opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </button>
              <button
                className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-600 transition-colors duration-150 flex items-center justify-center"
                onClick={maximize}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                title="最大化"
              >
                <svg className="w-2 h-2 text-gray-800 opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 8l3-3m17 4l-3-3M20 20h-4m4 0v-4m0 4l-3 3M4 20l3-3" />
                </svg>
              </button>
            </div>
          ) : (
            /* Windows/Linux系统显示标题 */
            <div className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              Photo Search
            </div>
          )}
        </div>

        {/* 中间搜索框 */}
        <div className="flex-1 flex justify-center px-8">
          <form
            className="relative w-full max-w-xl"
            onSubmit={(e) => {
              e.preventDefault();
              onSearchSubmit();
            }}
          >
            <div className="relative">
              <input
                type="text"
                className="w-full px-4 py-2 pr-12 rounded-lg border border-base-300 bg-base-100 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all duration-200 text-sm"
                value={searchValue}
                onChange={(e) => onSearchChange(e.currentTarget.value)}
                placeholder="搜索图片..."
              />
              <button
                type="submit"
                disabled={searchState}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-primary hover:text-primary-focus transition-colors"
              >
                {searchState ? (
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary"></div>
                ) : (
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* 右侧区域：主题切换、设置和Windows窗口控制 */}
        <div className="flex items-center space-x-1" style={{ minWidth: '120px' }}>
          {/* 主题切换 */}
          <div className="relative mr-1">
            <button
              onClick={() => setThemeDropdownOpen(!themeDropdownOpen)}
              className={`btn btn-xs gap-1 transition-all duration-200 ${themeDropdownOpen
                ? 'btn-primary'
                : 'btn-ghost hover:bg-base-200'
                }`}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseUp={(e) => e.stopPropagation()}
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
                        className={`w-full text-left px-3 py-2 text-sm hover:bg-base-200 transition-colors ${currentTheme === theme
                          ? 'bg-primary text-primary-content font-medium'
                          : 'text-base-content hover:text-primary'
                          }`}
                      >
                        <div className="flex items-center space-x-2">
                          <div className={`w-3 h-3 rounded-full ${theme === 'light' ? 'bg-gray-200' :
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

          {/* 设置按钮 */}
          <div className="relative mr-2">
            <button
              onClick={() => setSettingsDropdownOpen(!settingsDropdownOpen)}
              className={`btn btn-xs gap-1 transition-all duration-200 ${settingsDropdownOpen
                ? 'btn-primary'
                : 'btn-ghost hover:bg-base-200'
                }`}
              onMouseDown={(e) => e.stopPropagation()}
              onMouseUp={(e) => e.stopPropagation()}
            >
              <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <span className="text-xs">设置</span>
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
                        setAlbumDirDialogOpen(true);
                        setSettingsDropdownOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-base-200 transition-colors text-base-content hover:text-primary"
                    >
                      <div className="flex items-center space-x-2">
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                        </svg>
                        <span>相册目录 ({totalImages})</span>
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
                        <span>刷新图片</span>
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
                        <span>模型配置</span>
                      </div>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Windows/Linux窗口控制按钮 - 放在右侧 */}
          {osType !== 'macos' && (
            <div className="flex items-center">
              <button
                className="w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-base-200 transition-colors duration-150"
                onClick={minimize}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                title="最小化"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </button>
              <button
                className="w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-base-200 transition-colors duration-150"
                onClick={maximize}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                title="最大化"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                    d="M4 8V4m0 0h4M4 8l3-3m17 4l-3-3M20 20h-4m4 0v-4m0 4l-3 3M4 20l3-3" />
                </svg>
              </button>
              <button
                className="w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-red-500 hover:text-white transition-colors duration-150"
                onClick={close}
                onMouseDown={(e) => e.stopPropagation()}
                onMouseUp={(e) => e.stopPropagation()}
                title="关闭"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 相册目录管理对话框 */}
      {albumDirDialogOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md mx-4">
            <div className="flex items-center justify-between p-4 border-b border-base-300">
              <h3 className="text-lg font-semibold">相册目录管理</h3>
              <button
                onClick={() => setAlbumDirDialogOpen(false)}
                className="btn btn-ghost btn-sm btn-circle"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            
            <div className="p-4 max-h-96 overflow-y-auto">
              <div className="space-y-2">
                {albumDirs.length === 0 ? (
                  <div className="text-center py-8 text-base-content/60">
                    <svg className="w-12 h-12 mx-auto mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} 
                        d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                    </svg>
                    <p>暂无目录，请添加相册目录</p>
                  </div>
                ) : (
                  albumDirs.map((dir, index) => (
                    <div key={index} className="flex items-center justify-between p-2 bg-base-200 rounded">
                      <span className="text-sm truncate flex-1 mr-2" title={dir}>{dir}</span>
                      <button
                        onClick={() => handleRemoveAlbumDir(dir)}
                        className="btn btn-ghost btn-xs btn-circle text-red-500 hover:bg-red-100"
                        title="删除"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                        </svg>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
            
            <div className="flex justify-end space-x-2 p-4 border-t border-base-300">
              <button
                onClick={handleAddAlbumDir}
                className="btn btn-primary btn-sm"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                添加目录
              </button>
              <button
                onClick={() => setAlbumDirDialogOpen(false)}
                className="btn btn-ghost btn-sm"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};