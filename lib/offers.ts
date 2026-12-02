export interface ParsedOffer {
  kind: 'bundle' | 'discount' | 'bogo';
  raw: string;
  buy: number;
  /** 買 N 件嘅組合價（bundle） */
  bundleCents?: number;
  /** 買 N 件慳幾多（discount） */
  discountCents?: number;
  /** 買 N 送 M 嘅 M */
  free?: number;
}

export interface QuantityCost {
  totalCents: number;
  savedCents: number;
  applied: boolean;
  offer?: ParsedOffer;
}

function toCents(text: string): number {
  const value = Number.parseFloat(text);
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 100);
}

function normalize(text: string): string {
  return String(text || '')
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[＄]/g, '$')
    .replace(/[，]/g, ',')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 解析消委會格價資訊通嘅優惠字句，例如：
 *   「買2件$12.00」→ bundle：2 件共 $12
 *   「買2件慳$4.00」→ discount：每 2 件減 $4
 *   「買1送1」→ bogo：買 1 送 1
 * 認唔到就回 null（唔會亂估）。
 */
export function parseOffer(text: string): ParsedOffer | null {
  const raw = normalize(text);
  if (!raw) return null;

  const bogo = raw.match(/買\s*(\d+)\s*件?\s*送\s*(\d+)/);
  if (bogo) {
    const buy = Number.parseInt(bogo[1], 10);
    const free = Number.parseInt(bogo[2], 10);
    if (buy > 0 && free > 0) return { kind: 'bogo', raw, buy, free };
  }

  const bundle = raw.match(/買\s*(\d+)\s*件\s*\$?\s*([\d.]+)/);
  if (bundle) {
    const buy = Number.parseInt(bundle[1], 10);
    const bundleCents = toCents(bundle[2]);
    if (buy >= 2 && bundleCents > 0) return { kind: 'bundle', raw, buy, bundleCents };
  }

  const discount = raw.match(/買\s*(\d+)\s*件\s*慳\s*\$?\s*([\d.]+)/);
  if (discount) {
    const buy = Number.parseInt(discount[1], 10);
    const discountCents = toCents(discount[2]);
    if (buy >= 2 && discountCents > 0) return { kind: 'discount', raw, buy, discountCents };
  }

  return null;
}

/**
 * 計某個數量喺某一間超市嘅總價，會自動套用多件優惠。
 * 只有當優惠真係平過原價先用，避免資料有誤時計貴咗。
 */
export function costForQuantity(
  unitCents: number,
  qty: number,
  offerText?: string | null
): QuantityCost {
  const quantity = Math.max(0, Math.floor(qty));
  const base = unitCents * quantity;
  if (quantity <= 0 || unitCents <= 0) {
    return { totalCents: 0, savedCents: 0, applied: false };
  }

  const offer = offerText ? parseOffer(offerText) : null;
  if (!offer) return { totalCents: base, savedCents: 0, applied: false };

  let total = base;

  if (offer.kind === 'bundle' && offer.bundleCents) {
    const groups = Math.floor(quantity / offer.buy);
    if (groups > 0) {
      const groupCost = groups * offer.bundleCents;
      // 組合價要真係平過逐件買，唔係就當冇優惠
      if (groupCost < groups * offer.buy * unitCents) {
        total = groupCost + (quantity % offer.buy) * unitCents;
      }
    }
  } else if (offer.kind === 'discount' && offer.discountCents) {
    const groups = Math.floor(quantity / offer.buy);
    if (groups > 0) {
      const discounted = base - groups * offer.discountCents;
      if (discounted >= 0 && discounted < base) total = discounted;
    }
  } else if (offer.kind === 'bogo' && offer.free) {
    const group = offer.buy + offer.free;
    const groups = Math.floor(quantity / group);
    if (groups > 0) {
      const paidUnits = groups * offer.buy + Math.min(quantity % group, offer.buy);
      total = paidUnits * unitCents;
    }
  }

  return {
    totalCents: total,
    savedCents: Math.max(0, base - total),
    applied: total < base,
    offer: total < base ? offer : undefined,
  };
}

/** 將優惠字句變成短標籤俾 UI 用 */
export function offerLabel(text: string): string | null {
  const offer = parseOffer(text);
  if (!offer) return null;
  if (offer.kind === 'bundle') return `買${offer.buy}件 $${(offer.bundleCents! / 100).toFixed(2)}`;
  if (offer.kind === 'discount') return `買${offer.buy}件慳 $${(offer.discountCents! / 100).toFixed(2)}`;
  return `買${offer.buy}送${offer.free}`;
}
