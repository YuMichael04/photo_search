import { getCurrentWindow } from '@tauri-apps/api/window';
import { useTranslation } from 'react-i18next';

interface WindowControlsProps {
  osType: 'windows' | 'macos' | 'linux';
}

export const WindowControls = ({ osType }: WindowControlsProps) => {
  const { t } = useTranslation();
  const currentWindow = getCurrentWindow();
  const minimize = () => currentWindow?.minimize();
  const maximize = () => currentWindow?.toggleMaximize();
  const close = () => currentWindow?.close();

  const dargMove = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    currentWindow?.startDragging();
  };

  // 定义按钮配置
  const controlButtons = [
    {
      action: close,
      title: t('windowControls.close'),
      macos: {
        className: "w-3 h-3 rounded-full bg-red-500 hover:bg-red-600 transition-colors duration-150 flex items-center justify-center",
        iconClassName: "w-2 h-2 text-white opacity-0 hover:opacity-100 transition-opacity",
        path: "M6 18L18 6M6 6l12 12"
      },
      other: {
        className: "w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-red-500 hover:text-white transition-colors duration-150",
        iconClassName: "w-4 h-4",
        path: "M6 18L18 6M6 6l12 12"
      }
    },
    {
      action: minimize,
      title: t('windowControls.minimize'),
      macos: {
        className: "w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-600 transition-colors duration-150 flex items-center justify-center",
        iconClassName: "w-2 h-2 text-gray-800 opacity-0 hover:opacity-100 transition-opacity",
        path: "M20 12H4"
      },
      other: {
        className: "w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-base-200 transition-colors duration-150",
        iconClassName: "w-4 h-4",
        path: "M20 12H4"
      }
    },
    {
      action: maximize,
      title: t('windowControls.maximize'),
      macos: {
        className: "w-3 h-3 rounded-full bg-green-500 hover:bg-green-600 transition-colors duration-150 flex items-center justify-center",
        iconClassName: "w-2 h-2 text-gray-800 opacity-0 hover:opacity-100 transition-opacity",
        path: "M4 8V4m0 0h4M4 8l3-3m17 4l-3-3M20 20h-4m4 0v-4m0 4l-3 3M4 20l3-3"
      },
      other: {
        className: "w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-base-200 transition-colors duration-150",
        iconClassName: "w-4 h-4",
        path: "M4 8V4m0 0h4M4 8l3-3m17 4l-3-3M20 20h-4m4 0v-4m0 4l-3 3M4 20l3-3"
      }
    }
  ];

  // 根据操作系统类型渲染按钮
  const renderControlButtons = () => {
    return controlButtons.map((button, index) => {
      const config = osType === 'macos' ? button.macos : button.other;

      return (
        <button
          key={index}
          className={config.className}
          onClick={button.action}
          title={button.title}
        >
          <svg
            className={config.iconClassName}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d={config.path}
            />
          </svg>
        </button>
      );
    });
  };

  if (osType === 'macos') {
    return (
      <div className="flex items-center space-x-1.5" onMouseDown={dargMove}>
        {renderControlButtons()}
        <div className="flex-grow flex items-center justify-center">
          <div className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
            PhotoSO
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center space-x-1.5" onMouseDown={dargMove}>
      <div className="flex items-center justify-center">
        <div className="text-xl font-bold bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
          PhotoSO
        </div>
      </div>
    </div>
  );
};