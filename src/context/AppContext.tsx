import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useImageApi } from '../hooks/useImageApi';
import { AppConfig } from '../config/appConfig';
import { NotificationState } from '../types/appTypes';

interface AppContextType {
  // 搜索相关
  searchValue: string;
  setSearchValue: (value: string) => void;
  searchState: boolean;
  setSearchState: (state: boolean) => void;
  searchImg: (keywords: string) => Promise<void>;

  // 图片相关
  imgList: string[];
  setImgList: React.Dispatch<React.SetStateAction<string[]>>;
  page: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  hasMore: boolean;
  setHasMore: React.Dispatch<React.SetStateAction<boolean>>;
  loading: boolean;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  totalImages: number;
  setTotalImages: React.Dispatch<React.SetStateAction<number>>;
  isInitialLoad: boolean;
  setIsInitialLoad: React.Dispatch<React.SetStateAction<boolean>>;
  loadImages: (pageNum: number, append?: boolean) => Promise<void>;
  refreshImages: () => Promise<void>;

  // 目录相关
  handleScanDirectories: (directories: string[]) => Promise<void>;

  // 通知相关
  notification: NotificationState;
  setNotification: React.Dispatch<React.SetStateAction<NotificationState>>;
  showNotification: (message: string) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};

interface AppProviderProps {
  children: React.ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  const {
    getImagesPaginated,
    scanDirectories,
    initDatabase,
    searchImages,
  } = useImageApi();

  // 搜索相关状态
  const [searchValue, setSearchValue] = useState("");
  const [searchState, setSearchState] = useState(false);

  // 图片相关状态
  const [imgList, setImgList] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [totalImages, setTotalImages] = useState(0);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  // 通知相关状态
  const [notification, setNotification] = useState<NotificationState>({ show: false, message: '' });

  // 通知处理
  const showNotification = useCallback((message: string) => {
    setNotification({ show: true, message });
    setTimeout(() => {
      setNotification({ show: false, message: '' });
    }, 1500);
  }, []);

  // 浏览模式相关函数
  const loadImages = useCallback(async (pageNum: number, append: boolean = false) => {
    // 如果正在加载，则阻止新的加载请求
    if (loading) return;

    setLoading(true);

    try {
      const response = await getImagesPaginated({
        page: pageNum,
        per_page: AppConfig.IMAGES_PER_PAGE,
      });

      setImgList(prev => append ? [...prev, ...response.data] : response.data);
      setHasMore(response.has_more);
      setTotalImages(response.total);
      setIsInitialLoad(false);
    } catch (error) {
      console.error('Failed to load images:', error);
      showNotification(`加载图片失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setLoading(false);
    }
  }, [loading, getImagesPaginated, showNotification]);

  const handleScanDirectories = useCallback(async (directories: string[]) => {
    if (directories.length === 0) return;

    setLoading(true);
    try {
      const count = await scanDirectories(directories);
      showNotification(`扫描完成，共找到 ${count} 张图片`);

      // 重置并重新加载
      setPage(1);
      setHasMore(true);
      setImgList([]);
      loadImages(1, false);
    } catch (error) {
      console.error('Failed to scan directories:', error);
      showNotification(`扫描目录失败: ${error instanceof Error ? error.message : '未知错误'}`);
    } finally {
      setLoading(false);
    }
  }, [scanDirectories, showNotification, loadImages]);

  const refreshImages = useCallback(async () => {
    setPage(1);
    setHasMore(true);
    setImgList([]);
    loadImages(1, false);
  }, [loadImages]);

  // 搜索模式相关函数
  const searchImg = useCallback(async (keywords: string) => {
    if (keywords.length <= 0) {
      // 退出搜索模式，恢复浏览模式
      setSearchState(false);
      setHasMore(true);
      await refreshImages();
      return;
    }

    console.log("开始搜索");
    setSearchState(true);
    setHasMore(false); // 搜索模式下禁用无限滚动

    try {
      // const formData = new URLSearchParams();
      // formData.append('keywords', keywords);
      // const resp = await fetch(AppConfig.SEARCH_API_URL, {
      //   method: "POST",
      //   headers: {
      //     'Content-Type': 'application/x-www-form-urlencoded',
      //   },
      //   body: formData,
      // });

      // console.log("搜索状态", resp.status);
      // if (!resp.ok) {
      //   throw new Error(`搜索请求失败: ${resp.status} ${resp.statusText}`);
      // }
      const data = await searchImages(keywords);

      // const data = await resp.json();
      let list: string[] = [];
      for (const item of data) {
        list.push(item.img);
      }
      setImgList(list);
      showNotification(`找到 ${list.length} 张相关图片`);
    } catch (err) {
      console.error(err);
      showNotification('搜索失败，请稍后重试');
      setHasMore(true);
    } finally {
      // 出错时恢复浏览模式
      setSearchState(false);
    }
  }, [refreshImages, showNotification]);

  // 初始加载
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await initDatabase();
        await loadImages(1, false);
        
      } catch (error) {
        console.error('Initialization error:', error);
        setIsInitialLoad(false);
      }
    };

    initializeApp();
  }, []);

  // 监听page变化，加载对应页的数据
  useEffect(() => {
    if (page >= 1 && !loading) { // 当页面大于等于1且初始加载完成后再加载数据
      loadImages(page, page > 1); // 第一页覆盖数据，后续页追加数据
    }
  }, [page]);

  const value = {
    // 搜索相关
    searchValue,
    setSearchValue,
    searchState,
    setSearchState,
    searchImg,

    // 图片相关
    imgList,
    setImgList,
    page,
    setPage,
    hasMore,
    setHasMore,
    loading,
    setLoading,
    totalImages,
    setTotalImages,
    isInitialLoad,
    setIsInitialLoad,
    loadImages,
    refreshImages,

    // 目录相关
    handleScanDirectories,

    // 通知相关
    notification,
    setNotification,
    showNotification,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};