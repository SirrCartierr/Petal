import {localDay, monthOf, format, fresh, validate, forecast, groups, multi, makeCalendarEvent, add} from './core.js';
import {icon as I} from './art.js';
import {page, daily, btn, round, brand, esc, dateFull, privacy, warning} from './views.js';
import {derive, seal, unseal} from './vault.js';

const $ = selector => document.querySelector(selector);
const app = $('#app'), sheet = $('#sheet'), toast = $('#toast');
const key = 'petal.tracker.v1';
const now = localDay();
const state = {data:fresh(), page:'Today', now, month:monthOf(now), selected:now, locked:false};
let vault = null, stored = null, saving = false, lastActivity=Date.now(), toastTimer;
const prefs = (name,label,value,max=365) => `<label class="field">${label}<input name="${name}" type="number" min="1" max="${max}" value="${value}" required></label>`;
const toggle = (name,label,checked) => `<label class="choice"><input type="checkbox" name="${name}" ${checked?'checked':''}>${label}</label>`;
const errorBox = '<p class="error" role="alert" hidden></p>';
const secret = (repeat=false) => `<label class="field">Passphrase<input type="password" autocomplete="${repeat?'new-password':'current-password'}" name="pass" required ${repeat?'minlength="10"':''}></label>
  ${repeat?'<label class="field">Confirm passphrase<input type="password" autocomplete="new-password" name="confirm" required minlength="10"></label><small>Use at least 10 characters. Save this somewhere safe. A lost passphrase can’t be recovered.</small>':''}`;

function render() {
  const focused=document.activeElement?.dataset?.action;
  state.locked=!!vault;
  app.innerHTML=page(state);
  if (focused) {
    const replacement=[...app.querySelectorAll('button')].find(b=>b.dataset.action===focused);
    replacement?.focus({preventScroll:true});
  }
}
function notify(text) {
  clearTimeout(toastTimer);
  toast.textContent=text;
  toast.classList.add('visible');
  toastTimer=setTimeout(()=>toast.classList.remove('visible'),3000);
}
function closeSheet() {
  sheet.close();
  sheet.replaceChildren();
  document.body.classList.remove('modal');
}
function modal(title,body,submitText,onSubmit,extra='',danger=false) {
  sheet.innerHTML=`<form><div class="sheet-head"><h2 id="sheet-title">${title}</h2>${round('close','X','Close','small')}</div>
    <div class="sheet-body">${body}</div>
    <div class="sheet-foot">${errorBox}<div class="actions">${extra}
    ${submitText ? `<button class="${danger?'danger':'primary'}" type="submit">${submitText}</button>` : btn('close','Done','primary')}</div></div></form>`;
  const form=sheet.querySelector('form');
  form.onsubmit=async e=>{
    e.preventDefault();
    if (!onSubmit || saving) return;
    const error=form.querySelector('.error');
    error.hidden=true;
    saving=true;
    form.querySelector('[type=submit]').disabled=true;
    try {
      await onSubmit(new FormData(form),form);
    } catch(err) {
      error.textContent=err.message;
      error.hidden=false;
    } finally {
      saving=false;
      form.querySelector('[type=submit]').disabled=false;
    }
  };
  document.body.classList.add('modal');
  if (!sheet.open) sheet.showModal();
  sheet.querySelector('.sheet-body').scrollTop=0;
  sheet.querySelector('.sheet-head button').focus({preventScroll:true});
}
function read() {
  try { return localStorage.getItem(key); }
  catch { throw new Error('Browser storage is blocked. Enable site data to save entries.'); }
}
function write(raw) {
  if (stored!==read()) throw new Error('Petal changed in another tab. Reload before saving.');
  try {
    if (raw===null) localStorage.removeItem(key);
    else localStorage.setItem(key,raw);
    stored=raw;
  } catch { throw new Error('Unable to save. Check browser storage and available space.'); }
}
async function commit(change,message,lock=vault) {
  const draft=structuredClone(state.data);
  change(draft);
  const checked=validate(draft);
  const raw=JSON.stringify(lock?await seal(checked,lock):checked);
  write(raw);
  state.data=checked;
  vault=lock;
  if (sheet.open) closeSheet();
  render();
  notify(message);
}
function go(tab,day=state.now) {
  closeSheet();
  state.page=tab;
  state.month=monthOf(day);
  state.selected=day;
  render();
  window.scrollTo(0,0);
}
function download(value,type,filename) {
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([value],{type}));
  a.download=filename;
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}

function period(day=state.now,existing) {
  const data=state.data;
  const first=!data.periods.length;
  const last=existing?.end||'';
  const input = (name,value,label) => `<label class="field">${label}<input type="date" name="${name}" min="1900-01-01" max="${state.now}" value="${value}" ${name==='start'?'required':''}></label>`;
  modal(existing?'Edit period':'Log period',`
    <p>${first?'Choose the first day of your most recent period. You can add earlier periods later.':'Record the first and last days of bleeding.'}</p>
    <div class="pair">${input('start',day,'First day')}${input('end',last,'Last day (optional)')}</div>
    <small>Leave the last day blank if you’re still bleeding or don’t remember. Only the first day will be marked as logged.</small>
    ${first?`<div class="pair">${prefs('cycle','Usual cycle (days)',data.cycle)}${prefs('length','Usual period (days)',data.length)}</div>
      <small>Count a cycle from one period start to the next. These defaults can be changed in Settings.</small>
      ${toggle('fertility','Show fertility estimates',data.fertility)}
      <p class="notice">${privacy} ${vault?'Passphrase protection is on.':'To encrypt entries, enable a passphrase in Settings.'}</p>`:''}
    <small>${warning}</small>`, 'Save period',fields=>commit(d=>{
      if (first) {
        d.cycle=Number(fields.get('cycle'));
        d.length=Number(fields.get('length'));
        d.fertility=fields.has('fertility');
      }
      if (existing) d.periods=d.periods.filter(p=>p.start!==existing.start);
      d.periods.push({start:fields.get('start'),end:fields.get('end')||null});
      d.preview=false;
    }, 'Period saved'),existing?btn('remove-period:'+day,I('Trash2',16)+'Delete','delete'):'');
  const start=sheet.querySelector('[name=start]'), end=sheet.querySelector('[name=end]');
  start.oninput=()=>end.min=start.value||'1900-01-01';
  start.oninput();
}
function log(day,chosen) {
  const prev=state.data.logs[day];
  const draft=structuredClone(prev||{});
  if (chosen) draft.mood=chosen;
  modal('Daily check-in', daily(day,draft)+
    '<small>Flow is part of this check-in. Use Log period to update cycle dates. The passphrase lock in Settings protects saved data.</small>', 'Save check-in', (fields,form)=>{
    const entry={};
    const selected=form.querySelector('.mood[aria-pressed=true]');
    if (selected) entry.mood=selected.dataset.action.split(':')[1];
    for (const choice of form.querySelectorAll('.chip[aria-pressed=true]')) {
      const {group,index}=choice.dataset;
      (entry[group] ||= []).push(groups[group][index]);
    }
    if (fields.get('note').trim()) entry.note=fields.get('note').trim();
    if (!Object.keys(entry).length) throw new Error('Choose an item or add a note to save.');
    return commit(d=>{d.logs[day]=entry;},'Check-in saved');
  }, prev?btn('remove-log:'+day,I('Trash2',16)+'Delete','delete'):'');
}
function settings() {
  const d=state.data;
  const option=(action,label,name)=>btn(action,I(name,18)+label+I('ChevronRight',17),'option');
  modal('Settings',`
    <h3>Cycle preferences</h3>
    <div class="pair">${prefs('cycle','Cycle length (days)',d.cycle)}${prefs('length','Period length (days)',d.length)}</div>
    ${toggle('learn','Adjust estimates using my history',d.learn)}
    ${toggle('fertility','Show fertility estimates',d.fertility)}
    ${d.periods.length?'':toggle('preview','Show a sample cycle on Today',d.preview)}
    <hr><h3>Privacy & data</h3><p>${privacy} There’s no account or cloud sync.</p>
    <p>${vault?'Your saved data is encrypted. Petal locks on reload and after 5 minutes of inactivity.':'Entries are unencrypted unless you set a passphrase. Use a private device and browser profile.'}</p>
    ${vault ? option('lock','Lock now','LockKeyhole')+option('change-pass','Change passphrase','LockKeyholeOpen')+option('disable-lock','Remove lock','LockKeyholeOpen'):
      option('change-pass','Set a passphrase','LockKeyhole')}
    ${option('backup','Export encrypted backup','Download')}${option('restore','Restore backup','Upload')}
    ${option('erase','Delete all data','Trash2')}
    <hr><small>Settings apply when you save. Opening another panel discards unsaved changes.</small>`,
    'Save settings',fields=>commit(data=>{
      data.cycle=Number(fields.get('cycle'));
      data.length=Number(fields.get('length'));
      data.learn=fields.has('learn');
      data.fertility=fields.has('fertility');
      data.preview=fields.has('preview');
    },'Settings saved'));
}
function passphrase(exporting) {
  modal(exporting?'Encrypted backup':'Protect your data',
    `<p>${exporting?'Choose a passphrase for this backup file. You’ll need it to restore the file.':'Petal will encrypt your saved entries in this browser and lock on reload or after 5 minutes of inactivity.'}</p>${secret(true)}`,
    exporting?'Download backup':'Save passphrase',async fields=>{
      if (fields.get('pass')!==fields.get('confirm')) throw new Error('The passphrases don’t match.');
      const protection=await derive(fields.get('pass'));
      if (!exporting) return commit(()=>{},'Passphrase saved',protection);
      const contents=await seal(state.data,protection);
      download(JSON.stringify(contents),'application/json','petal-backup-'+state.now+'.json');
      closeSheet();
      notify('Encrypted backup prepared');
    });
}
function restore() {
  modal('Restore backup',`<p>Choose an encrypted backup and enter its passphrase. Restoring replaces all entries on this device and enables the backup passphrase as your new lock.</p>
    <label class="field">Backup file<input type="file" accept=".json,application/json" name="backup" required></label>
    ${secret()}<label class="choice"><input type="checkbox" required>I want to replace my current data.</label>`,
    'Restore and replace',async fields=>{
      const file=fields.get('backup');
      if (file.size>10*1024*1024) throw new Error('This file is too large. Select a Petal backup smaller than 10 MB.');
      let contents;
      try {contents=JSON.parse(await file.text());} catch {throw new Error('Unable to read this backup file.');}
      const result=await unseal(contents,fields.get('pass'));
      const data=validate(result.data);
      await commit(d=>Object.assign(d,data),'Backup restored',result.vault);
      go('Today');
    });
}
function erase() {
  modal('Delete all data?',`<p>This permanently removes every period, check-in, preference and lock from this browser. Files exported to other locations will remain.</p>
    <label class="field">Type DELETE to confirm<input name="confirm" autocomplete="off" required></label>`,
    'Delete all',fields=>{
      if (fields.get('confirm')!=='DELETE') throw new Error('Type DELETE in capital letters.');
      write(null);
      location.reload();
    },btn('close','Cancel','soft'),true);
}
function pickMonth() {
  const months=Array.from({length:12},(_,i)=>{
    const month=String(i+1).padStart(2,'0');
    return `<option value="${month}" ${state.month.slice(5,7)===month?'selected':''}>${format('2020-'+month+'-01',{month:'long'})}</option>`;
  });
  modal('Jump to month',`<div class="pair"><label class="field">Month<select name="month">${months.join('')}</select></label>
    <label class="field">Year<input type="number" name="year" value="${state.month.slice(0,4)}" min="1900" max="9998" required></label></div>`,
    'Show month',fields=>{
      state.month=Number(fields.get('year'))+'-'+fields.get('month')+'-01';
      state.selected=state.month===monthOf(state.now)?state.now:state.month;
      closeSheet();
      render();
    });
}
function reminders() {
  const f=forecast(state.data,state.now);
  if (!f.next || f.overdue) {
    modal('Reminders','<p>Log your latest period to create a personal calendar reminder for the next estimate.</p>',null,null,btn('period:','Log period','soft'));
    return;
  }
  const opts=[0,1,2,3,5,7].filter(n=>n<=f.remaining).map(n=>`<option value="${n}">${n===0?'On the day':n===1?'1 day before':n+' days before'} · ${dateFull(add(f.next,-n))}</option>`).join('');
  modal('Period reminder',`<p>Your next period is estimated around <strong>${dateFull(f.next)}</strong>.</p>
    <label class="field">Check-in date<select name="lead">${opts}</select></label>
    <p>Import this one-time event into your calendar and set an alert there. It will appear as “Personal check-in”. Calendar apps may sync events to shared devices.</p>
    <small>Petal won’t send notifications or update the event if your dates change.</small>`,
    'Download calendar event',fields=>{
      download(makeCalendarEvent(f.next,Number(fields.get('lead'))),'text/calendar','personal-check-in.ics');
      closeSheet();
      notify('Open the file in your calendar app');
    });
}
function about() {
  const f=forecast(state.data,state.now);
  modal('How estimates work',`
    ${!f.latest?'<p>Log a period to get personal estimates. Sample dates on Today are for illustration only.</p>':''}
    <h3>Cycle days</h3><p>Day 1 is the first day of a period. Petal estimates the next start by adding your usual cycle length to your last start date.</p>
    <p>With history enabled, Petal uses the rounded average of up to six recent intervals and six periods with recorded end dates. Gaps in your log can skew estimates.</p>
    <p>Current settings and history give a ${f.cycle}-day cycle and ${f.length}-day period. Predictions pause when a start is overdue.</p>
    <h3>Fertility & phases</h3><p>Petal estimates ovulation 14 days before a predicted period and highlights that day and the five days before. Phases are calendar estimates only. Timing can shift each cycle, even with regular periods.</p>
    <p>Petal hides fertility estimates for cycles outside 21–35 days, recent cycle lengths varying by more than seven days, or potential overlap with bleeding. These are app rules, not medical thresholds. Turn estimates off in Settings if they don’t apply to you.</p>
    <p class="notice">${warning} If you have concerns, speak with a healthcare professional.</p>
    <p><a href="https://www.nhs.uk/conditions/periods/fertility-in-the-menstrual-cycle/" rel="noopener noreferrer" target="_blank">NHS guide to periods and fertility ↗</a></p>`);
}

function updateMessage() {
  if (!$('#message')) return;
  const preview=[...document.querySelectorAll('.share-line:checked')].map(item=>item.value);
  preview.push($('#message').value.trim());
  const text=preview.filter(Boolean).join('\n');
  $('#preview').textContent=text||'Choose a detail or write a message.';
  document.querySelectorAll('[data-action=copy],[data-action=share]').forEach(b=>b.disabled=!text);
}

async function action(button) {
  const [a,arg]=button.dataset.action.split(':');
  const data=state.data;
  if (saving) return;
  switch(a) {
    case 'nav': go(arg); break;
    case 'jump': go('Calendar',arg); break;
    case 'close': closeSheet(); break;
    case 'pick-month': pickMonth();break;
    case 'month': {
      const m=Number(arg)?monthOf(state.month,Number(arg)):monthOf(state.now);
      if (m<'1900-01-01'||m>='9999-01-01') return;
      state.month=m;
      if (state.page==='Calendar') state.selected=m===monthOf(state.now)?state.now:m;
      render();
      break;
    }
    case 'day':
      if (state.page==='Today') go('Calendar',arg);
      else {
        state.selected=arg;
        state.month=monthOf(arg);
        render();
      }
      if (matchMedia('(max-width: 800px)').matches) $('.detail').scrollIntoView({block:'nearest'});
      break;
    case 'period': period(arg||state.now); break;
    case 'edit': period(arg,data.periods.find(p=>p.start===arg));break;
    case 'remove-period':
      modal('Delete period?',`<p>Delete the period starting ${dateFull(arg)}? Daily logs will stay in your journal.</p>`,'Delete period',
        ()=>commit(d=>{d.periods=d.periods.filter(p=>p.start!==arg);},'Period deleted'),btn('edit:'+arg,'Cancel','soft'),true);
      break;
    case 'remove-log':
      modal('Delete check-in?',`<p>This will delete all notes and check-in details for ${dateFull(arg)}.</p>`, 'Delete check-in',
        ()=>commit(d=>{delete d.logs[arg];},'Check-in deleted'),btn('close','Cancel','soft'),true);
      break;
    case 'log': log(arg); break;
    case 'mood':
      if (!sheet.open) {
        saving=true;
        try {
          await commit(d=>{
            const entry=d.logs[state.now] ||= {};
            if (entry.mood===arg) delete entry.mood;
            else entry.mood=arg;
            if (!Object.keys(entry).length) delete d.logs[state.now];
          },data.logs[state.now]?.mood===arg?'Mood cleared':'Mood saved');
        } finally { saving=false; }
        break;
      }
      // Inside the check-in form, mood changes stay in the draft until Save.
      toggleOption(button,false);
      break;
    case 'chip': toggleOption(button,multi.includes(button.dataset.group)); break;
    case 'about': about(); break;
    case 'sample':
      modal('Sample cycle',`<p>This example shows a 28-day cycle. Dates and predictions on Today are fictional until you log a period. Your daily check-ins are always saved separately.</p>`,
        'Log period',()=>period(), btn('no-preview','Hide sample','soft'));
      break;
    case 'no-preview': await commit(d=>{d.preview=false;},'Sample hidden');break;
    case 'settings': settings();break;
    case 'reminders': reminders();break;
    case 'change-pass': passphrase(false);break;
    case 'disable-lock':
      modal('Remove lock?','<p>Anyone with access to this browser profile will be able to view your records. Saved data will no longer be encrypted.</p>',
        'Remove lock',()=>commit(()=>{},'Lock removed',null),btn('close','Cancel','soft'),true);
      break;
    case 'lock': location.reload(); break;
    case 'backup': passphrase(true);break;
    case 'restore': restore();break;
    case 'erase': erase();break;
    case 'copy':
      try {await navigator.clipboard.writeText($('#preview').textContent); notify('Message copied');}
      catch {notify('Select the preview text and copy it manually.');}
      break;
    case 'share':
      try {await navigator.share({text:$('#preview').textContent});}
      catch(err) {if(err.name!=='AbortError') notify('Couldn’t share. Try copying the message.');}
      break;
  }
}
function toggleOption(button, multiple) {
  const selected=button.getAttribute('aria-pressed')==='true';
  if (!multiple) button.parentNode.querySelectorAll('button').forEach(item=>item.setAttribute('aria-pressed','false'));
  button.setAttribute('aria-pressed',String(!selected));
}
function start() {
  try {
    stored=read();
    if (!stored) return render();
    const parsed=JSON.parse(stored);
    if (parsed.petal==='locked-v1') {
      app.innerHTML=`<main class="center"><form class="card unlock"><div class="brand">${brand}</div><h1>Welcome back</h1>
        ${secret()}${errorBox}<button class="primary" type="submit">${I('LockKeyholeOpen',18)}Unlock</button>
        ${btn('erase','Reset and delete data','link')}</form></main>`;
      $('.unlock').onsubmit=async e=>{
        e.preventDefault();
        const form=e.currentTarget;
        if (saving) return;
        saving=true;
        try {
          const result=await unseal(parsed,form.pass.value);
          state.data=validate(result.data);
          vault=result.vault;
          render();
        } catch(err) {
          form.querySelector('.error').hidden=false;
          form.querySelector('.error').textContent=err.message;
        } finally {saving=false;}
      };
    } else {
      state.data=validate(parsed);
      render();
    }
  } catch(err) {
    app.innerHTML=`<main class="center"><div class="card"><h2>Couldn’t load your data</h2>
      <p>${esc(err.message)} Check your browser settings and device date, then reload. No entries were changed.</p>
      ${stored?btn('erase','Reset and delete data','delete'):''}</div></main>`;
  }
}

document.addEventListener('click',e=>{
  if (e.target===sheet && !saving) closeSheet();
  const b=e.target.closest('[data-action]');
  if (b) action(b).catch(err=>notify(err.message));
});
sheet.addEventListener('cancel',e=>{e.preventDefault(); if(!saving) closeSheet();});
app.addEventListener('input',updateMessage);
window.addEventListener('storage',e=>{
  if (e.key===key || e.key===null) location.reload();
});
function checkTime() {
  if (vault && Date.now()-lastActivity>=300000) { location.reload(); return; }
  if (localDay()!==state.now && !sheet.open && !saving && $('header')) {
    const previous=state.now;
    state.now=localDay();
    if (state.selected===previous) state.selected=state.now;
    if (state.month===monthOf(previous)) state.month=monthOf(state.now);
    if (state.page!=='Partner') render();
    else notify('A new day has started. Reopen Partner to refresh the dates.');
  }
}
for (const evt of ['pointerdown','keydown','input','wheel']) {
  document.addEventListener(evt,()=>{checkTime();lastActivity=Date.now();},{passive:true});
}
window.addEventListener('pageshow',checkTime);
document.addEventListener('visibilitychange',checkTime);
setInterval(checkTime,15000);
start();
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(()=>console.warn('Offline mode unavailable.'));
