export type TabKey = 'compare' | 'spread' | 'drops' | 'jetso';

export const TABS: { key: TabKey; label: string; short: string }[] = [
  { key: 'compare', label: '價格比較', short: '格價' },
  { key: 'spread', label: '差價榜', short: '差價' },
  { key: 'drops', label: '今日跌價', short: '跌價' },
  { key: 'jetso', label: '優惠情報', short: '優惠' },
];
