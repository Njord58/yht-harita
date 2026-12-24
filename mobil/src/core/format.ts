// Saat ve süre yazımı.
export const clock = (t: number) => { const d = new Date(t * 1000); return `${String(d.getHours()).padStart(2, '0')}.${String(d.getMinutes()).padStart(2, '0')}`; };
export const span = (s: number) => { const m = Math.max(0, Math.round(s / 60)); return m < 60 ? `${m} dk` : `${Math.floor(m / 60)} sa ${m % 60} dk`; };
