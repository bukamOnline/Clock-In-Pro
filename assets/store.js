// The WebView's IndexedDB schema and JSON backup format. Active shifts are stored
// alongside preferences so finishing a shift and saving the entry are atomic.
import {defaults,time,validateEntry} from './hours.mjs';
const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('clock-in-pro') : null;
let database;
function open() {
  if (!database) database = new Promise((resolve,reject) => {
    const request = indexedDB.open('WorkHoursTrackerDB',1);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const [name,fields] of [['timeEntries',['date','clockIn','clockOut']],['deductions',['name','type']]]) {
        const store = db.createObjectStore(name,{keyPath:'id',autoIncrement:true});
        fields.forEach(key => store.createIndex(key,key));
      }
      db.createObjectStore('settings',{keyPath:'id'});
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  return database;
}
export function onChange(refresh) {
  channel?.addEventListener('message',refresh);
  window.addEventListener('pageshow',e => {if(e.persisted) refresh()});
  document.addEventListener('visibilitychange',() => {if(!document.hidden) refresh()});
}

export async function read() {
  const db = await open();
  return new Promise((resolve,reject) => {
    const tx = db.transaction(['settings','timeEntries','deductions']);
    const prefs = tx.objectStore('settings');
    const settings = prefs.get('userSettings'), active = prefs.get('active'), revision = prefs.get('revision');
    const entries = tx.objectStore('timeEntries').getAll(), deductions = tx.objectStore('deductions').getAll();
    tx.oncomplete = () => resolve({settings:{...defaults,...settings.result}, active:active.result,
      revision:revision.result?.value || 0, timeEntries:entries.result, deductions:deductions.result});
    tx.onabort = () => reject(tx.error);
  });
}

// Serialize writes across tabs. An outdated view cannot overwrite a more recent clock-out.
export async function write(revision, action) {
  const db = await open();
  await new Promise((resolve,reject) => {
    const tx = db.transaction(['settings','timeEntries','deductions'],'readwrite');
    const settings = tx.objectStore('settings');
    const check = settings.get('revision');
    check.onsuccess = () => {
      try {
        if ((check.result?.value || 0) !== revision) throw new Error('Your data changed in another tab. Review it and try again.');
        action({settings,entries:tx.objectStore('timeEntries'),deductions:tx.objectStore('deductions')});
        settings.put({id:'revision',value:revision+1});
      } catch(error) {tx.abort(); reject(error)}
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(new Error('Could not save. Check browser storage and available space.'));
  });
  channel?.postMessage('saved');
}

export function record({active}, action, now = new Date()) {
  const iso = now.toISOString(), offset = now.getTimezoneOffset();
  return ({settings, entries}) => {
    if (!active) {
      settings.put({id:'active',clockIn:iso,clockInOffsetMinutes:offset, date:time.formatDateKey(now),
        timeZone:time.getUserTimeZone(), breaks:[],notes:''});
      return;
    }
    const shift = {...active, breaks:active.breaks.map(b => ({...b}))};
    const last = shift.breaks.at(-1);
    if (last && !last.endTime) {
      if (iso === last.startTime) shift.breaks.pop();
      else Object.assign(last,{endTime:iso,endOffsetMinutes:offset});
    } else if (action === 'pause') {
      shift.breaks.push({startTime:iso,startOffsetMinutes:offset,endTime:null});
    }
    if (action === 'pause') settings.put(shift);
    else {
      entries.add(validateEntry({...shift,clockOut:iso,clockOutOffsetMinutes:offset}));
      settings.delete('active');
    }
  };
}
