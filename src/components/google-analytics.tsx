'use client';

// src/components/google-analytics.tsx v3.23.36
// Google Analytics 4（GA4）接线：衡量 ID 取自构建期环境变量 NEXT_PUBLIC_GA_MEASUREMENT_ID。
// 未配置 / 格式不合法 / 非生产环境时不渲染任何脚本，避免污染统计与本地噪声。
// v3.23.36：/gtag/js 加载失败（如 503）时 onError 静默降级，卸载脚本并跳过 gtag 初始化。
import Script from 'next/script';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

const GA_MEASUREMENT_ID = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const GA_ID_PATTERN = /^G-[A-Z0-9-]+$/;

/** 脚本注入与路由级 page_view：测量 ID 有效时才挂载（独立导出便于单测加载失败降级） */
export function AnalyticsScripts({ measurementId }: { measurementId: string }) {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  // 外部统计脚本加载失败后卸载注入脚本，避免后续路由切换继续调用 gtag
  const [scriptFailed, setScriptFailed] = useState(false);

  useEffect(() => {
    if (scriptFailed) return;
    if (!pathname) return;
    if (lastPath.current === null) {
      lastPath.current = pathname;
      return;
    }
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.('event', 'page_view', {
      page_path: pathname,
    });
  }, [pathname, scriptFailed]);

  if (scriptFailed) return null;

  return (
    <>
      <Script
        id="ga4-src"
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
        onError={() => setScriptFailed(true)}
      />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', '${measurementId}', { anonymize_ip: true });`}
      </Script>
    </>
  );
}

export default function GoogleAnalytics() {
  if (process.env.NODE_ENV !== 'production') return null;
  if (!GA_MEASUREMENT_ID || !GA_ID_PATTERN.test(GA_MEASUREMENT_ID)) return null;
  return <AnalyticsScripts measurementId={GA_MEASUREMENT_ID} />;
}
