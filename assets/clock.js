import {time, earnings, daysInWeek, money, duration} from './hours.mjs';
import {read, write, record, onChange} from './store.js';

const el = id => document.getElementById(id);
const clock = document.querySelector('.clock-card');
const full = document.body.classList.contains('tracker');
let state, busy = false, messages = {}, locale = 'en-US', stamp = '';
let onUpdate = () => {};
const label = (key, fallback) => messages[key] || fallback;
const pad = n => String(n).padStart(2,'0');
const paused = active => active?.breaks.at(-1)?.endTime === null;

function tick() {
  if (!state) return;
  const now = new Date();
  const {settings,active} = state;
  const today = time.formatDateKey(now);
  if (stamp !== today) {
    el('date-text').textContent = new Intl.DateTimeFormat(locale,{weekday:'short',month:'short',day:'numeric',year:'numeric'}).format(now);
    stamp = today;
    summary(now);
    onUpdate(state);
  }
  let hours = now.getHours(), minutes = now.getMinutes(), seconds = now.getSeconds(), period = '';
  if (active) {
    const until = paused(active) ? active.breaks.at(-1).startTime : now;
    const elapsed = Math.max(0, Math.floor((new Date(until) - Date.parse(active.clockIn) - time.calculateBreakDurationMs(active.breaks))/1000));
    hours = Math.floor(elapsed/3600);
    minutes = Math.floor(elapsed/60)%60;
    seconds = elapsed%60;
  } else if (settings.timeFormat !== '24') {
    period = hours >= 12 ? 'PM' : 'AM';
    hours = hours%12 || 12;
  }
  el('current-time').textContent = [hours,minutes,seconds].map(pad).join(':');
  el('period').textContent = period;
}
function summary(now) {
  const {settings} = state;
  const report = earnings(state,daysInWeek(now,settings));
  el('week-hours').textContent = duration(report.hours);
  el('week-earnings').textContent = money(report.gross, settings.currencySymbol);
  el('rate-label').textContent = settings.hourlyRate ? money(settings.hourlyRate,settings.currencySymbol)+'/h' : label('rate','Set rate');
  el('week-label').textContent = label('current-week','This week');
  el('pay-label').textContent = label('gross-earnings','Est. earnings');
}
function render() {
  const {active,settings} = state;
  const resting = paused(active);
  if (active) clock.dataset.mode = resting ? 'break' : 'on';
  else delete clock.dataset.mode;
  el('status-message').textContent = resting ? label('paused','On break') : active ? label('clocked-in','Clocked in') : label('clocked-out','Clocked out');
  el('clock-label').textContent = active ? label('clock-out','Clock out') : label('clock-in','Clock in');
  el('pause-btn').hidden = !active;
  el('pause-btn').textContent = resting ? label('resume','Resume') : label('pause','Pause');
  el('shift-info').hidden = !active;
  el('shift-info').textContent = active ? label('clock-in-time','Clocked in') + ' · ' +
    time.formatStoredTime(active.clockIn,settings.timeFormat,{timeZone:active.timeZone,locale}) : '';
  el('add-manual').textContent = label('manual-entry','Add time manually');
  el('clock-btn').disabled = busy;
  stamp = '';
  tick();
}
export function setLanguage(language,labels) {
  messages = labels;
  locale = language;
  if (state) render();
}
export async function refresh() {
  try {
    state = await read();
    render();
  } catch (error) {
    const warning = document.getElementById('app-error') || el('clock-error');
    warning.textContent = 'Cannot open your time records. Enable browser storage and reload to use the tracker.';
    console.error(error);
  }
}
export async function commit(action) {
  await write(state.revision,action);
  await refresh();
}
async function punch(action) {
  if (!state || busy) return;
  busy = true;
  const finished = action === 'clock' && state.active;
  el('clock-btn').disabled = el('pause-btn').disabled = true;
  el('clock-error').textContent = '';
  try {
    await commit(record(state,action));
    if (finished) {
      el('status-message').textContent = label('entry-saved','Shift saved');
      setTimeout(()=>{if (!state.active) el('status-message').textContent = label('clocked-out','Clocked out')},2800);
    }
  } catch (error) {
    el('clock-error').textContent = error.message;
    await refresh();
  } finally {
    busy = false;
    el('clock-btn').disabled = el('pause-btn').disabled = false;
  }
}
export function start(handler) {
  if (handler) onUpdate = handler;
  el('clock-btn').addEventListener('click',()=>punch('clock'));
  el('pause-btn').addEventListener('click',()=>punch('pause'));
  onChange(refresh);
  setInterval(tick,1000);
  return refresh();
}
if (!full) start();
