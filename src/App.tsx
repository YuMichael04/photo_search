import { useEffect, useState, useRef, useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { HeaderBar } from "./components/HeaderBar";
import { ImageGrid } from "./components/ImageGrid";
import { Notification } from "./components/Notification";
import "./App.css";

interface PaginationParams {
  page: number;
  per_page: number;
  album_id?: string;
}

interface PaginatedResponse {
  data: string[];
  total: number;
  page: number;
  per_page: number;
  has_more: boolean;
}

function App() {
  const [name, setName] = useState("");
  const [searchState, setSearchState] = useState(false);
  const [notification, setNotification] = useState({ show: false, message: '' });

  const [imgList, setImgList] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(false);
  const [totalImages, setTotalImages] = useState(0);
  const [isInitialLoad, setIsInitialLoad] = useState(true);

  const observer = useRef<IntersectionObserver | null>(null);
  const loadingRef = useRef<HTMLDivElement>(null);

  const PER_PAGE = 30;

  const showNotification = (message: string) => {
    setNotification({ show: true, message });
    setTimeout(() => {
      setNotification({ show: false, message: '' });
    }, 1500);
  };

  const loadImages = useCallback(async (pageNum: number, append: boolean = false) => {
    if (loading) return;

    setLoading(true);

    // 立即返回 cleanup 逻辑
    let canceled = false;
    try {

      const params: PaginationParams = {
        page: pageNum,
        per_page: PER_PAGE,
      };

      const response: PaginatedResponse = await invoke('get_images_paginated', { params });

      setImgList(prev => append ? [...prev, ...response.data] : response.data);
      setHasMore(response.has_more);
      setTotalImages(response.total);
      setIsInitialLoad(false);
    } catch (error) {
      console.error('Failed to load images:', error);
      showNotification('加载图片失败，请重试');
    } finally {
      if (!canceled) {
        setLoading(false);
      }
    }
  }, []);

  const handleScanDirectories = async (directories: string[]) => {
    if (directories.length === 0) return;

    setLoading(true);
    try {
      const count: number = await invoke('scan_directories', { directories });
      showNotification(`扫描完成，共找到 ${count} 张图片`);

      // 重置并重新加载
      setPage(1);
      setHasMore(true);
      setImgList([]);
      loadImages(1, false);
    } catch (error) {
      console.error('Failed to scan directories:', error);
      showNotification('扫描目录失败');
    } finally {
      setLoading(false);
    }
  };

  const refreshImages = async () => {
    setPage(1);
    setHasMore(true);
    setImgList([]);
    // 重新触发第一页加载
    loadImages(1, false);
  };

  const searchImg = async (keywords: string) => {
    if (keywords.length <= 0) {
      await refreshImages();
      return;
    }

    console.log("开始搜索")
    setSearchState(true);
    const formData = new URLSearchParams();
    formData.append('keywords', keywords);

    try {
      const resp = await fetch("http://127.0.0.1:8000/search", {
        method: "POST",
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData,
      });

      console.log("搜索状态", resp.status)
      const data = await resp.json();
      let list: string[] = [];
      for (const item of data) {
        list.push(item["img"]);
      }
      setImgList(list);
      setHasMore(false); // 搜索模式下禁用无限滚动
      showNotification(`找到 ${list.length} 张相关图片`);

    } catch (err) {
      console.error(err);
      showNotification('搜索失败，请稍后重试');
    }

    setSearchState(false);
  };

  // 设置IntersectionObserver用于无限滚动 - 只设置一次
  useEffect(() => {
    if (loading) return;

    // 如果已有 observer，先断开
    if (observer.current) {
      observer.current.disconnect();
    }
    let lastTriggered = 0;
    observer.current = new IntersectionObserver(
      (entries) => {
        const now = Date.now();
        if (now - lastTriggered < 1000) return;
        const [entry] = entries;
        console.log("entry", entry, loading, hasMore);
        if (entry.isIntersecting && !loading && hasMore) {
          // loadingRefState.current = true; // 立即阻止再次触发
          lastTriggered = now;
          setPage(prev => prev + 1);
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    const currentRef = loadingRef.current;
    if (currentRef) {
      observer.current.observe(currentRef);
    }

    return () => {
      if (observer.current && currentRef) {
        observer.current.unobserve(currentRef);
      };
    };
  }, [hasMore, loading]); // 只依赖hasMore和loading，不依赖page

  // 加载图片 - 只在page变化时触发
  useEffect(() => {
    if (!searchState) {
      loadImages(page, page > 1);
    }
  }, [page, loadImages]);

  // 初始加载
  useEffect(() => {
    const initializeApp = async () => {
      try {
        await invoke('init_database');

        // 检查是否有已设置的目录
        const hasDirs = await invoke('has_directories_set') as boolean;
        if (hasDirs) {
          const savedDirs = localStorage.getItem('albumDirs');
          if (savedDirs) {
            const directories = JSON.parse(savedDirs);
            if (directories.length > 0) {
              await handleScanDirectories(directories);
            }
          }
        } else {
          setPage(1); // 触发第一页加载
        }
      } catch (error) {
        console.error('Initialization error:', error);
        setIsInitialLoad(false);
      }
    };

    initializeApp();
  }, []);

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <HeaderBar
        searchValue={name}
        onSearchChange={setName}
        onSearchSubmit={() => {
          setSearchState(true);
          searchImg(name);
        }}
        searchState={searchState}
        onScanDirectories={handleScanDirectories}
        onRefresh={refreshImages}
        totalImages={totalImages}
      />

      <ImageGrid
        images={imgList}
        loading={loading}
        hasMore={hasMore}
        isInitialLoad={isInitialLoad}
        loaderRef={loadingRef}
      />

      {/* {hasMore && !searchState && (
        <div ref={loadingRef} className="flex justify-center py-4">
          {loading && (
            <div className="flex items-center space-x-2">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
              <span className="text-sm text-base-content/60">加载更多图片...</span>
            </div>
          )}
        </div>
      )} */}

      <Notification
        show={notification.show}
        message={notification.message}
        onClose={() => setNotification({ show: false, message: '' })}
      />
    </div>
  );
}

export default App;