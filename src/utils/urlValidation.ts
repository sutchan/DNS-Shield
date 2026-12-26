// src/utils/urlValidation.ts v3.23.36
// URL 校验纯函数（从 useUrlManager 抽出，保持 hooks 主文件 ≤200 行）：
// 统一同源相对路径 + https host 白名单判定，并区分「语法/协议非法」与
// 「host 不在允许列表」两类错误，供 hooks 与表单常驻错误共用。
import { ALLOWED_FETCH_HOSTS } from '../config/fetchHosts';
import { isAllowedFetchUrl, isSameOriginPath } from './fetchGuards';

export type UrlErrorCode = 'urlEnter' | 'invalidUrl' | 'urlHostNotAllowed' | null;

/** 客户端可请求的 URL：同源相对路径（内置 /domains.txt）或 https host 白名单 */
export const isAllowedClientUrl = (url: string): boolean =>
  isSameOriginPath(url) || isAllowedFetchUrl(url, ALLOWED_FETCH_HOSTS);

/** URL 语法/协议是否合法：同源路径或 http(s) 绝对地址 */
export const hasValidUrlSyntax = (url: string): boolean => {
  if (isSameOriginPath(url)) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

/** 校验单个输入并归类错误码（通过返回 null） */
export const classifyUrlError = (url: string): UrlErrorCode => {
  if (!url) return 'urlEnter';
  if (!hasValidUrlSyntax(url)) return 'invalidUrl';
  return isAllowedClientUrl(url) ? null : 'urlHostNotAllowed';
};

/** 批量 URL 全部被拒时的归类：存在「语法合法但 host 不允许」则为 host 拒绝 */
export const classifyBatchUrlError = (urls: string[]): 'urlHostNotAllowed' | 'invalidUrl' =>
  urls.some((url) => hasValidUrlSyntax(url) && !isAllowedClientUrl(url))
    ? 'urlHostNotAllowed'
    : 'invalidUrl';
