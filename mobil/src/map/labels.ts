// Yazı yerleşimi. Kaydırmak yazıların birbirine göre yerini değiştirmez; yalnız yakınlık değişince hesaplanır.
export type LabelItem = { id: string; text: string; x: number; y: number; width: number; /** küçük olan önce yerleşir */ rank: number; station: boolean; /** ilçe */ town?: boolean; minScale: number };
export type Placed = { item: LabelItem; dx: number; dy: number };

const H = 15, GAP = 9;

/** Çakışmayan yazıları seçer. k: ekran pikseli / dünya birimi. */
export function placeLabels(items: LabelItem[], k: number): Placed[] {
  const boxes: [number, number, number, number][] = [], out: Placed[] = [];
  const free = (b: [number, number, number, number]) => boxes.every(o => b[2] < o[0] || b[0] > o[2] || b[3] < o[1] || b[1] > o[3]);
  const sorted = items.filter(i => k >= i.minScale).sort((a, b) => a.rank - b.rank);
  // Durak noktalarının üstüne yazı gelmesin
  for (const i of sorted) if (i.station) boxes.push([i.x * k - 5, i.y * k - 5, i.x * k + 5, i.y * k + 5]);
  for (const item of sorted) {
    const X = item.x * k, Y = item.y * k, w = item.width;
    const at: [number, number][] = item.station
      ? [[GAP, 4], [-GAP - w, 4], [-w / 2, -GAP - 1], [-w / 2, GAP + 11], [GAP, -6], [GAP, 14], [-GAP - w, -6], [-GAP - w, 14]]
      : [[-w / 2, 4]];
    for (const [dx, dy] of at) {
      const b: [number, number, number, number] = [X + dx - 3, Y + dy - H + 2, X + dx + w + 3, Y + dy + 5];
      if (!free(b)) continue;
      boxes.push(b); out.push({ item, dx, dy });
      break;
    }
  }
  return out;
}
