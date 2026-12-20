import assert from 'node:assert/strict';
import {readFileSync as read, existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {defaults,earnings,manualEntry,time,validateBackup} from '../assets/hours.mjs';
import {record} from '../assets/store.js';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
process.env.TZ = 'America/Toronto';
const shift = (date,from='09:00',to='17:00',breaks=[]) => manualEntry(date,from,to,breaks,'');
assert.equal(time.calculateWorkedHours(shift('2026-12-14','22:00','06:00',[['23:50','00:20'],['03:00','03:15']])),7.25);
assert.equal(time.calculateWorkedHours(shift('2026-12-14','00:00','08:00')),8);
assert.equal(time.calculateWorkedHours(shift('2026-03-08','01:00','04:00')),2);
assert.equal(time.calculateWorkedHours(shift('2026-11-01','00:00','04:00')),5);
assert.throws(()=>shift('2026-03-08','02:15','06:30'),/clock change/);
assert.throws(()=>shift('2026-12-14','08:00','17:00',[['12:00','13:00'],['12:45','13:15']]),/overlap/);
assert.throws(()=>shift('2026-12-14','08:00','17:00',[['07:00','09:00']]),/within/);
assert.throws(()=>shift('2026-12-14','08:00','08:00'),/after/);
const state = {
  timeEntries:['28','29','30','31'].map(d=>shift('2026-12-'+d)).concat(
    shift('2027-01-01'),shift('2027-01-02','09:00','12:00'),shift('2027-01-04')),
  deductions:[{name:'Fixed',type:'fixed',amount:8},{name:'Percent',type:'percentage',amount:5}],
  settings:{...defaults,workWeekStartDay:1,hourlyRate:20,incomeTaxRate:10}
};
const report=earnings(state,['2026-12-28','2027-01-03']);
assert.equal(report.gross,890);
assert.equal(report.net,748.5);
assert.equal(report.overtime,3);
assert.equal(earnings(state,['2027-01-02','2027-01-02']).gross,90);
assert.equal(earnings(state,['2027-01-01','2027-01-31']).gross,410);
assert.deepEqual(validateBackup(JSON.parse(JSON.stringify(state))),state);
assert.throws(()=>validateBackup({...state,timeEntries:[{clockIn:'bad'}]}));
let active, finished;
const stores = {settings:{put:a=>active=a,delete:()=>active=null}, entries:{add:e=>finished=e}};
for(const [key,date] of [['clock','2026-12-01T23:00'],['pause','2026-12-02T00:30'],['clock','2026-12-02T01:00']]) {
  record({active},key,new Date(date))(stores);
}
assert.equal(finished.date,'2026-12-01');
assert.equal(finished.breakDurationMinutes,30);
assert.equal(time.calculateWorkedHours(finished),1.5);
assert.equal(active,null);
console.log('Passed shift, break, daylight saving, weekly overtime, pay, backup and pause checks.');
const protectedFiles = {
  'privacy.html':'efe2da50301d9eee0e204159e7043852db591c09c26efed222d27f567028a174',
  'terms.html':'0c973a27a5f151625642d9fb3b734f3fa46a345f4fece257991dd538f132fef0'
};
for (const [file,digest] of Object.entries(protectedFiles)) {
  assert.equal(createHash('sha256').update(read(file)).digest('hex'),digest,file+' changed');
}
const home = read('index.html','utf8');
for (const tag of ['google-site-verification','msvalidate.01']) {
  assert(home.includes('<meta name="'+tag+'" content="'),tag+' missing');
}
const indexNowKey = 'a9327278a87a4555a186c61d935565a0';
assert.equal(read(indexNowKey+'.txt','utf8'),indexNowKey);
const map = read('sitemap.xml','utf8');
const urls = [...map.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
assert.equal(urls.length,5);
const seen = new Set();
for(const url of urls) {
  const path = new URL(url).pathname;
  const html = read('.'+path+'index.html','utf8');
  assert(html.includes('rel="canonical" href="'+url+'"'));
  assert(!html.includes('noindex') && !html.includes('{{'));
  assert.equal([...html.matchAll(/<h1\b/g)].length,1);
  assert.equal([...html.matchAll(/<meta name="description"/g)].length,1);
  const title = html.match(/<title>(.*)<\/title>/)[1];
  assert(!seen.has(title));
  seen.add(title);
  const ids = Array.from(html.matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  for(const [,file] of html.matchAll(/(?:href|src)="(\/[^"?#]*)/g)) assert(existsSync('.'+file),file);
}
console.log('Passed five page checks, verification tags, IndexNow, sitemap, metadata, structured data, internal links and legal file checks.');
process.exit(0);
