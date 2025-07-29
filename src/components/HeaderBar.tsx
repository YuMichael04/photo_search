import { useState, useEffect } from 'react';
import { platform } from '@tauri-apps/plugin-os';
import { open } from '@tauri-apps/plugin-dialog';
import { WindowControls } from './HeaderBar/WindowControls';
import { ThemeSwitcher } from './HeaderBar/ThemeSwitcher';
import { SettingsMenu } from './HeaderBar/SettingsMenu';
import { AlbumDirDialog } from './HeaderBar/AlbumDirDialog';
import { useImageApi } from '../hooks/useImageApi';
import { useAppContext } from '../context/AppContext';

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
  const [albumDirDialogOpen, setAlbumDirDialogOpen] = useState(false);
  const [albumDirs, setAlbumDirs] = useState<string[]>([]);
  const [osType] = useState<'windows' | 'macos' | 'linux'>(platform() as 'windows' | 'macos' | 'linux');
  const [currentTheme, setCurrentTheme] = useState('dark');

  const { getDirSettings, clearPathImages } = useImageApi();
  const { refreshImages } = useAppContext();

  // 加载和保存相册目录
  useEffect(() => {
    const loadAlbumDirs = async () => {
      const savedDirs = await getDirSettings();
      if (savedDirs) {
        setAlbumDirs(savedDirs);
      }
    };

    loadAlbumDirs();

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
        onScanDirectories(uniqueDirs);
      }
    } catch (error) {
      console.error('选择目录失败:', error);
    }
  };

  const handleRemoveAlbumDir = async (dirToRemove: string) => {
    try {
      const newDirs = albumDirs.filter(dir => dir !== dirToRemove);
      saveAlbumDirs(newDirs);
      await clearPathImages(dirToRemove);
      await refreshImages();
    } catch (error) {
      console.error('删除目录失败:', error);
      // 如果删除失败，恢复原来的目录列表
      const savedDirs = localStorage.getItem('albumDirs');
      if (savedDirs) {
        setAlbumDirs(JSON.parse(savedDirs));
      }
    }
  };

  const changeTheme = (theme: string) => {
    setCurrentTheme(theme);
    document.documentElement.setAttribute('data-theme', theme);
  };

  return (
    <div className="flex-shrink-0 bg-base-100 border-b border-base-300 shadow-sm">
      <div className="flex items-center justify-between px-6 py-3">
        {/* 左侧区域：macOS窗口控制或标题 */}
        <div className="flex items-center space-x-3" style={{ minWidth: '120px' }}>
          {osType === 'macos' ? (
            <WindowControls osType={osType} />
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
          <ThemeSwitcher currentTheme={currentTheme} onThemeChange={changeTheme} />

          {/* 设置按钮 */}
          <SettingsMenu
            totalImages={totalImages}
            onRefresh={onRefresh}
            onOpenAlbumDirDialog={() => setAlbumDirDialogOpen(true)}
          />

          {/* Windows/Linux窗口控制按钮 - 放在右侧 */}
          {osType !== 'macos' && <WindowControls osType={osType} />}
        </div>
      </div>

      {/* 相册目录管理对话框 */}
      <AlbumDirDialog
        isOpen={albumDirDialogOpen}
        albumDirs={albumDirs}
        onClose={() => setAlbumDirDialogOpen(false)}
        onAddDirectory={handleAddAlbumDir}
        onRemoveDirectory={handleRemoveAlbumDir}
      />
    </div>
  );
};