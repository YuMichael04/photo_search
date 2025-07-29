import { getCurrentWindow } from '@tauri-apps/api/window';

interface WindowControlsProps {
  osType: 'windows' | 'macos' | 'linux';
}

export const WindowControls = ({ osType }: WindowControlsProps) => {
  const currentWindow = getCurrentWindow();
  const minimize = () => currentWindow?.minimize();
  const maximize = () => currentWindow?.toggleMaximize();
  const close = () => currentWindow?.close();

  if (osType === 'macos') {
    return (
      <div className="flex items-center space-x-1.5">
        <button
          className="w-3 h-3 rounded-full bg-red-500 hover:bg-red-600 transition-colors duration-150 flex items-center justify-center"
          onClick={close}
          title="关闭"
        >
          <svg className="w-2 h-2 text-white opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <button
          className="w-3 h-3 rounded-full bg-yellow-500 hover:bg-yellow-600 transition-colors duration-150 flex items-center justify-center"
          onClick={minimize}
          title="最小化"
        >
          <svg className="w-2 h-2 text-gray-800 opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
          </svg>
        </button>
        <button
          className="w-3 h-3 rounded-full bg-green-500 hover:bg-green-600 transition-colors duration-150 flex items-center justify-center"
          onClick={maximize}
          title="最大化"
        >
          <svg className="w-2 h-2 text-gray-800 opacity-0 hover:opacity-100 transition-opacity" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 8l3-3m17 4l-3-3M20 20h-4m4 0v-4m0 4l-3 3M4 20l3-3" />
          </svg>
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center">
      <button
        className="w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-base-200 transition-colors duration-150"
        onClick={minimize}
        title="最小化"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
        </svg>
      </button>
      <button
        className="w-8 h-8 flex items-center justify-center text-base-content/60 hover:bg-base-200 transition-colors duration-150"
        onClick={maximize}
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
        title="关闭"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
};