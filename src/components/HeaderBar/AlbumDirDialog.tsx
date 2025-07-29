import { open } from '@tauri-apps/plugin-dialog';

interface AlbumDirDialogProps {
  isOpen: boolean;
  albumDirs: string[];
  onClose: () => void;
  onAddDirectory: () => void;
  onRemoveDirectory: (dirToRemove: string) => void;
}

export const AlbumDirDialog = ({ 
  isOpen, 
  albumDirs, 
  onClose, 
  onAddDirectory,
  onRemoveDirectory
}: AlbumDirDialogProps) => {
  if (!isOpen) return null;

  const handleAddAlbumDir = async () => {
    try {
      const selected = await open({
        directory: true,
        multiple: true,
        title: '选择相册目录',
      });
      
      if (selected) {
        onAddDirectory();
      }
    } catch (error) {
      console.error('选择目录失败:', error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-base-100 rounded-lg shadow-xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between p-4 border-b border-base-300">
          <h3 className="text-lg font-semibold">相册目录管理</h3>
          <button
            onClick={onClose}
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
                    onClick={() => onRemoveDirectory(dir)}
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
            onClick={onClose}
            className="btn btn-ghost btn-sm"
          >
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};