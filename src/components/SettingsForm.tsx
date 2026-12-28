// src/components/SettingsForm.tsx v3.23.47
// 设置面板内部的表单内容（参数区 / 界面控制带 / 生成选项 / 输出格式开关）。
// v3.23.47：参数区抽至 SettingsProjectFields，语言与外观合并为桌面同行控制带，
// 选项与格式矩阵改用「控制台配置单」浅色托盘与状态点表达，降低蓝色块密度。
'use client';
import * as React from 'react';
import { Sun, Moon } from 'lucide-react';
import { Checkbox } from './ui/Checkbox';
import SettingsProjectFields from './SettingsProjectFields';
import SettingsLanguage from './SettingsLanguage';
import SettingsFormatToggles from './SettingsFormatToggles';
import { Language, Settings as SettingsType } from '../types';
import type { Translation } from '../types/translation';

interface SettingsFormProps {
  settings: SettingsType;
  setSettings: React.Dispatch<React.SetStateAction<SettingsType>>;
  t: Translation;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  currentLang: string;
  supportedLanguages: Language[];
  switchLang: (lang: string) => void;
}

const SettingsForm: React.FC<SettingsFormProps> = ({
  settings, setSettings, t, theme, toggleTheme, currentLang, supportedLanguages, switchLang,
}) => {
  return (
    <div className="settings-inner" id="settings-inner">
      <SettingsProjectFields settings={settings} setSettings={setSettings} t={t} />

      {/* 界面控制带：桌面语言与外观同行对齐，移动端纵向堆叠（分组 id 与 e2e 首屏断言保持不变） */}
      <div className="settings-ui-bar" id="settings-ui-bar">
        <SettingsLanguage
          currentLang={currentLang}
          supportedLanguages={supportedLanguages}
          switchLang={switchLang}
          t={t}
        />

        <div className="settings-group" id="settings-group-appearance">
          <h3 className="settings-group-title" id="settings-group-appearance-title">{t.appearanceGroup}</h3>
          <div className="theme-segment" id="settings-theme-segment" role="group" aria-label={t.darkTheme}>
            <button
              type="button"
              className={`theme-seg-btn ${theme === 'light' ? 'active' : ''}`}
              onClick={() => theme !== 'light' && toggleTheme()}
              aria-pressed={theme === 'light'}
              id="theme-seg-light"
            >
              <Sun className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              <span>{t.themeLight}</span>
            </button>
            <button
              type="button"
              className={`theme-seg-btn ${theme === 'dark' ? 'active' : ''}`}
              onClick={() => theme !== 'dark' && toggleTheme()}
              aria-pressed={theme === 'dark'}
              id="theme-seg-dark"
            >
              <Moon className="h-4 w-4" strokeWidth={1.8} aria-hidden="true" />
              <span>{t.themeDark}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 生成选项：浅色托盘内的 2 列 checkbox 矩阵，末项跨列 */}
      <div className="settings-group settings-tray" id="settings-group-options">
        <div className="opt-grid" id="settings-options-grid">
          <label className="opt-card" id="settings-option-addheader">
            <Checkbox
              id="add-header"
              checked={settings.addHeader}
              onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, addHeader: checked === true }))}
            />
            <span className="opt-card-label">{t.headerComment}</span>
          </label>
          <label className="opt-card" id="settings-option-blockipv6">
            <Checkbox
              id="block-ipv6"
              checked={settings.blockIPv6}
              onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, blockIPv6: checked === true }))}
            />
            <span className="opt-card-label">{t.blockIPv6}</span>
          </label>
          <label className="opt-card" id="settings-option-dedup">
            <Checkbox
              id="dedup-domains"
              checked={settings.dedupDomains}
              onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, dedupDomains: checked === true }))}
            />
            <span className="opt-card-label">{t.dedup}</span>
          </label>
          <label className="opt-card" id="settings-option-removewildcard">
            <Checkbox
              id="remove-wildcard"
              checked={settings.removeWildcard}
              onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, removeWildcard: checked === true }))}
            />
            <span className="opt-card-label">{t.removeWildcard}</span>
          </label>
          <label className="opt-card opt-card-wide" id="settings-option-adguard-include-whitelist">
            <Checkbox
              id="adguard-include-whitelist"
              checked={settings.adguardIncludeWhitelist}
              onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, adguardIncludeWhitelist: checked === true }))}
            />
            <span className="opt-card-label">{t.adguardIncludeWhitelist}</span>
          </label>
        </div>
      </div>

      {/* 输出规则类型：总开关 + 12 格格式信号矩阵 */}
      <div className="settings-group" id="settings-group-outtypes">
        <h3 className="settings-group-title" id="settings-group-outtypes-title">{t.fmtGroup}</h3>
        <label className="opt-card opt-card-inline" id="settings-option-show-all-formats">
          <Checkbox
            id="show-all-formats"
            checked={settings.showAllFormats}
            onCheckedChange={(checked) => setSettings((prev) => ({ ...prev, showAllFormats: checked === true }))}
          />
          <span className="opt-card-label">{t.showAllFormats}</span>
        </label>
        <SettingsFormatToggles visibleFormats={settings.visibleFormats} setSettings={setSettings} t={t} />
      </div>

    </div>
  );
};

export default SettingsForm;
