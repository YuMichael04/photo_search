import { useEffect, useRef } from "react";
import { HeaderBar } from "./components/HeaderBar";
import { ImageGrid } from "./components/ImageGrid";
import { Notification } from "./components/Notification";
import { useAppContext } from "./context/AppContext";
import "./App.css";

function App() {
  const { 
    searchValue,
    setSearchValue,
    searchState,
    searchImg,
    imgList,
    setPage,
    hasMore,
    loading,
    totalImages,
    isInitialLoad,
    handleScanDirectories,
    refreshImages,
    notification,
    setNotification
  } = useAppContext();

  const observer = useRef<IntersectionObserver | null>(null);
  const loadingRef = useRef<HTMLDivElement>(null);

  // 设置IntersectionObserver用于无限滚动
  useEffect(() => {
    if (loading) return;
    
    // 如果已有 observer，先断开
    if (observer.current) {
      observer.current.disconnect();
    }
    
    observer.current = new IntersectionObserver(
      (entries) => {
        const [entry] = entries;
        console.log("isIntersecting, loading, hasMore: ", entry.isIntersecting, loading, hasMore);
        if (entry.isIntersecting && !loading && hasMore) {
          setPage(prev => prev + 1);
        }
      },
      { threshold: 0.1, rootMargin: '100px' }
    );

    const currentRef = loadingRef.current;
    if (currentRef) {
      observer.current.observe(currentRef);
    }

    // 清理函数
    return () => {
      if (observer.current) {
        observer.current.disconnect();
        observer.current = null;
      }
    };
  }, [hasMore, loading]); // 依赖hasMore和loading状态

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <HeaderBar
        searchValue={searchValue}
        onSearchChange={setSearchValue}
        onSearchSubmit={() => searchImg(searchValue)}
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

      <Notification
        show={notification.show}
        message={notification.message}
        onClose={() => setNotification({ show: false, message: '' })}
      />
    </div>
  );
}

export default App;