export interface StoreMeta {
  code: string;
  name: string;
  en: string;
  short: string;
  color: string;
  soft: string;
}

export const STORES: Record<string, StoreMeta> = {
  PARKNSHOP: {
    code: 'PARKNSHOP',
    name: '百佳',
    en: 'PARKnSHOP',
    short: '百佳',
    color: '#14508F',
    soft: '#E7EEF8',
  },
  WELLCOME: {
    code: 'WELLCOME',
    name: '惠康',
    en: 'Wellcome',
    short: '惠康',
    color: '#C8202A',
    soft: '#FBE9EA',
  },
  JASONS: {
    code: 'JASONS',
    name: 'Market Place',
    en: 'Market Place',
    short: 'Market Place',
    color: '#5B3E96',
    soft: '#EFEAF9',
  },
  AEON: {
    code: 'AEON',
    name: 'AEON',
    en: 'AEON',
    short: 'AEON',
    color: '#A3227F',
    soft: '#F9E9F4',
  },
  DCHFOOD: {
    code: 'DCHFOOD',
    name: '大昌食品',
    en: 'DCH Food Mart',
    short: '大昌',
    color: '#A85B0B',
    soft: '#FBF0DE',
  },
  LUNGFUNG: {
    code: 'LUNGFUNG',
    name: '龍豐',
    en: 'Lung Fung',
    short: '龍豐',
    color: '#0C7A67',
    soft: '#E4F4EF',
  },
  MANNINGS: {
    code: 'MANNINGS',
    name: '萬寧',
    en: 'Mannings',
    short: '萬寧',
    color: '#D2551F',
    soft: '#FCEBE1',
  },
  WATSONS: {
    code: 'WATSONS',
    name: '屈臣氏',
    en: 'Watsons',
    short: '屈臣氏',
    color: '#00806D',
    soft: '#E1F2EF',
  },
  SASA: {
    code: 'SASA',
    name: '莎莎',
    en: 'Sasa',
    short: '莎莎',
    color: '#B0175A',
    soft: '#FBE6EF',
  },
};

const FALLBACK: Omit<StoreMeta, 'code'> = {
  name: '',
  en: '',
  short: '',
  color: '#4C5C55',
  soft: '#EEF1EF',
};

export function storeMeta(code: string): StoreMeta {
  const meta = STORES[code];
  if (meta) return meta;
  return { code, ...FALLBACK, name: code, en: code, short: code };
}

export function orderedStores(codes: string[]): string[] {
  const known = Object.keys(STORES).filter((code) => codes.includes(code));
  const extra = codes.filter((code) => !(code in STORES)).sort();
  return [...known, ...extra];
}
