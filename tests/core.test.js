import test from 'node:test';
import assert from 'node:assert/strict';
import {add,diff,monthOf,validDate,forecast,fresh,validate,kind,makeCalendarEvent,sample} from '../core.js';
import {derive,seal,unseal} from '../vault.js';
import {page} from '../views.js';

const now = '2026-12-21';
const one = (start,end=null) => ({...fresh(),periods:[{start,end}]});
const view = (data,tab='Today')=>page({data,now,page:tab,month:monthOf(now),selected:now,locked:false});

test('local calendar math handles DST changes, leap days and year boundaries',()=>{
  assert.equal(add('2024-02-28',1),'2024-02-29');
  assert.equal(add('2026-12-31',1),'2027-01-01');
  assert.equal(diff('2026-03-09','2026-03-07'),2);
  assert.equal(monthOf('2026-01-31',1),'2026-02-01');
  assert.equal(monthOf('2026-01-31',-1),'2025-12-01');
  assert.ok(!validDate('2025-02-29')&&!validDate('2025-13-10'));
});

test('sample dates never enter the real log, Insights, Calendar or partner preview',()=>{
  const data=fresh();
  assert.equal(forecast(data,now).next,undefined);
  assert.match(view(data),/Sample cycle/);
  assert.match(view(data,'Insights'),/Log two period starts/);
  assert.doesNotMatch(view(data,'Calendar'),/Example Period|Sample dates/);
  assert.doesNotMatch(view(data,'Partner'),/My next period may start/);
  assert.deepEqual(data,fresh());
  assert.equal(forecast(sample(now),now).remaining,12);
});

test('day one counts today as 1 and keeps an unconfirmed end separate',()=>{
  const d=one(now);
  const f=forecast(d,now);
  assert.equal(f.day,1);
  assert.equal(f.next,'2027-01-18');
  assert.equal(f.remaining,28);
  assert.equal(kind(now,d,f),'period');
  assert.equal(kind(add(now,1),d,f),'predicted');
  assert.equal(kind(add(now,5),d,f),'');
  assert.deepEqual(f.durations,[]);
});

test('confirmed bleeding, estimated windows and next period are distinct',()=>{
  const d=one('2026-12-03','2026-12-07');
  const f=forecast(d,now);
  assert.equal(f.day,19);
  assert.equal(f.remaining,10);
  assert.equal(f.phase,'Luteal phase');
  assert.equal(kind('2026-12-07',d,f),'period');
  assert.equal(kind('2026-12-12',d,f),'fertile');
  assert.equal(kind('2026-12-17',d,f),'ovulation');
  assert.equal(kind('2026-12-31',d,f),'predicted');
  assert.equal(kind('2027-01-04',d,f),'predicted');
  assert.equal(kind('2027-01-05',d,f),'');
  assert.equal(f.fertile.ovulation,'2027-01-14');
});

test('overdue estimates do not create fictional cycles',()=>{
  const d=one('2026-11-20','2026-11-23');
  assert.equal(forecast(d,'2026-12-18').remaining,0);
  const f=forecast(d,now);
  assert.equal(f.remaining,-3);
  assert.ok(f.overdue);
  assert.deepEqual(f.events,[]);
  assert.equal(kind('2026-12-19',d,f),'');
  assert.match(view(d),/Past estimate by/);
});

test('out-of-order periods are sorted and recent six intervals drive the forecast',()=>{
  const intervals=[37,27,28,29,28,28,28];
  const d=one('2026-01-01');
  for(const days of intervals) {
    const start=add(d.periods[0].start,days);
    d.periods.unshift({start,end:add(start,3)});
  }
  const saved=validate(d,now);
  const f=forecast(saved,saved.periods.at(-1).start);
  assert.equal(f.cycle,28);
  assert.equal(f.length,4);
  assert.ok(f.showFertile);
  saved.learn=false;
  saved.cycle=31;
  assert.equal(forecast(saved,now).cycle,31);
  assert.equal(forecast(saved,now).length,5);
});

test('suppresses fertility when disabled, variable or overlapping',()=>{
  const d=one('2026-12-03');
  assert.ok(!forecast({...d,fertility:false},now).showFertile);
  assert.ok(!forecast({...d,cycle:22},now).showFertile);
  assert.ok(!forecast({...d,cycle:38},now).showFertile);
  d.periods.unshift({start:'2026-10-06',end:null},{start:'2026-10-30',end:null});
  const f=forecast(d,now);
  assert.ok(!f.showFertile);
  assert.ok(!f.fertile);
});

test('rejects overlaps, invalid ranges, future logs and malformed imports',()=>{
  const d=one('2026-12-03','2026-12-07');
  assert.throws(()=>validate({...d, periods:[...d.periods,{start:'2026-12-07',end:null}]},now),/overlap/);
  assert.throws(()=>validate(one('2026-12-03','2026-12-01'),now));
  assert.throws(()=>validate(one('2026-12-22'),now));
  assert.throws(()=>validate({...d,logs:{'2026-12-22':{mood:'Good'}}},now));
  assert.throws(()=>validate({...d,logs:{[now]:{Sleep:['Short','Long']}}},now));
  assert.throws(()=>validate({...d,cycle:0},now));
  assert.throws(()=>validate({...d,length:29},now));
  assert.throws(()=>validate({...d,logs:{[now]:{note:'a'.repeat(2001)}}},now));
});

test('notes are escaped and never automatically included in partner messages',()=>{
  const d=validate({...fresh(),logs:{[now]:{mood:'Great',Symptoms:['Cramps'],note:'<b>private</b>'}}},now);
  assert.match(view(d,'Calendar'),/&lt;b&gt;private&lt;\/b&gt;/);
  assert.doesNotMatch(view(d),/private&lt;/);
  const html=view(d,'Partner');
  assert.doesNotMatch(html,/private|Cramps| checked/);
  assert.match(html,/My mood today is great/);
});

test('calendar file is an all-day event with a discreet title and no notes',()=>{
  const event=makeCalendarEvent('2027-01-02',2);
  assert.match(event,/DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.match(event,/CLASS:PRIVATE/);
  assert.doesNotMatch(event,/period|ovulation|fertile|mood/i);
});

test('encrypted backups round-trip entries and preserve Unicode',async()=>{
  const d=validate({...fresh(),logs:{[now]:{mood:'Good',note:'Catatan 🌺 – sample'}}},now);
  const password='synthetic test phrase';
  const vault=await derive(password);
  const a=await seal(d,vault), b=await seal(d,vault);
  assert.notEqual(a.iv,b.iv);
  assert.doesNotMatch(JSON.stringify(a),/Catatan|synthetic|Good/);
  const restored=await unseal(JSON.parse(JSON.stringify(a)),password);
  assert.deepEqual(validate(restored.data,now),d);
  await assert.rejects(unseal(a,'different test phrase'),/incorrect/);
});
