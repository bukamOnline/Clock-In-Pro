import {start,commit,refresh,setLanguage} from './clock.js';
import {time,earnings,daysInWeek,money,duration,manualEntry,validateBackup} from './hours.mjs';
import {translations} from './languages.js';

const el = id => document.getElementById(id);
const value = id => el(id).value;
const text = (id,string) => {el(id).textContent = string};
const listen = (id,fn,event='click') => el(id).addEventListener(event,fn);
const fields = {userName:'user-name',hourlyRate:'hourly-rate',overtimeMultiplier:'overtime-multiplier',
  currencySymbol:'currency-symbol',standardHoursPerWeek:'std-work-hours',workWeekStartDay:'work-week-start',
  timeFormat:'time-format',darkMode:'dark-mode-toggle',incomeTaxRate:'income-tax-rate',
  socialSecurity:'social-security',medicare:'medicare',stateTax:'state-tax'};
let language = 'en', state, editing, saveTimer;
const t = key => translations[language][key] || translations.en[key] || key;
const cash = amount => money(amount,state.settings.currencySymbol);
const today = () => time.formatDateKey(new Date());
const month = date => [time.formatDateKey(time.startOfMonth(date)),time.formatDateKey(time.endOfMonth(date))];

function updateLanguage(code) {
  language = Object.hasOwn(translations,code) ? code : 'en';
  el('language-select').value = language;
  document.documentElement.lang = language;
  document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-lang]').forEach(element => {
    element.textContent = t(element.dataset.lang);
  });
  text('app-title',language === 'en' ? 'Online time tracker' : t('app-title'));
  if (editing) {
    text('save-entry-button',t('update-entry'));
    text('manual-title',t('edit'));
  }
  for (const id of ['view-privacy','view-terms']) {
    el(id).search = '?lang='+language+'&darkMode='+Boolean(state?.settings.darkMode);
  }
  const labels = {...translations[language]};
  const localized = {
    en: ['Saved in this browser','On break','Set rate'],
    fr: ['Enregistré ici','En pause','Tarif'], es: ['Guardado aquí','En pausa','Tarifa'],
    de: ['Lokal gespeichert','Pause','Lohn'], it: ['Dati locali','In pausa','Tariffa'],
    pt: ['Salvo aqui','Em pausa','Valor'], hi: ['इस ब्राउज़र में सहेजा गया','विराम','दर'],
    ar: ['محفوظ في هذا المتصفح','في استراحة','الأجر'], ru: ['Сохранено в браузере','Перерыв','Ставка'],
    zh: ['已保存在此浏览器','休息中','时薪']
  };
  const [local,paused,rate] = localized[language];
  text('local',local);
  Object.assign(labels,{paused,rate});
  if (language !== 'en') {

    text('report-heading',t('earnings-summary'));
  } else text('report-heading','Hours & pay');
  setLanguage(language,labels);
}
function alertUser(message) {
  text('app-error',message);
  if (message) el('app-error').scrollIntoView({block:'nearest'});
}
function notify(message) {
  clearTimeout(saveTimer);
  text('notice',message);
  el('notice').hidden = false;
  saveTimer = setTimeout(()=>{el('notice').hidden=true},3000);
}
async function run(action) {
  alertUser('');
  try {await action()} catch(error) {
    alertUser(error.message || t('error-occurred'));
  }
}
function route() {
  const key = location.hash.slice(1);
  const panel = ({add:'time-tracking',rate:'settings'})[key] || key;
  const target = el(panel+'-content') ? panel : 'dashboard';
  document.querySelectorAll('.tab-content').forEach(section=>{section.hidden = section.id !== target+'-content'});
  document.querySelectorAll('.tabs a').forEach(link => {
    if (link.hash === '#'+target) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  window.scrollTo({top:0,behavior:'instant'});
  alertUser('');
  if (key === 'rate') {
    el('hourly-rate').focus({preventScroll:true});
    el('hourly-rate').select();
  }
  if (key === 'add') el('entry-date').focus({preventScroll:true});
}
window.addEventListener('hashchange',route);
listen('language-select',()=>{
  updateLanguage(value('language-select'));
  try { localStorage.setItem('cip-language',language) } catch {}
},'change');

function draw(stateNow) {
  const previous = state;
  state = stateNow;
  if (!previous || JSON.stringify(previous.settings) !== JSON.stringify(state.settings)) {
    for(const [key,id] of Object.entries(fields)) {
      if(key === 'darkMode') el(id).checked = state.settings[key];
      else el(id).value = state.settings[key];
    }
    document.body.classList.toggle('dark',state.settings.darkMode);
    for (const id of ['view-privacy','view-terms']) el(id).search = '?lang='+language+'&darkMode='+state.settings.darkMode;
  }
  const now = new Date();
  const week = earnings(state,daysInWeek(now,state.settings));
  const monthly = earnings(state,month(now));
  text('total-week',duration(week.hours));
  text('week-overtime',duration(week.overtime));
  text('gross-week',cash(week.gross));
  text('week-net',cash(week.net));
  text('month-hours',duration(monthly.hours));
  text('month-overtime',duration(monthly.overtime));
  text('month-earnings',cash(monthly.gross));
  text('month-net',cash(monthly.net));
  text('current-rate',cash(state.settings.hourlyRate));
  if (language === 'en') document.querySelector('label[for="hourly-rate"]').textContent = 'Hourly rate ('+state.settings.currencySymbol+')';
  text('report-note',state.settings.hourlyRate ? 'Estimates include completed shifts at '+cash(state.settings.hourlyRate)+'/h.' :
    'Totals include completed shifts. Set your hourly rate to estimate earnings.');
  state.timeEntries.sort((a,b)=>Date.parse(b.clockIn) - Date.parse(a.clockIn));
  drawEntries('recent-entries',state.timeEntries.slice(0,5));
  drawAll();
  drawEarnings();
  drawDeductions();
}
function make(tag,content,cls) {
  const node = document.createElement(tag);
  if (content != null) node.textContent = content;
  if(cls) node.className = cls;
  return node;
}
function actionButton(key,fn,cls='text-link') {
  const button = make('button',t(key),cls);
  button.type = 'button';
  button.addEventListener('click',fn);
  return button;
}
function clockTime(e,field) {
  return time.formatStoredTime(e[field],state.settings.timeFormat,{timeZone:e.timeZone,utcOffsetMinutes:e[field+'OffsetMinutes'],locale:language});
}
function drawEntries(id,rows) {
  const list = el(id);
  list.replaceChildren();
  if (!rows.length) {
    const prompt = make('div',null,'empty');
    const link = make('a',t('manual-entry')+' →','text-link');
    link.href = '#add';
    prompt.append(make('p',t(id === 'recent-entries' ? 'no-recent-entries':'no-entries')));
    if (id==='recent-entries') prompt.append(link);
    list.append(prompt);
    return;
  }
  const date = new Intl.DateTimeFormat(language,{month:'short',day:'numeric',year:'numeric'});
  for(const e of rows) {
    const row = make('article',null,'entry');
    const desc = make('div');
    desc.append(make('strong',date.format(time.parseDateKey(e.date))));
    const breaks = e.breakDurationMinutes ? ' · '+t('break-duration')+' '+e.breakDurationMinutes+' '+t('minutes-short') : '';
    const day = time.formatStoredTimeForInput(e.clockOut,{timeZone:e.timeZone,utcOffsetMinutes:e.clockOutOffsetMinutes})
      < time.formatStoredTimeForInput(e.clockIn,{timeZone:e.timeZone,utcOffsetMinutes:e.clockInOffsetMinutes});
    desc.append(make('p',clockTime(e,'clockIn')+' – '+clockTime(e,'clockOut')+(day?' (+1d)':'')+breaks));
    if (e.notes) desc.append(make('p',e.notes,'notes'));
    const actions = make('div',null,'actions');
    actions.append(actionButton('edit',()=>edit(e)),actionButton('delete',()=>run(async()=>{
      if (!confirm(t('confirm-delete'))) return;
      await commit(({entries})=>entries.delete(e.id));
      if (editing?.id === e.id) clearForm();
      notify(t('entry-deleted'));
    }),'remove'));
    const hours = time.calculateWorkedHours(e);
    const length = make('b',duration(hours));
    length.title = hours.toFixed(2)+' h';
    row.append(desc,length,actions);
    list.append(row);
  }
}
function visibleEntries() {return state.timeEntries.filter(e=>e.date.startsWith(value('entries-month')))}
function drawAll() {
  if (!state) return;
  const rows = visibleEntries();
  drawEntries('time-entries-list',rows);
  el('csv').disabled = !rows.length;
  el('csv-all').disabled = !state.timeEntries.length;
}
listen('entries-month',drawAll,'input');
listen('show-all',()=>{el('entries-month').value='';drawAll()});

function addBreak(start='',end='') {
  const row = make('div',null,'break-entry');
  for (const [label,when] of [['break-start-time',start],['break-end-time',end]]) {
    const input = document.createElement('input');
    input.required = true;
    input.type = 'time';
    input.value = when;
    const wrapper = make('label',t(label).replace(' (Optional)',''));
    wrapper.append(input);
    row.append(wrapper);
  }
  row.append(actionButton('remove-break',()=>row.remove(),'remove'));
  el('breaks-container').append(row);
}
listen('add-break-btn',()=>addBreak());
function clearForm() {
  editing = null;
  el('manual-entry-form').reset();
  el('entry-date').value = today();
  el('breaks-container').replaceChildren();
  el('cancel-entry-button').hidden = true;
  text('save-entry-button',t('save-entry'));
  text('manual-title',t('manual-entry'));
}
function edit(e) {
  const convert = (stamp,offset) => time.formatStoredTimeForInput(stamp,{timeZone:e.timeZone,utcOffsetMinutes:offset});
  clearForm();
  editing = e;
  el('entry-date').value = e.date;
  el('clock-in-time').value = convert(e.clockIn,e.clockInOffsetMinutes);
  el('clock-out-time').value = convert(e.clockOut,e.clockOutOffsetMinutes);
  el('entry-notes').value = e.notes || '';
  for(const b of e.breaks) addBreak(convert(b.startTime,b.startOffsetMinutes),convert(b.endTime,b.endOffsetMinutes));
  text('save-entry-button',t('update-entry'));
  text('manual-title',t('edit'));
  el('cancel-entry-button').hidden = false;
  location.hash = 'time-tracking';
  route();
  el('entry-date').focus({preventScroll:true});
}
listen('cancel-entry-button',clearForm);
function form(id,handler) {
  listen(id,event=>{
    event.preventDefault();
    const submit = event.currentTarget.querySelector('[type=submit]');
    if (!state || submit.disabled) return;
    submit.disabled = true;
    run(handler).finally(()=>{submit.disabled=false});
  },'submit');
}
form('manual-entry-form',async()=>{
  const intervals = Array.from(document.querySelectorAll('.break-entry'),row=>Array.from(row.querySelectorAll('input'),e=>e.value));
  const entry = manualEntry(value('entry-date'), value('clock-in-time'),value('clock-out-time'),intervals,value('entry-notes').trim(),editing);
  if (editing && !state.timeEntries.some(e => JSON.stringify(e) === JSON.stringify(editing))) {
    throw Error('This entry changed in another tab. Cancel editing and open the latest entry.');
  }
  await commit(({entries})=>editing ? entries.put({...entry,id:editing.id}) : entries.add(entry));
  if(!entry.date.startsWith(value('entries-month'))) {el('entries-month').value='';drawAll()}
  clearForm();
  notify(t('entry-saved'));
});

function drawEarnings() {
  if (!state) return;
  const now = new Date(), period = value('earnings-period');
  const intervals = {week:daysInWeek(now,state.settings),month:month(now),year:[now.getFullYear()+'-01-01',now.getFullYear()+'-12-31'],
    custom:[value('start-date'),value('end-date')]};
  const [from,to] = intervals[period];
  el('custom-range').hidden = period !== 'custom';
  const invalid = !from || !to || from>to;
  el('earnings-report').hidden = invalid;
  text('range-error',invalid ? 'Choose a date range that ends on or after the first day.' : '');
  if (invalid) return;
  const report = earnings(state,[from,to]);
  const names = {'regular-hours':'regular','overtime-hours':'overtime','regular-pay':'base','overtime-pay':'extra',
    'gross-pay':'gross',tax:'tax',deductions:'other','net-pay':'net'};
  for (const [id,key] of Object.entries(names)) {
    text('summary-'+id,id.endsWith('hours') ? duration(report[key]) : cash(report[key]));
  }
}
for (const id of ['earnings-period','start-date','end-date']) listen(id,drawEarnings,'change');
for (const formId of ['tax-form','preferences']) {
  form(formId,async()=>{
    const updated = {...state.settings};
    for (const [key,id] of Object.entries(fields)) {
      const input = el(id);
      if(input.form.id !== formId) continue;
      updated[key] = input.type==='checkbox' ? input.checked : typeof updated[key]==='number' ? Number(input.value) : input.value.trim();
    }
    if(!updated.currencySymbol) throw Error('Enter a currency symbol.');
    updated.workWeekEndDay = (updated.workWeekStartDay+6)%7;
    await commit(({settings})=>settings.put({...updated,id:'userSettings'}));
    notify(t('settings-saved'));
  });
}
function drawDeductions() {
  el('custom-deductions-list').replaceChildren();
  for(const item of state.deductions) {
    const line = make('div',null,'pair');
    line.append(make('span',item.name+' · '+(item.type==='fixed'?cash(item.amount):item.amount+'%')),
      actionButton('delete',()=>run(async()=>{
        if (!confirm(t('confirm-delete'))) return;
        await commit(({deductions})=>deductions.delete(item.id));
        notify(t('deduction-deleted'));
      }),'remove'));
    el('custom-deductions-list').append(line);
  }
}
form('deduction-form',async()=>{
  const data = {name:value('deduction-name').trim(),amount:Number(value('deduction-amount')),type:value('deduction-type')};
  if (!data.name || data.amount>(data.type==='fixed'?1e8:100)) throw Error('Check the deduction name and amount.');
  await commit(({deductions})=>deductions.add(data));
  el('deduction-form').reset();
  notify(t('deduction-added'));
});

function download(filename,content,type) {
  const url = URL.createObjectURL(new Blob([content],{type}));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportCSV(entries) {
  const rows = [['Date','Clock in','Clock out','Time zone','Break minutes','Hours (decimal)','Notes','Start ISO','End ISO']];
  for(const e of entries) rows.push([e.date,clockTime(e,'clockIn'),clockTime(e,'clockOut'),e.timeZone || '',
    e.breakDurationMinutes,time.calculateWorkedHours(e).toFixed(4),e.notes,e.clockIn,e.clockOut]);
  function cell(value) {
    const clean = String(value ?? '').replace(/"/g,'""');
    return '"' + (/^\s*[=+\-@]/.test(clean) ? "'" : '') + clean + '"';
  }
  download('clock-in-pro-'+today()+'.csv','\uFEFF'+rows.map(row=>row.map(cell).join(',')).join('\r\n'),'text/csv;charset=utf-8');
}
listen('csv',()=>exportCSV(visibleEntries()));
listen('csv-all',()=>exportCSV(state.timeEntries));
listen('export-data',()=>{
  if(!state) return;
  const {timeEntries,settings,deductions} = state;
  download('work_hours_data.json',JSON.stringify({timeEntries,settings,deductions,exportDate:new Date().toISOString()},null,2),'application/json');
});
listen('import-file',()=>{el('import-data').disabled = !el('import-file').files.length},'change');
async function replace(data) {
  if (state.active) throw Error('Clock out before replacing your data.');
  if (!confirm(data ? 'Replace all local shifts, deductions and settings with this backup? Export a copy first if you need it.' : t('confirm-reset'))) return;
  await commit(({settings,entries,deductions})=>{
    settings.clear();
    entries.clear();
    deductions.clear();
    if(data) {
      settings.put({...data.settings,id:'userSettings'});
      for (const entry of data.timeEntries) entries.add(entry);
      for (const item of data.deductions) deductions.add(item);
    }
  });
  clearForm();
  el('import-file').value = '';
  el('import-data').disabled = true;
  el('entries-month').value = '';
  drawAll();
  notify(t(data?'data-imported':'data-reset'));
}
listen('import-data',()=>run(async()=>{
  const file=el('import-file').files[0];
  if(!file || file.size > 20*1024*1024) throw Error('Choose a Clock In Pro JSON file under 20 MB.');
  let data;
  try {data=validateBackup(JSON.parse(await file.text()))} catch {throw Error(t('invalid-file'))}
  await replace(data);
}));
listen('reset-data',()=>run(()=>replace(null)));

clearForm();
[el('start-date').value,el('end-date').value] = month(new Date());
let saved;
try {saved=localStorage.getItem('cip-language')} catch {}
updateLanguage(saved || 'en');
route();
await start(draw);
