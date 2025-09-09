import React, { useEffect } from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { AppProvider } from "./context/AppContext";
import { loadLanguageResources } from "./i18n";
import "./i18n";

// 初始化函数，用于加载语言资源
const InitApp = () => {
  useEffect(() => {
    // 加载语言资源
    loadLanguageResources().catch(console.error);
  }, []);

  return (
    <React.StrictMode>
      <AppProvider>
        <App />
      </AppProvider>
    </React.StrictMode>
  );
};

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(<InitApp />);
