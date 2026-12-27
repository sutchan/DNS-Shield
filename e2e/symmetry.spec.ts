// e2e/symmetry.spec.ts v3.23.42
// 左右工作台编辑框对称回归（v3.23.41 修复，v3.23.42 自 ui-regression.spec.ts 拆出以控制单文件 ≤200 行）。
// 桌面双栏下 #editor-container 与 #output-preview-area 必须同顶同底同高同宽、面板内边距镜像、两侧标题同行。
import { test, expect, type Page } from '@playwright/test';

type Viewport = { width: number; height: number };
const VIEWPORTS: Viewport[] = [
  { width: 1440, height: 900 },
  { width: 1080, height: 720 },
];

async function openHome(page: Page, viewport: Viewport): Promise<void> {
  await page.setViewportSize(viewport);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('#main-content').waitFor({ state: 'visible' });
  await page.waitForFunction(
    () => document.querySelector('#stats-bar')?.getAttribute('aria-busy') === 'false',
    undefined,
    { timeout: 15000 }
  );
  await page.waitForLoadState('load');
}

test('桌面双栏左右编辑框对称：同顶同底同宽、内边距镜像、标题同行', async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await openHome(page, viewport);
    const m = await page.evaluate(() => {
      const r = (sel: string) => document.querySelector(sel)!.getBoundingClientRect();
      const ip = r('#input-panel');
      const op = r('#output-panel');
      const ie = r('#editor-container');
      const oe = r('#output-preview-area');
      const ih = r('#input-section-header');
      const oh = r('#output-header');
      return {
        ieTop: ie.top,
        oeTop: oe.top,
        ieBottom: ie.bottom,
        oeBottom: oe.bottom,
        ieW: ie.width,
        oeW: oe.width,
        ieH: ie.height,
        oeH: oe.height,
        leftInset: ie.left - ip.left,
        rightInset: op.right - oe.right,
        ihTop: ih.top,
        ohTop: oh.top,
        scrollW: document.documentElement.scrollWidth,
      };
    });
    expect(Math.abs(m.ieTop - m.oeTop), `${viewport.width} 编辑框顶对齐`).toBeLessThanOrEqual(1);
    expect(Math.abs(m.ieBottom - m.oeBottom), `${viewport.width} 编辑框底对齐`).toBeLessThanOrEqual(1);
    expect(Math.abs(m.ieW - m.oeW), `${viewport.width} 编辑框等宽`).toBeLessThanOrEqual(1);
    expect(Math.abs(m.ieH - m.oeH), `${viewport.width} 编辑框等高`).toBeLessThanOrEqual(1);
    expect(Math.abs(m.leftInset - m.rightInset), `${viewport.width} 面板内边距镜像`).toBeLessThanOrEqual(1);
    expect(Math.abs(m.ihTop - m.ohTop), `${viewport.width} 两侧标题同行`).toBeLessThanOrEqual(1);
    expect(m.scrollW).toBeLessThanOrEqual(viewport.width);
  }
});
