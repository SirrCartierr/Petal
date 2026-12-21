import {add, avg, diff, forecast, format, groups, kind, monthOf, moods, sample, utc} from './core.js';
import {icon as I, droplet, face, wheel} from './art.js';

export const esc = s => String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const dateFull = d => format(d,{month:'long',day:'numeric',year:'numeric'});
export const dateLong = d => format(d,{weekday:'long',month:'long',day:'numeric'});
export const days = n => n===1 ? '1 day' : n+' days';
export const range = (a,b) => !b || a===b ? format(a) : format(a)+' – '+(a.slice(0,7)===b.slice(0,7)? Number(b.slice(-2)):format(b));
export const btn = (action, text, cls='', attrs='') => `<button type="button" class="${cls}" data-action="${action}" ${attrs}>${text}</button>`;
export const round = (action, name, label, cls='')=>btn(action,I(name),'round '+cls,`aria-label="${label}" title="${label}"`);
export const titleBar = (title,other='') => `<div class="title-bar"><h2>${title}</h2>${other}</div>`;
export const brand = `<img class="logo" width="42" height="42" alt="" src="./assets/logo.svg">Petal`;
export const privacy = 'Entries stay in this browser. Clearing its site data or leaving private browsing can erase them.';
export const warning = 'Dates are estimates. Never use them as birth control or to confirm ovulation.';
const nav = [['Today','House'],['Calendar','CalendarDays'],['Insights','ChartNoAxesColumn'],['Partner','Heart']];
const labels = {period:'Period',predicted:'Predicted period',fertile:'Fertile window',ovulation:'Estimated ovulation'};
const badge = (txt, icon) => `<span class="badge">${I(icon,16)}${txt}</span>`;
const linkArrow = (action,txt) => btn(action,txt+I('ChevronRight',16),'link');
const logPeriod = (day='') => btn('period:'+day, I('Plus',20)+'Log period','primary');
const logButton = (day, label) => btn('log:'+day,I('Plus',17)+label,'soft');
const logged = (p, data) => data.periods.find(a=>a.start<=p && p<=(a.end||a.start));
const shell = (v,body) => `
<header class="site-header"><div class="wrap topbar">
  ${btn('nav:Today',brand,'brand','aria-label="Petal home"')}
  <nav aria-label="Main">${nav.map(([tab,glyph])=> btn('nav:'+tab,I(glyph,19)+tab,'tab',tab===v.page?'aria-current="page"':'')).join('')}</nav>
  <div class="tools">${v.locked ? round('lock','LockKeyhole','Lock now'):''}${round('reminders','Bell','Reminders')}${round('settings','Settings','Settings')}</div>
</div></header>
<main class="wrap">
  <div class="heading"><div class="heading-line"><h1>${v.page}</h1>${v.page==='Today' ? `<span class="date">${dateLong(v.now)}</span>`:''}</div>
  ${v.page==='Partner'? '': logPeriod()}</div>
  ${body}
</main>
<footer class="wrap"><div>${btn('settings',I(v.locked?'LockKeyhole':'ShieldCheck',16)+(v.locked?'Locked on reload':'Saved on this device'))}<span>·</span>${btn('about','How estimates work')}</div>
<small>${warning}</small></footer>`;

function calendar(v, full=false) {
  const {month,now,data,f,selected,demo} = v;
  const start = add(month,-utc(month).getUTCDay());
  const nextMonth = monthOf(month,1);
  const count = Math.ceil(diff(nextMonth,start)/7)*7;
  const cells = Array.from({length:Math.max(count,35)}, (_,i)=>{
    const d = add(start,i);
    const cls = kind(d,data,f);
    const outside = month !== monthOf(d);
    const hasLog = v.actual.logs[d];
    const label = [dateFull(d),d===now?'Today':'',cls ? (demo?'Example ':'')+labels[cls]:'',hasLog?'Check-in':''].filter(Boolean).join(', ');
    return btn('day:'+d,`<span>${Number(d.slice(-2))}</span>`,
      ['day',outside?'outside':'',cls,d===now?'today':'',hasLog?'haslog':'',full&&selected===d?'selected':''].join(' '),
      `aria-label="${label}" ${d===now?'aria-current="date"':''} ${full?'aria-pressed="'+(d===selected)+'"':''}`);
  }).join('');
  const controls = round('month:-1','ChevronLeft','Previous month','small')+round('month:1','ChevronRight','Next month','small');
  return `<section class="card calendar ${full?'fullcal':''}" aria-label="Calendar">
    <div class="title-bar"><h2 aria-live="polite">${btn('pick-month',format(month,{month:'long',year:'numeric'})+I('ChevronDown',16),'month-name','title="Jump to month"')}</h2>
    <div class="tools">${month!==monthOf(now)?btn('month:0','Today','link'):''}${controls}</div></div>
    <div class="weekdays">${['Su','Mo','Tu','We','Th','Fr','Sa'].map(w=>`<span>${w}</span>`).join('')}</div>
    <div class="dates" style="--rows:${Math.max(5,count/7)}">${cells}</div>
    <div class="legend">
      ${demo?'<small class="example-key">Sample</small>':''}<span><i class="period"></i>Period</span><span><i class="predicted"></i>Predicted</span>
      ${data.fertility?'<span><i class="fertile"></i>Fertile</span><span><i class="ovulation"></i>Ovulation</span>':''}
    </div></section>`;
}

function dial({f,demo,now}) {
  let content;
  if (!f.latest) {
    content = `${droplet('new')}<h2>Start tracking</h2><p>Add your last period to see<br>your cycle here.</p>${logPeriod()}`;
  } else {
    const label = f.onPeriod ? 'Period' : f.overdue ? 'Past estimate by' : f.remaining===0 ? 'Period expected' : 'Period in';
    const value = f.onPeriod ? 'Day '+f.day : f.remaining===0 ? 'Today' : days(Math.abs(f.remaining));
    const sub = f.onPeriod ? 'Started '+format(f.latest.start) : 'Cycle day '+f.day;
    content = `${wheel(f)}${droplet('hero')}<span class="dial-label">${label}</span>
      <strong class="${value.length>7?'smaller':''}">${value}</strong>
      <span class="sub">${sub}</span>
      ${!demo && !f.latest.end && f.day<=f.length+3 ?
        btn('edit:'+f.latest.start,I('PencilLine',15)+'Set last day','phase') :
        btn('about', I(f.showFertile?'Flower2':'CalendarDays',16)+f.phase,'phase')}`;
  }
  return `<section class="card hero" aria-label="${demo?'Sample cycle preview':'Your cycle'}">
    ${demo?btn('sample',I('Eye',15)+'Sample cycle','example'):''}
    ${round('about','Info','How cycle estimates work','info')}
    <div class="dial ${!f.latest?'empty':''}">${content}</div>
  </section>`;
}

export function moodOptions(chosen, prefix) {
  return `<div class="moods">${moods.map((m,i)=>btn('mood:'+m,face(i,prefix)+m,'mood',`aria-pressed="${chosen===m}"`)).join('')}</div>`;
}
function checkin({actual,now}) {
  const today = actual.logs[now];
  const hasDetails = today && Object.keys(today).some(k=>k!=='mood');
  return `<section class="card checkin">
    ${titleBar('How are you feeling?',hasDetails?btn('log:'+now,I('PencilLine',16)+'Edit log','soft'):logButton(now,'Log symptoms'))}
    ${moodOptions(today?.mood,'main')}
    ${hasDetails?`<div class="summary">${summary(today,false)}</div>`:''}
  </section>`;
}

function upcoming({f,now,demo}) {
  const rows = [];
  const row = (image,label,date,day) => rows.push({day,html:btn(demo?'sample':'jump:'+day,
    `<span class="bubble ${image}">${image==='rose'?droplet('row'):I(image==='lilac'?'Flower2':'CircleDot',22)}</span>
      <span>${label}</span><b>${date}</b>${I('ChevronRight',16)}`,'event')});
  if (f.next && !f.overdue) {
    row('rose','Next period',range(f.next,add(f.next,f.length-1)),f.next);
    if (f.fertile) {
      row('lilac','Fertile window',range(f.fertile.start,f.fertile.end),f.fertile.start);
      row('purple','Ovulation',format(f.fertile.ovulation),f.fertile.ovulation);
    }
  }
  return `<section class="card upcoming">${titleBar('Coming up',demo?btn('sample','Sample dates','muted mini'):linkArrow('nav:Calendar','Calendar'))}
    ${rows.sort((a,b)=>a.day.localeCompare(b.day)).map(r=>r.html).join('') ||
    `<p>${f.overdue?'Your last estimate was '+dateFull(f.next)+'. Log the next start date to refresh predictions.':'Log a period to see estimated dates.'}</p>`}
    ${rows.length===1?'<p class="mini">Fertility estimates are hidden for this cycle.</p>':''}
  </section>`;
}

function summary(entry, withMood=true) {
  return Object.entries(entry).filter(([key])=>key!=='note'&&(withMood||key!=='mood')).map(([key,values])=>
    `<span class="tag">${key==='mood'?esc(values):esc(key)+': '+esc(values.join(', '))}</span>`).join('') +
    (entry.note ? (withMood ? `<p class="note">${esc(entry.note)}</p>` :
    '<span class="tag">'+I('NotebookPen',14)+'Private note</span>') : '');
}
function detail({selected:d,actual:data,now,f}) {
  const p = logged(d,data);
  const k = kind(d,data,f);
  const entry = data.logs[d];
  const isFuture = d>now;
  const prior = data.periods.filter(item=>item.start<=d).at(-1);
  return `<section class="card detail">
    ${titleBar(format(d,{month:'long',day:'numeric'}),btn('jump:'+now,'Today','link'))}
    <p>${format(d,{weekday:'long',year:'numeric',month:'short',day:'numeric'})}</p>
    <div class="badges">
      ${prior && !isFuture? badge('Cycle day '+(diff(d,prior.start)+1),'CalendarDays'):''}
      ${k?badge((['ovulation','predicted','period'].includes(k)?'':'Estimated ')+labels[k],k==='period'?'Droplet':'Flower2'):''}
    </div>
    ${p?btn('edit:'+p.start,I('PencilLine',17)+'Edit period','soft'):
      !isFuture? logPeriod(d) : ''}
    ${!isFuture? `<hr>${titleBar('Daily log',entry?btn('log:'+d,'Edit','link'):'')}
    ${entry?`<div class="summary">${summary(entry)}</div>`:`<p>No check-in for this day.</p>${logButton(d,'Add check-in')}`}` :
      '<p>You can add entries on this date once it arrives.</p>'}
    </section>`;
}

function history({actual:data}) {
  return `<section class="card history">${titleBar('Period history',btn('period:',I('Plus',16)+'Add','link'))}
    ${data.periods.length ? data.periods.slice().reverse().map(p=>btn('edit:'+p.start,
      `<span>${range(p.start,p.end)}, ${(p.end||p.start).slice(0,4)}</span><b>${p.end?days(diff(p.end,p.start)+1):'Start only'}</b>${I('PencilLine',16)}`,'history-row')).join(''):
      '<p>Record a start date to build your history. You can add the last day later.</p>'}</section>`;
}
function insights(v) {
  const {actual:data,f} = v;
  const entries = Object.entries(data.logs).sort(([a],[b])=>b.localeCompare(a));
  const recent = entries.filter(([date])=>diff(v.now,date)<90);
  const counts = {};
  const stats = (label,value,detail) => `<section class="card stat"><h2>${label}</h2><strong>${value}</strong><small>${detail}</small></section>`;
  for (const [,entry] of recent) {
    for (const item of [...(entry.Symptoms||[]),entry.mood].filter(Boolean)) counts[item]=(counts[item]||0)+1;
  }
  const plot = (title,items,empty) => {
    const max = Math.max(...items.map(item=>item[1]));
    return `<section class="card plot">${titleBar(title)}${items.length?items.map(([name,val])=>
      `<div class="barrow"><span>${esc(name)}</span><div><i style="width:${100*val/max}%"></i></div><b>${days(val)}</b></div>`).join(''):`<p>${empty}</p>`}</section>`;
  };
  return `<div class="stats">
    ${stats('Average cycle',avg(f.spans)?days(avg(f.spans)):'—',f.spans.length>1 ? 'Recorded range '+Math.min(...f.spans)+'–'+Math.max(...f.spans)+' days' : f.spans.length?'One recorded cycle':'Log two period starts')}
    ${stats('Average period',avg(f.durations)?days(avg(f.durations)):'—',f.durations.length?'With a recorded last day':'Add a period end date')}
    ${stats('Check-ins',entries.length,'Days logged in total')}
    </div><div class="grid equal">
    ${plot('Recent cycle lengths',f.spans.map((n,i)=>[format(data.periods[i].start),n]).slice(-6).reverse(),'Add a second period to compare start dates. Missing periods will make a cycle appear longer.')}
    ${plot('Moods & symptoms · 90 days',Object.entries(counts).sort((a,b)=>b[1]-a[1]).slice(0,6),'Record your mood or symptoms to see how often they come up.')}
    ${history(v)}
    <section class="card history">${titleBar('Daily journal',logButton(v.now,'Today'))}
    ${entries.map(([day,log])=>btn('log:'+day,`<span>${dateFull(day)}</span><b>${esc(log.mood||'Check-in')}</b>${I('PencilLine',16)}`,'history-row')).join('') || '<p>Check-ins and notes will appear here.</p>'}</section></div>`;
}

function partner(v) {
  const {actual:data,now,f} = v;
  const choices = [['My cycle day',f.day ? 'Today is day '+f.day+' of my cycle.':''],
    ['Estimated next period',f.next && !f.overdue ? 'My next period may start around '+dateFull(f.next)+'.':''],
    ['My mood today',data.logs[now]?.mood ? 'My mood today is '+data.logs[now].mood.toLowerCase()+'.':'']];
  return `<div class="grid partner">
    <section class="card compose">${titleBar('Share a check-in')}
      <p>Pick what to include. Only the text in the preview will be shared.</p>
      ${choices.map(([name,line])=>`<label class="choice"><input class="share-line" type="checkbox" value="${esc(line)}" ${!line?'disabled':''}>${name}${!line?'<small>No entry yet</small>':''}</label>`).join('')}
      <label class="field">A message for your partner<textarea id="message" rows="3" maxlength="1000" placeholder="I’d love a quiet night in together."></textarea></label>
      <h3>Preview</h3><div id="preview" aria-live="polite">Choose a detail or write a message.</div>
      <div class="actions">${btn('copy',I('Copy',17)+'Copy message','soft','disabled')}${navigator.share?btn('share',I('Share2',17)+'Share','primary','disabled'):''}</div>
    </section>
    <section class="card together"><div class="art"><span>${I('HeartHandshake',44)}</span></div>
    <h2>Support, on your terms</h2><p>Petal never gives anyone live access to your calendar. Messages are one-time updates. Only share your own information or details you have permission to share.</p>
    <h3>Supporting someone?</h3><p>Ask what would help today. Offer something specific, like bringing dinner or picking up supplies. Let them choose whether to talk about their cycle.</p></section>
    </div>`;
}
export function page(state) {
  const {data:actual,now,page} = state;
  const demo = page==='Today' && actual.preview && !actual.periods.length;
  const data = demo ? {...sample(now),fertility:actual.fertility}:actual;
  const v = {...state,actual,demo,data,f:forecast(data,now)};
  let body;
  if (page==='Today') {
    body = `<div class="grid dashboard">${dial(v)}${calendar(v)}${checkin(v)}${upcoming(v)}</div>`;
  } else if (page==='Calendar') {
    body = `<div class="grid calendar-view">${calendar(v,true)}<div class="stack">${detail(v)}${history(v)}</div></div>`;
  } else if (page==='Insights') body=insights(v);
  else body=partner(v);
  return shell(v,body);
}

export function daily(day, entry) {
  return `<p>${dateFull(day)}</p><h3>Mood</h3>${moodOptions(entry.mood,'dialog')}
  ${Object.entries(groups).map(([key,values])=>
    `<fieldset><legend>${key}</legend><div class="options">${values.map((value,i)=>btn('chip',value,'chip',
      `data-group="${key}" data-index="${i}" aria-pressed="${!!entry[key]?.includes(value)}"`)).join('')}</div></fieldset>`).join('')}
    <label class="field">Private notes<textarea name="note" rows="3" maxlength="2000" placeholder="Anything you’d like to remember?">${esc(entry.note)}</textarea></label>`;
}
