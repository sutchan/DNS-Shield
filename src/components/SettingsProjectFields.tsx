// src/components/SettingsProjectFields.tsx v3.23.47
// 设置弹窗参数区：项目名 / 版本号 / IPv4 / IPv6 四项生成参数；技术数值统一等宽排版。
'use client';
import * as React from 'react';
import { Input } from './ui/Input';
import { Label } from './ui/Label';
import { Settings as SettingsType } from '../types';
import type { Translation } from '../types/translation';

interface SettingsProjectFieldsProps {
  settings: SettingsType;
  setSettings: React.Dispatch<React.SetStateAction<SettingsType>>;
  t: Translation;
}

const SettingsProjectFields: React.FC<SettingsProjectFieldsProps> = ({ settings, setSettings, t }) => (
  <div className="settings-group" id="settings-group-project">
    <div className="settings-fields-tray" id="settings-fields-grid">
      <div className="settings-field" id="settings-field-project">
        <Label htmlFor="project-name-input" className="settings-field-label">{t.projectName}</Label>
        <Input
          id="project-name-input"
          name="projectName"
          value={settings.projectName}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSettings((prev) => ({ ...prev, projectName: e.target.value }))}
        />
      </div>
      <div className="settings-field" id="settings-field-version">
        <Label htmlFor="version-input" className="settings-field-label">{t.version}</Label>
        <Input
          className="font-mono"
          id="version-input"
          name="version"
          value={settings.version}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSettings((prev) => ({ ...prev, version: e.target.value }))}
        />
      </div>
      <div className="settings-field" id="settings-field-ipv4">
        <Label htmlFor="ipv4-input" className="settings-field-label">{t.ipV4}</Label>
        <Input
          className="font-mono"
          id="ipv4-input"
          name="ipv4"
          value={settings.ipv4}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSettings((prev) => ({ ...prev, ipv4: e.target.value }))}
        />
      </div>
      <div className="settings-field" id="settings-field-ipv6">
        <Label htmlFor="ipv6-input" className="settings-field-label">{t.ipV6}</Label>
        <Input
          className="font-mono"
          id="ipv6-input"
          name="ipv6"
          value={settings.ipv6}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setSettings((prev) => ({ ...prev, ipv6: e.target.value }))}
        />
      </div>
    </div>
  </div>
);

export default SettingsProjectFields;
