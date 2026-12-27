// e2e/ui-regression.spec.ts v3.23.37
// UI 审计回归断言（v3.23.36 建立，v3.23.37 补页脚同排）：把首屏布局、移动端触控尺寸、设置弹窗可见性、
// 统计口径、加载骨架占位与页脚「左链接右版本」同排固化为可执行门禁，防止后续样式调整回退。
import { test, expect, type Page } from '@playwright/test';

type Viewport = { width: number; height: number };
const DESKTOP: Viewport = { width: 1440, height: 900 };
const MOBILE: Viewport = { width: 390, height: 844 };

async function openHome(page: Page, viewport: Viewport): Promise<void> {
  await page.setViewportSize(viewport);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('#main-content').waitFor({ state: 'visible' });
  // 等待远端数据加载完成（#stats-bar aria-busy=false），避免测到骨架态尺寸
  await page.waitForFunction(
    () => document.querySelector('#stats-bar')?.getAttribute('aria-busy') === 'false',
    undefined,
    { timeout: 15000 }
  );
  await page.waitForLoadState('load');
}

test.describe('UI 回归 · 桌面 1440×900', () => {
  test('主操作「生成规则」位于首屏内', async ({ page }) => {
    await openHome(page, DESKTOP);
    const box = await page.locator('#parse-btn').boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(DESKTOP.height);
  });

  test('设置弹窗打开即可见语言与外观分组，无需滚动', async ({ page }) => {
    await openHome(page, DESKTOP);
    await page.locator('#settings-btn').click();
    await expect(page.locator('#settings-panel')).toBeVisible();
    const scrollTop = await page.locator('#settings-scroll-body').evaluate((el) => el.scrollTop);
    expect(scrollTop).toBe(0);
    for (const id of ['#settings-group-language', '#settings-group-appearance']) {
      const box = await page.locator(id).boundingBox();
      expect(box, `${id} 应可见`).not.toBeNull();
      if (!box) continue;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(DESKTOP.height);
    }
  });

  test('统计口径一致：域名合计 = 黑名单 + 白名单 + 改道，附拆分说明', async ({ page }) => {
    await openHome(page, DESKTOP);
    const nums = await page.evaluate(() => {
      const read = (id: string) => Number(document.getElementById(id)?.textContent || 'NaN');
      return {
        blacklist: read('stat-domains'),
        whitelist: read('stat-whitelist'),
        customDns: read('stat-custom-dns'),
      };
    });
    const totalText = await page.locator('#preview-stat-domains .preview-stat-value').textContent();
    const title = await page.locator('#preview-stat-domains').getAttribute('title');
    expect(Number(totalText)).toBe(nums.blacklist + nums.whitelist + nums.customDns);
    expect(title ?? '').toContain(`${nums.blacklist}`);
    expect(title ?? '').toContain(`${nums.whitelist}`);
    expect(title ?? '').toContain(`${nums.customDns}`);
    await expect(page.locator('#preview-stat-domains .preview-stat-label')).toHaveText('域名合计');
  });

  test('左右编辑框对称：同顶同底同宽、面板内边距镜像、标题同行', async ({ page }) => {
    for (const viewport of [DESKTOP, { width: 1080, height: 720 }]) {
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

  test('页脚版本号与导航链接同排：左链接右版本', async ({ page }) => {
    await openHome(page, DESKTOP);
    const m = await page.evaluate(() => {
      const box = (id: string) => {
        const r = document.getElementById(id)!.getBoundingClientRect();
        return { left: r.left, right: r.right, cy: r.top + r.height / 2 };
      };
      return {
        help: box('footer-group-help'),
        project: box('footer-group-project'),
        version: box('version-display'),
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(Math.abs(m.version.cy - m.help.cy)).toBeLessThanOrEqual(4);
    expect(Math.abs(m.version.cy - m.project.cy)).toBeLessThanOrEqual(4);
    expect(m.version.left).toBeGreaterThan(m.project.right);
    expect(m.scrollWidth).toBeLessThanOrEqual(DESKTOP.width);
  });
});

test.describe('UI 回归 · 移动端 390×844', () => {
  test('首屏 Hero 与统计条：紧凑高度、3 列网格且无横向溢出', async ({ page }) => {
    await openHome(page, MOBILE);
    const metrics = await page.evaluate(() => {
      const hero = document.getElementById('hero')!.getBoundingClientRect();
      const stats = document.getElementById('stats-bar')!;
      const s = getComputedStyle(stats);
      return {
        heroHeight: hero.height,
        display: s.display,
        cols: s.gridTemplateColumns.split(' ').length,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(metrics.heroHeight).toBeLessThanOrEqual(360);
    expect(metrics.display).toBe('grid');
    expect(metrics.cols).toBe(3);
    expect(metrics.scrollWidth).toBeLessThanOrEqual(MOBILE.width);
  });

  test('可见按钮/链接/选择控件触控目标不小于 44×44', async ({ page }) => {
    await openHome(page, MOBILE);
    const undersized = await page.evaluate(() => {
      const nodes = Array.from(
        document.querySelectorAll<HTMLElement>('button, a[href], select, [role="button"]')
      );
      const problems: Array<{ id: string; text: string; w: number; h: number }> = [];
      for (const el of nodes) {
        if (el.closest('.sr-only') || el.classList.contains('sr-only')) continue;
        if (el.closest('[hidden]') || el.closest('noscript')) continue;
        const style = getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') continue;
        const rect = el.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) continue;
        if (rect.height < 43.5 || rect.width < 43.5) {
          problems.push({
            id: el.id || el.className || el.tagName,
            text: (el.textContent || '').trim().slice(0, 16),
            w: Math.round(rect.width * 10) / 10,
            h: Math.round(rect.height * 10) / 10,
          });
        }
      }
      return problems;
    });
    expect(undersized).toEqual([]);
  });

  test('设置弹窗打开即可见语言与外观分组，关闭按钮 44×44', async ({ page }) => {
    await openHome(page, MOBILE);
    await page.locator('#settings-btn').click();
    await expect(page.locator('#settings-panel')).toBeVisible();
    const closeBox = await page.locator('#settings-close-btn').boundingBox();
    expect(closeBox).not.toBeNull();
    if (closeBox) {
      expect(closeBox.width).toBeGreaterThanOrEqual(44);
      expect(closeBox.height).toBeGreaterThanOrEqual(44);
    }
    for (const id of ['#settings-group-language', '#settings-group-appearance']) {
      const box = await page.locator(id).boundingBox();
      expect(box, `${id} 应可见`).not.toBeNull();
      if (!box) continue;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(MOBILE.height);
    }
  });

  test('加载态使用骨架占位且布局稳定（数据返回后移除）', async ({ page }) => {
    let hitResolve: () => void = () => {};
    const delayHit = new Promise<void>((resolve) => {
      hitResolve = resolve;
    });
    await page.route('**/domains.txt', async (route) => {
      hitResolve();
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.continue();
    });
    await page.setViewportSize(MOBILE);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('#main-content').waitFor({ state: 'visible' });
    await delayHit;
    await expect(page.locator('#stats-bar')).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('#stats-bar .stat-skeleton').first()).toBeVisible();
    await expect(page.locator('#preview-stats')).toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('#output-preview-skeleton')).toBeVisible();
    await expect(page.locator('#preview-stats')).toHaveAttribute('aria-busy', 'false', { timeout: 15000 });
    await expect(page.locator('#output-preview-skeleton')).toHaveCount(0);
    await page.unroute('**/domains.txt');
  });

  test('页脚窄屏：版本号换行居中且无横向溢出', async ({ page }) => {
    await openHome(page, MOBILE);
    const m = await page.evaluate(() => {
      const box = (id: string) => document.getElementById(id)!.getBoundingClientRect();
      const v = box('version-display');
      const group = box('footer-group-project');
      return {
        left: v.left,
        right: v.right,
        top: v.top,
        groupBottom: group.bottom,
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    expect(m.scrollWidth).toBeLessThanOrEqual(MOBILE.width);
    expect(m.left).toBeGreaterThanOrEqual(0);
    expect(m.right).toBeLessThanOrEqual(MOBILE.width);
    expect(m.top).toBeGreaterThanOrEqual(m.groupBottom - 1);
  });
});
