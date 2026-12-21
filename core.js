// Dates are local calendar days. UTC is only used for integer date arithmetic.
const dayMs = 86400000;
const pad = n => String(n).padStart(2, '0');
export const localDay = (d = new Date()) =>
  [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
export const utc = day => new Date(day + 'T00:00:00Z');
export const iso = date => date.toISOString().slice(0, 10);
export const add = (day, count) => iso(new Date(+utc(day) + count * dayMs));
export const diff = (a, b) => Math.round((utc(a) - utc(b)) / dayMs);
export function monthOf(day, offset = 0) {
  const date = utc(day);
  date.setUTCMonth(date.getUTCMonth() + offset, 1);
  return iso(date);
}
export function format(day, options = {month:'short', day:'numeric'}) {
  return utc(day).toLocaleDateString('en-US', {...options, timeZone:'UTC'});
}
export const validDate = day => typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
  day >= '1900-01-01' && day < '9999-01-01' && Number.isFinite(+utc(day)) && iso(utc(day)) === day;
export const moods = ['Awful','Low','Okay','Good','Great'];
export const groups = {
  'Flow': ['None','Spotting','Light','Medium','Heavy','Very heavy'],
  'Symptoms': ['Cramps','Bloating','Headache','Backache','Tender breasts','Acne','Fatigue',
    'Nausea','Cravings','Dizziness','Diarrhea','Constipation','Pelvic pain','Insomnia','Hot flashes','Migraine'],
  'Emotions': ['Calm','Happy','Anxious','Sensitive','Irritable','Sad','Stressed','Confident','Mood swings'],
  'Energy': ['Very low','Low','Usual','High','Very high'],
  'Sleep': ['Restless','Short','Restful','Long'],
  'Discharge': ['Dry','Sticky','Creamy','Watery','Egg white','Unusual'],
  'Sex & contraception': ['Protected sex','Unprotected sex','High libido','Low libido','Took pill','Missed pill'],
  'Ovulation test': ['Negative','Positive','Unclear'],
  'Pregnancy test': ['Negative','Positive','Unclear'],
  'Activity': ['Walking','Running','Cycling','Yoga','Strength training','Swimming','Rest day']
};
export const multi = ['Symptoms','Emotions','Sex & contraception','Activity'];
export const fresh = () => ({version:1, periods:[], logs:{}, cycle:28, length:5, learn:true, fertility:true, preview:true});
const check = (ok, message='This file does not contain a valid Petal backup.') => {
  if (!ok) throw new Error(message);
};
const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
export function validate(data, now = localDay()) {
  check(data?.version === 1 && Array.isArray(data.periods) && data.logs &&
    typeof data.logs === 'object' && !Array.isArray(data.logs));
  check(int(data.cycle, 1, 365) && int(data.length, 1, 365) && data.length <= data.cycle,
    'Enter whole days. Your usual period can’t exceed your cycle length.');
  check([data.learn, data.fertility, data.preview].every(v => typeof v === 'boolean'));
  const periods = data.periods.map(p => {
    check(validDate(p?.start) && p.start <= now, 'Choose a start date no later than today.');
    check(p.end === null || (validDate(p.end) && p.end >= p.start && p.end <= now),
      'The last day must be between the first day and today.');
    return {start:p.start, end:p.end};
  }).sort((a,b) => a.start.localeCompare(b.start));
  periods.forEach((p, i) => {
    const prev = periods[i-1];
    if (prev) check(p.start > (prev.end || prev.start), 'These dates overlap another period. Edit the existing entry or choose different dates.');
  });
  const logs = {};
  for (const [day, log] of Object.entries(data.logs)) {
    check(validDate(day) && day <= now && log && typeof log === 'object', 'Check-in dates must be today or earlier.');
    const entry = {};
    if (log.mood) {
      check(moods.includes(log.mood));
      entry.mood = log.mood;
    }
    if (log.note) {
      check(typeof log.note === 'string' && log.note.length <= 2000);
      entry.note = log.note;
    }
    for (const [key, values] of Object.entries(groups)) {
      const chosen = log[key];
      if (chosen === undefined) continue;
      check(Array.isArray(chosen) && chosen.every(v => values.includes(v)) &&
        chosen.length <= (multi.includes(key) ? values.length : 1));
      if (chosen.length) entry[key] = [...new Set(chosen)];
    }
    if (Object.keys(entry).length) logs[day] = entry;
  }
  return {version:1, cycle:data.cycle, length:data.length, learn:data.learn, fertility:data.fertility,
    periods, logs, preview:!periods.length && data.preview};
}
export function sample(now) {
  const data = fresh();
  for (const n of [72,44,16]) {
    data.periods.push({start:add(now,-n),end:add(now,-n+4)});
  }
  return data;
}
export const avg = values => values.length ? Math.round(values.reduce((a,b)=>a+b,0)/values.length) : null;
export function forecast(data, now) {
  const periods = data.periods;
  const latest = periods.at(-1);
  const spans = periods.slice(1).map((p,i) => diff(p.start, periods[i].start));
  const durations = periods.filter(p=>p.end).map(p=>diff(p.end,p.start)+1);
  const cycle = (data.learn && avg(spans.slice(-6))) || data.cycle;
  const length = Math.min(cycle, (data.learn && avg(durations.slice(-6))) || data.length);
  const base = {spans, durations, cycle, length};
  if (!latest) return base;
  const next = add(latest.start,cycle);
  const remaining = diff(next,now);
  const day = diff(now,latest.start)+1;
  const onPeriod = (latest.end || latest.start) >= now;
  const estimatedFlow = !latest.end && day <= length && day > 1;
  const overdue = remaining < 0;
  const variation = Math.max(...spans.slice(-6)) - Math.min(...spans.slice(-6));
  const showFertile = data.fertility && cycle >= 21 && cycle <= 35 && variation <= 7 &&
    cycle - 19 >= length && !overdue && (!latest.end || diff(latest.end,latest.start) < cycle-19);
  const events = [];
  if (!overdue) {
    for (let i=0; i<4; i++) {
      const start = add(next, i*cycle);
      if (showFertile) {
        const ovulation = add(start,-14);
        events.push({type:'fertile',start:add(ovulation,-5),end:ovulation,ovulation});
      }
      events.push({type:'predicted',start,end:add(start,length-1)});
    }
  }
  const fertile = events.find(e=>e.type==='fertile' && e.end>=now);
  const phase = onPeriod ? 'Period' : overdue ? 'Past estimate' : estimatedFlow ? 'Possible period' :
    !showFertile ? 'Cycle estimate' : remaining === 14 ? 'Possible ovulation' :
    remaining > 14 ? (remaining<=19 ? 'Fertile window' : 'Follicular phase') : 'Luteal phase';
  return {...base, latest, day, next, remaining, overdue, phase, estimatedFlow, onPeriod, showFertile, fertile, events};
}
export function kind(day, data, f) {
  const period = data.periods.find(p => p.start<=day && day<=(p.end || p.start));
  if (period) return 'period';
  if (!f.latest || day < f.latest.start) return '';
  if (!f.latest.end && diff(day, f.latest.start)<f.length) return 'predicted';
  const event = f.events.find(e=>day>=e.start && day<=e.end);
  return event?.ovulation === day ? 'ovulation' : (event?.type || '');
}
export function makeCalendarEvent(date, lead) {
  const compact = day => day.replaceAll('-','');
  const offset = add(date,-lead);
  return [
    'BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Petal//Check-in//EN','BEGIN:VEVENT',
    'UID:check-in-'+compact(offset)+'@petal.local',
    'DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d+Z/,'Z'),
    'DTSTART;VALUE=DATE:'+compact(offset),'DTEND;VALUE=DATE:'+compact(add(offset,1)),
    'SUMMARY:Personal check-in','CLASS:PRIVATE','TRANSP:TRANSPARENT',
    'END:VEVENT','END:VCALENDAR',''
  ].join('\r\n');
}
