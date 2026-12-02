'use client';

import { useMemo } from 'react';
import { ExternalIcon, TagIcon } from '@/components/Icons';
import type { JetsoItem } from '@/lib/types';

const DATE_FORMAT = new Intl.DateTimeFormat('zh-HK', {
  timeZone: 'Asia/Hong_Kong',
  month: 'long',
  day: 'numeric',
});

function jetsoDate(value: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return DATE_FORMAT.format(date);
}

export function JetsoPanel({ items }: { items: JetsoItem[] }) {
  const sorted = useMemo(
    () =>
      [...items].sort((a, b) => {
        const timeA = new Date(a.pubDate).getTime() || 0;
        const timeB = new Date(b.pubDate).getTime() || 0;
        return timeB - timeA;
      }),
    [items]
  );

  return (
    <section aria-labelledby="jetso-title" className="animate-fade-up">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="jetso-title" className="text-[19px] font-semibold tracking-tight text-ink md:text-[22px]">
            優惠情報
          </h2>
          <p className="mt-1 text-[12.5px] text-muted">
            Jetso Club 最新超市／生活著數，同格價一齊睇最實際
          </p>
        </div>
        <a
          href="https://www.jetsoclub.com/"
          target="_blank"
          rel="noreferrer noopener"
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3.5 py-1.5 text-[12px] font-medium text-forest-700 transition hover:border-forest-300 hover:bg-forest-50"
        >
          Jetso Club
          <ExternalIcon className="h-3.5 w-3.5" />
        </a>
      </div>

      {sorted.length === 0 ? (
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-white/70 px-6 py-14 text-center">
          <div className="text-3xl">🎁</div>
          <p className="mt-3 text-[14px] font-semibold text-ink">暫時未有新優惠</p>
          <p className="mt-1 text-[12.5px] text-muted">每日 08:00、12:00、18:00 自動更新。</p>
        </div>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3" data-testid="jetso-list">
          {sorted.map((item, index) => (
            <li key={`${item.link}-${index}`}>
              <a
                href={item.link}
                target="_blank"
                rel="noreferrer noopener"
                className="group flex h-full flex-col rounded-2xl border border-line bg-white p-4 shadow-card transition hover:-translate-y-0.5 hover:border-forest-200 hover:shadow-lift"
              >
                <div className="flex items-center gap-2 text-[10.5px] text-muted">
                  <span className="inline-flex items-center gap-1 rounded-full bg-forest-50 px-2 py-0.5 font-medium text-forest-700">
                    <TagIcon className="h-3 w-3" />
                    著數
                  </span>
                  {jetsoDate(item.pubDate) && <span>{jetsoDate(item.pubDate)}</span>}
                </div>
                <h3 className="mt-2 flex-1 text-[13.5px] font-semibold leading-snug text-ink group-hover:text-forest-800">
                  {item.title}
                </h3>
                {item.content && (
                  <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                    {item.content}
                  </p>
                )}
                <div className="mt-3 flex items-center gap-1 text-[11.5px] font-medium text-forest-700">
                  睇詳情
                  <ExternalIcon className="h-3 w-3" />
                </div>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
