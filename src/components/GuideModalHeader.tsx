// src/components/GuideModalHeader.tsx v3.23.46
// 弹窗头部公共组件：图标 + 标题 + 关闭按钮；语义化 id 由前缀派生，保持各弹窗原有 id 不变。
'use client';
import * as React from 'react';
import { X, type LucideIcon } from 'lucide-react';
import { useT } from '../context/AppContext';
import { Button } from './ui/Button';

interface GuideModalHeaderProps {
  /** id 前缀，派生 `${idPrefix}-header` / `-title-row` / `-modal-title` / `-close-btn` */
  idPrefix: string;
  title: string;
  icon: LucideIcon;
  onClose: () => void;
  closeBtnRef: React.RefObject<HTMLButtonElement | null>;
}

export const GuideModalHeader: React.FC<GuideModalHeaderProps> = ({
  idPrefix,
  title,
  icon: Icon,
  onClose,
  closeBtnRef,
}) => {
  const t = useT();

  return (
    <div className="guide-modal-header" id={`${idPrefix}-header`}>
      <div className="flex items-center gap-2" id={`${idPrefix}-title-row`}>
        <Icon className="w-5 h-5 text-primary" aria-hidden="true" />
        <h2 className="guide-modal-title text-lg font-semibold" id={`${idPrefix}-modal-title`}>
          {title}
        </h2>
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        onClick={onClose}
        className="guide-modal-close"
        id={`${idPrefix}-close-btn`}
        aria-label={t.close}
        title={t.close}
        ref={closeBtnRef}
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </Button>
    </div>
  );
};
