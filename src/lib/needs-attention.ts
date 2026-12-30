export interface NeedsAttentionItem {
  item_id: string;
  item_name: string;
  quantity: number;
  min_quantity?: number | null;
  restock_to?: number | null;
  unit_label?: string;
  shopping_list_item_id?: string | null;
}

export interface NeedsAttentionLot {
  lot_id: string;
  item_id: string;
  item_name: string;
  quantity: number;
  effective_expiry?: string | null;
  opened_at?: string | null;
  pao_days?: number | null;
  unit_label?: string;
}

export interface NeedsAttentionData {
  expired: NeedsAttentionLot[];
  expiring_soon: NeedsAttentionLot[];
  opened_past_pao: NeedsAttentionLot[];
  low_stock: NeedsAttentionItem[];
  out_of_stock: NeedsAttentionItem[];
  summary: {
    expired: number;
    expiring_soon: number;
    opened_past_pao: number;
    low_stock: number;
    out_of_stock: number;
  };
}

export function emptyNeedsAttention(): NeedsAttentionData {
  return {
    expired: [],
    expiring_soon: [],
    opened_past_pao: [],
    low_stock: [],
    out_of_stock: [],
    summary: {
      expired: 0,
      expiring_soon: 0,
      opened_past_pao: 0,
      low_stock: 0,
      out_of_stock: 0,
    },
  };
}

export function classifyNeedsAttention(
  value: Partial<NeedsAttentionData> | null | undefined,
): NeedsAttentionData {
  const empty = emptyNeedsAttention();
  if (!value) return empty;

  const expired = Array.isArray(value.expired) ? value.expired : [];
  const expiringSoon = Array.isArray(value.expiring_soon)
    ? value.expiring_soon
    : [];
  const openedPastPao = Array.isArray(value.opened_past_pao)
    ? value.opened_past_pao
    : [];
  const lowStock = Array.isArray(value.low_stock) ? value.low_stock : [];
  const outOfStock = Array.isArray(value.out_of_stock)
    ? value.out_of_stock
    : [];

  return {
    expired,
    expiring_soon: expiringSoon,
    opened_past_pao: openedPastPao,
    low_stock: lowStock,
    out_of_stock: outOfStock,
    summary: {
      expired: expired.length,
      expiring_soon: expiringSoon.length,
      opened_past_pao: openedPastPao.length,
      low_stock: lowStock.length,
      out_of_stock: outOfStock.length,
    },
  };
}
