// 分页参数接口
export interface PaginationParams {
  page: number;
  per_page: number;
  album_id?: string;
}

// 分页响应接口
export interface PaginatedResponse {
  data: string[];
  total: number;
  page: number;
  per_page: number;
  has_more: boolean;
}

// 图片记录接口
export interface ImageRecord {
  id: string;
  file_path: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  width?: number;
  height?: number;
  created_at: string;
  updated_at: string;
  thumbnail_data?: string;
  full_data?: string;
  album_id?: string;
}

// 通知接口
export interface NotificationState {
  show: boolean;
  message: string;
}

// 搜索结果接口
export interface SearchResultItem {
  img: string;
  [key: string]: any; // 允许其他属性
}