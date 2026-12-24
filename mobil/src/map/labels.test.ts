import assert from 'node:assert/strict';
import { test } from 'node:test';
import { placeLabels, type LabelItem } from './labels.ts';

const item = (id: string, x: number, rank: number, minScale = 0): LabelItem => ({ id, text: id, x, y: 0, width: 60, rank, station: true, minScale });

test('sıkışınca önemli olan kalır, yakınlaşınca hepsi görünür', () => {
  const items = Array.from({ length: 12 }, (_, i) => item(`d${i}`, i * 10, i === 5 ? 0 : 1));
  const far = placeLabels(items, 0.5), near = placeLabels(items, 20);
  assert.ok(far.length < 12 && far[0].item.id === 'd5');
  assert.equal(near.length, 12);
});
test('en küçük ölçeğin altında yazı çıkmaz', () => assert.equal(placeLabels([item('a', 0, 0, 2)], 1).length, 0));
