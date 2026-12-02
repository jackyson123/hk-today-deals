import type { Product } from './types';

/** 分類嘅英文關鍵字（貨品名本身只有中文，靠呢個表支援英文搜尋） */
const CATEGORY_KEYWORDS: Record<string, string> = {
  麵包蛋糕: 'bread bakery cake cereal breakfast jam spread butter',
  奶類及乳製品: 'milk dairy cheese yogurt egg tofu soy bean',
  糖果: 'candy sweets chocolate biscuit cookie snack chips nuts',
  米: 'rice oil canned can vegetable fruit meat grain flour',
  粉麵: 'noodle pasta instant sauce frozen food dumpling',
  飲品: 'drink beverage juice water soda coffee tea beer',
  奶粉: 'baby infant formula diaper milk powder',
  個人護理: 'personal care shampoo skincare soap toothpaste toothbrush razor',
  家居用品: 'household cleaning detergent tissue paper towel pet',
  酒類: 'alcohol wine beer spirits whisky sake',
};

/** 常見品牌嘅英文名，等打「vita」都搵到「維他」 */
const BRAND_ALIASES: Record<string, string> = {
  維他: 'vita vitasoy',
  維他奶: 'vita vitasoy soy milk',
  雀巢: 'nestle',
  可口可樂: 'coca cola coke',
  百事: 'pepsi',
  嘉頓: 'garden',
  十字牌: 'crosse blackwell',
  出前一丁: 'nissin',
  金象: 'golden elephant',
  李錦記: 'lee kum kee',
  淘大: 'amoy',
  史雲生: 'swanson',
  家樂氏: 'kellogg kelloggs',
  桂格: 'quaker',
  亨氏: 'heinz',
  卡夫: 'kraft',
  明治: 'meiji',
  雪印: 'snow brand',
  維記: 'kowloon dairy',
  滴露: 'dettol',
  高露潔: 'colgate',
  潘婷: 'pantene',
  海飛絲: 'head shoulders',
  沙宣: 'vidal sassoon',
  多芬: 'dove',
  妮維雅: 'nivea',
  幫寶適: 'pampers',
  好奇: 'huggies',
  金寶: 'campbell',
  地捫: 'del monte',
  屈臣氏: 'watsons',
  萬寧: 'mannings',
  玉泉: 'schweppes',
  屈臣氏蒸餾水: 'watsons water',
};

const UNIT_ALIASES: [string, string][] = [
  ['毫升', 'ml'],
  ['公升', 'l litre liter'],
  ['公斤', 'kg'],
  ['千克', 'kg'],
  ['克', 'g gram'],
  ['件', 'pcs'],
  ['包', 'pack'],
  ['罐', 'can'],
  ['支', 'bottle'],
  ['盒', 'box'],
  ['卷', 'roll'],
  ['片', 'slice'],
];

/** 將全形轉半形、去空格同標點，方便中英混合比對 */
export function normalize(text: string): string {
  return String(text || '')
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .toLowerCase()
    .replace(/[\s\-_/／·.,，、()（）「」"'':：;；!?？！+*#]/g, '');
}

function englishFor(category: string): string {
  const key = Object.keys(CATEGORY_KEYWORDS).find((k) => category.startsWith(k));
  return key ? CATEGORY_KEYWORDS[key] : '';
}

function brandEnglish(brand: string): string {
  const key = Object.keys(BRAND_ALIASES).find((k) => brand.includes(k));
  return key ? BRAND_ALIASES[key] : '';
}

function unitsFor(name: string): string {
  const parts: string[] = [];
  for (const [zh, en] of UNIT_ALIASES) {
    if (name.includes(zh)) parts.push(en);
  }
  return parts.join(' ');
}

export function searchText(product: Product): string {
  return normalize(
    [
      product.name,
      product.brand,
      product.category,
      product.code,
      englishFor(product.category),
      brandEnglish(product.brand),
      brandEnglish(product.name),
      unitsFor(product.name),
      product.offers.map((o) => o.text).join(' '),
    ].join(' ')
  );
}

export function buildSearchIndex(products: Product[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const product of products) index.set(product.code, searchText(product));
  return index;
}

/** 全部關鍵字都要命中（AND），支援中英混合同空白分隔 */
export function matchesQuery(
  product: Product,
  query: string,
  index?: Map<string, string>
): boolean {
  const normalized = normalize(query);
  if (!normalized) return true;
  const haystack = index?.get(product.code) ?? searchText(product);
  const tokens = String(query)
    .trim()
    .split(/\s+/)
    .map((t) => normalize(t))
    .filter(Boolean);
  if (tokens.length === 0) return true;
  return tokens.every((token) => haystack.includes(token));
}
