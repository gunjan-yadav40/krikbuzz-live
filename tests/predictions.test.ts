import { describe, it, expect } from 'vitest';
import {
  bucketForRuns,
  pointsFor,
} from '../server/src/services/predictions';

describe('prediction scoring', () => {
  it('buckets runs correctly', () => {
    expect(bucketForRuns(0)).toBe('0-5');
    expect(bucketForRuns(5)).toBe('0-5');
    expect(bucketForRuns(6)).toBe('6-10');
    expect(bucketForRuns(10)).toBe('6-10');
    expect(bucketForRuns(11)).toBe('11+');
  });

  it('awards 10 exact, 3 adjacent, 0 else', () => {
    expect(pointsFor('6-10', '6-10')).toBe(10);
    expect(pointsFor('6-10', '0-5')).toBe(3);
    expect(pointsFor('6-10', '11+')).toBe(3);
    expect(pointsFor('0-5', '11+')).toBe(0);
  });
});