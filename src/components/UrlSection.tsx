// src/components/UrlSection.tsx v3.23.36
// URL 导入区域组件 —— 从 InputPanel 拆分
// DOM id 统一为 kebab-case 语义命名（url-input / url-list）。
// v3.20.1：折叠时给容器加 inert，阻止 Tab 进入不可见控件（诊断 P1-8 幽灵焦点）。
// v3.20.2：React 18 运行时不把 inert 当布尔属性（类型仅存在于 experimental.d.ts），
// 传 true 触发 "Received `true` for a non-boolean attribute" 警告；改传空字符串
// （HTML 语义等价、React 18/19 均正确渲染为 inert=""），并用局部类型声明保持 tsc 通过。
// v3.23.0：升级 React 19 后 HTMLAttributes 已正式声明 `inert?: boolean`，运行时也不再
// 告警；本地 InertDivProps 垫片与空字符串写法一并移除，直接传布尔值。
// v3.23.35：URL 校验错误在输入框下方常驻显示并关联 aria-invalid / aria-errormessage，
// 帮助文案改为可见；区分「格式无效」与「host 不在允许列表」。
'use client';
import * as React from 'react';
import { X, Link, ExternalLink } from 'lucide-react';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Badge } from './ui/Badge';
import { Translation } from '../types';
import type { UrlErrorCode } from '../utils/urlValidation';
import { useT } from '../context/AppContext';

interface UrlSectionProps {
  isCollapsed: boolean;
  urls: string[];
  urlInput: string;
  setUrlInput: (value: string) => void;
  urlErrorCode: UrlErrorCode;
  clearUrlError: () => void;
  fetchFromUrl: () => void;
  addUrl: () => void;
  sortUrls: () => void;
  fetchAllUrls: () => void;
  setUrls: (urls: string[]) => void;
  isLoading: boolean;
}

const PRESETS = ['builtin', 'adguard', 'easylist', 'neohosts'] as const;

// 预设标识符到翻译键的映射（config 用 'builtin'，Translation 接口用 'builtinAd'）
const PRESET_LABEL_KEY: Record<typeof PRESETS[number], keyof Translation> = {
  builtin: 'builtinAd',
  adguard: 'adguard',
  easylist: 'easylist',
  neohosts: 'neohosts',
};

interface PresetTagsProps {
  activePreset: string;
  loadPreset: (preset: string) => void;
}

export const PresetTags: React.FC<PresetTagsProps> = ({
  activePreset,
  loadPreset,
}) => {
  const t = useT();
  return (
    <div className="preset-section" id="preset-section">
      <div className="preset-tags" role="group" aria-label={t.presetLabel} id="preset-tags">
        {PRESETS.map((preset) => (
          <Badge
            key={preset}
            id={`preset-tag-${preset}`}
            variant={activePreset === preset ? 'default' : 'outline'}
            className="preset-tag cursor-pointer"
            onClick={() => loadPreset(preset)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') loadPreset(preset); }}
            aria-pressed={activePreset === preset}
          >
            {t[PRESET_LABEL_KEY[preset]] as string}
          </Badge>
        ))}
      </div>
    </div>
  );
};

const UrlSection: React.FC<UrlSectionProps> = ({
  isCollapsed,
  urls,
  urlInput,
  setUrlInput,
  urlErrorCode,
  clearUrlError,
  fetchFromUrl,
  addUrl,
  sortUrls,
  fetchAllUrls,
  setUrls,
  isLoading,
}) => {
  const t = useT();
  // React 19：inert 为正式布尔属性，true 生效、false 时 React 自动不渲染该属性。
  return (
    <div
      inert={isCollapsed}
      className={`url-section ${isCollapsed ? 'collapsed' : ''}`}
      id="url-section"
      aria-hidden={isCollapsed}
    >
      <div
        className={`loading-bar ${isLoading ? 'active' : ''}`}
        id="url-loading"
        role="progressbar"
        aria-hidden={!isLoading}
      >
        <div className="loading-bar-fill" id="url-loading-fill" />
      </div>
      <div className="url-input-row" id="url-input-row">
        <label htmlFor="url-input" className="sr-only">{t.urlPlaceholder}</label>
        <Input
          type="text"
          id="url-input"
          value={urlInput}
          onChange={(e) => {
            setUrlInput(e.target.value);
            if (urlErrorCode) clearUrlError();
          }}
          placeholder={t.urlPlaceholder}
          aria-invalid={Boolean(urlErrorCode) || undefined}
          aria-errormessage={urlErrorCode ? 'url-error' : undefined}
          aria-describedby={urlErrorCode ? 'url-help url-error' : 'url-help'}
          className="url-input"
        />
        <Button type="button" variant="default" size="sm" onClick={fetchFromUrl} id="fetch-url-btn" aria-describedby="url-help">
          <ExternalLink className="h-3.5 w-3.5 mr-1" strokeWidth={1.8} aria-hidden="true" />
          {t.fetchBtn}
        </Button>
      </div>
      <p id="url-help" className="url-help">{t.urlHelp}</p>
      {urlErrorCode && (
        <p className="url-error" id="url-error" role="alert">
          {urlErrorCode === 'urlHostNotAllowed'
            ? t.urlHostNotAllowed
            : urlErrorCode === 'urlEnter'
              ? t.toast.urlEnter
              : t.toast.invalidUrl}
        </p>
      )}

      {/* URL 操作按钮 */}
      <div className="url-actions" id="url-actions" role="group" aria-label={t.urlActionsAria}>
        <Button type="button" variant="outline" size="sm" onClick={addUrl} id="add-url-btn">{t.addUrl}</Button>
        <Button type="button" variant="outline" size="sm" onClick={sortUrls} id="sort-urls-btn">{t.sortUrlBtn}</Button>
        <Button type="button" variant="outline" size="sm" onClick={fetchAllUrls} id="fetch-all-urls-btn">{t.fetchAllUrls}</Button>
      </div>

      {/* URL 列表 */}
      <div className="url-list" id="url-list" role="list" aria-label={t.urlListAria}>
        {urls.length > 0 && urls.map((url: string, index: number) => (
            <div key={`${url}:${index}`} className="url-item" id={`url-item-${index}`} role="listitem">
              <Link className="url-item-icon h-3.5 w-3.5 text-muted-foreground" strokeWidth={1.8} aria-hidden="true" />
              <span className="url-item-text">{url}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="url-remove-btn"
                id={`url-remove-btn-${index}`}
                onClick={() => setUrls(urls.filter((_: string, i: number) => i !== index))}
                aria-label={t.removeUrlAria.replace('{url}', url)}
                title={t.removeUrlAria.replace('{url}', url)}
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.8} aria-hidden="true" />
              </Button>
            </div>
          ))}
      </div>
    </div>
  );
};

export default UrlSection;
