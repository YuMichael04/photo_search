import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { invoke } from '@tauri-apps/api/core';

// 默认语言资源（开发环境使用）
const resources = {
  en: {
    translation: {
      // 将在应用启动时从Tauri资源加载
    }
  },
  zh: {
    translation: {
      // 将在应用启动时从Tauri资源加载
    }
  }
};

// 初始化i18n
i18n
  .use(LanguageDetector) // 自动检测浏览器语言
  .use(initReactI18next) // 将i18n传递给react-i18next
  .init({
    resources,
    fallbackLng: 'en', // 默认语言英文
    interpolation: {
      escapeValue: false // 不转义HTML
    },
    detection: {
      order: ['localStorage', 'navigator'],
      caches: ['localStorage']
    }
  });

// 从Tauri资源加载语言文件
export const loadLanguageResources = async () => {
  try {
    // 加载中文资源
    const zhResources = await invoke('get_language_resource', { lang: 'zh' });
    if (zhResources) {
      i18n.addResourceBundle('zh', 'translation', JSON.parse(zhResources as string), true, true);
    }

    // 加载英文资源
    const enResources = await invoke('get_language_resource', { lang: 'en' });
    if (enResources) {
      i18n.addResourceBundle('en', 'translation', JSON.parse(enResources as string), true, true);
    }

    // 从localStorage获取用户偏好语言
    const savedLanguage = localStorage.getItem('i18nextLng');
    if (savedLanguage) {
      await i18n.changeLanguage(savedLanguage);
    }
  } catch (error) {
    console.error('加载语言资源失败:', error);
  }
};

// 切换语言并保存偏好
export const changeLanguage = async (lang: string) => {
  await i18n.changeLanguage(lang);
  localStorage.setItem('i18nextLng', lang);
};

export default i18n;