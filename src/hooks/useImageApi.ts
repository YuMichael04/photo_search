import { useCallback } from "react";
import { invoke } from "@tauri-apps/api/core";
import { PaginationParams, PaginatedResponse, SearchResultItem } from "../types/appTypes";
import { AppConfig } from "../config/appConfig";

export const useImageApi = () => {
  const getImagesPaginated = useCallback(async (params: PaginationParams): Promise<PaginatedResponse> => {
    try {
      const response: PaginatedResponse = await invoke('get_images_paginated', { params });
      return response;
    } catch (error) {
      throw new Error(`获取图片失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  const scanDirectories = useCallback(async (directories: string[]): Promise<number> => {
    try {
      const count: number = await invoke('scan_directories', { directories });
      return count;
    } catch (error) {
      throw new Error(`扫描目录失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  const clearPathImages = useCallback(async (path: string): Promise<void> => {
    try {
      await invoke('clear_path_images', { path });
    } catch (error) {
      throw new Error(`清理图片失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  const initDatabase = useCallback(async (): Promise<void> => {
    try {
      await invoke('init_database');
    } catch (error) {
      throw new Error(`初始化数据库失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  const hasDirectoriesSet = useCallback(async (): Promise<boolean> => {
    try {
      const result: boolean = await invoke('has_directories_set');
      return result;
    } catch (error) {
      throw new Error(`检查目录设置失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  const searchImages = useCallback(async (query: string): Promise<SearchResultItem[]> => {
    try {
      const result: SearchResultItem[] = await invoke('search', {query: query});
      // const formData = new URLSearchParams();
      // formData.append('keywords', query);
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

      // const result: SearchResultItem[] = await resp.json();
      return result;
    } catch (error) {
      throw new Error(`搜索相册失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  const getDirSettings = useCallback(async (): Promise<string[]> => {
    try {
      const result: string[] = await invoke('get_album_dirs');
      return result;
    } catch (error) {
      throw new Error(`获取目录设置失败: ${error instanceof Error ? error.message : '未知错误'}`);
    }
  }, []);

  return {
    getImagesPaginated,
    scanDirectories,
    clearPathImages,
    initDatabase,
    hasDirectoriesSet,
    searchImages,
    getDirSettings,
  };
};