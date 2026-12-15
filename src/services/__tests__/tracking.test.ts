import { it, expect } from 'vitest';
import { selectTracking } from '../tracking';
import type { Booking } from '../../types';
const rows = [
  {id:'b',userId:'B',status:'Submitted'},
  {id:'old',userId:'A',status:'Completed'},
  {id:'a',userId:'A',status:'Submitted'}
] as Booking[];
it('lists only owned repairs and prefers active ones',()=>{
  const view = selectTracking(rows,'A');
  expect(view.bookings.map(b=>b.id)).toEqual(['old','a']);
  expect(view.selected?.id).toBe('a');
});
it('does not fall back on a foreign or missing link',()=>{
  expect(selectTracking(rows,'A','b').selected).toBeUndefined();
  expect(selectTracking(rows,'A','missing').selected).toBeUndefined();
});
it('supports completed repairs and account switches',()=>{
  expect(selectTracking(rows,'A','old').selected?.id).toBe('old');
  expect(selectTracking(rows,'B').bookings).toEqual([rows[0]]);
});
it('returns nothing for empty accounts or logout',()=>{
  for(const id of ['C',undefined]) expect(selectTracking(rows,id).bookings).toEqual([]);
});
