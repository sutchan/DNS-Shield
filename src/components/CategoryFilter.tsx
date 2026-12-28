// src/components/CategoryFilter.tsx v3.23.48
// 域名分类筛选：按上游来源（真实命中关系）多选过滤域名列表。
// 索引不可用时整个控件不渲染，避免呈现无效交互。
// v3.23.48：默认收敛零计数芯片（只展示命中数 >0 或已选中的来源），「清空」改为文字操作移出芯片流。

import type { FC } from 'react';
import {
  CATEGORY_DEFINITIONS,
  countByCategory,
  type CategoryIndex,
  type CategoryKey
} from '../utils/domainCategory';
import { useT } from '../context/AppContext';

interface CategoryFilterProps {
  index: CategoryIndex;
  selected: ReadonlySet<CategoryKey>;
  onToggle: (key: CategoryKey) => void;
  onClear: () => void;
  clearLabel: string;
}

export const CategoryFilter: FC<CategoryFilterProps> = ({
  index,
  selected,
  onToggle,
  onClear,
  clearLabel
}) => {
  const t = useT();
  const counts = countByCategory(index);
  const labels = (t as unknown as { category?: Record<string, string> }).category;
  // 零计数来源无域名可筛，默认不占位；已选中的零计数来源保留芯片以便取消选中
  const visibleDefs = CATEGORY_DEFINITIONS.filter(
    (def) => (counts[def.key] ?? 0) > 0 || selected.has(def.key)
  );

  return (
    <div
      className="category-filter"
      id="category-filter"
      role="group"
      aria-label={t.categoryFilterHint}
      aria-describedby="category-filter-hint"
    >
      <p className="category-hint" id="category-filter-hint">{t.categoryFilterHint}</p>
      {visibleDefs.map((def) => {
        const active = selected.has(def.key);
        const label = labels?.[def.key] ?? def.key;
        const count = counts[def.key] ?? 0;
        return (
          <button
            key={def.key}
            type="button"
            id={`category-${def.key}-btn`}
            className={`category-chip${active ? ' active' : ''}`}
            aria-pressed={active}
            onClick={() => onToggle(def.key)}
          >
            <span>{label}</span>
            <span className="category-chip-count">{count}</span>
          </button>
        );
      })}
      {selected.size > 0 && (
        <button
          type="button"
          id="category-clear-btn"
          className="category-clear-btn"
          onClick={onClear}
        >
          {clearLabel}
        </button>
      )}
    </div>
  );
};
