import {time, duration, money, pay} from './hours.mjs';

const el = id => document.getElementById(id);
const form = el('calculator');
const kind = form.dataset.kind;
const weekly = kind === 'card';
const fields = Array.from(form.querySelectorAll('input'));
const outputs = Array.from(document.querySelectorAll('dd'));
const days = Array.from(document.querySelectorAll('.days .day:not(.headings)'));
const originalDay = time.formatDateKey(time.getWeekRange(new Date(),1,0).startOfWeek);
if(weekly) el('start-day').defaultValue = originalDay;
const print = el('print');

function shift(index='') {
  const from = el('start'+index).value, to = el('end'+index).value;
  const rest = Number(el('rest'+index).value);
  if (!from && !to && !rest && weekly) return null;
  if (!from || !to) throw Error('Enter both a clock-in and a clock-out time.');
  const minutes = (time.timeStringToMinutes(to)-time.timeStringToMinutes(from)+1440)%1440;
  if (minutes === 0) throw Error('Use two different times for shifts under 24 hours.');
  if (rest > minutes) throw Error('Break minutes cannot exceed the shift length.');
  return (minutes-rest)/60;
}
function calculate() {
  el('error').textContent = '';
  print.disabled = true;
  outputs.forEach(o=>o.textContent='—');
  const invalid = fields.find(input=>!input.validity.valid);
  const rate = Number(el('rate').value);
  const showPay = amount=>el('rate').value ? money(amount) : '—';
  try {
    let values;
    if (kind==='hours') {
      if(invalid) throw Error(invalid.validationMessage);
      const hours = shift();
      values = [duration(hours),hours.toFixed(2),duration(Number(el('rest').value)/60),showPay(hours*rate)];
    } else {
      const multiplier = Number(el('multiplier').value);
      let hours = 0, problem = '';
      if (weekly) {
        const first = el('start-day').value;
        days.forEach((day,index)=>{
          const date = time.parseDateKey(time.addDaysToDateKey(first,index));
          const name = date?.toLocaleDateString('en-US',{weekday:'short',day:'numeric',month:'short'}) || 'Day '+(index+1);
          day.querySelector('.day-name').textContent = name;
          day.querySelectorAll('input').forEach(input=>input.setAttribute('aria-label',name+' '+input.previousElementSibling.textContent));
          const total = day.querySelector('output');
          try {
            if (day.querySelector(':invalid')) throw Error('Check the times and break minutes.');
            const amount = shift(index);
            total.textContent = amount == null ? '—' : duration(amount);
            hours += amount || 0;
          } catch (error) {
            total.textContent = '—';
            problem ||= name+' · '+error.message;
          }
        });
      } else hours = Number(el('hours').value);
      if (problem || invalid) throw Error(problem || invalid.validationMessage);
      const overtime = Math.max(0,hours-Number(el('threshold').value));
      const result = pay(hours,overtime,{hourlyRate:rate,overtimeMultiplier:multiplier});
      values = weekly ? [duration(hours),hours.toFixed(2),duration(result.regular),duration(overtime),showPay(result.gross)]
        : [money(result.gross),money(result.base),duration(overtime),money(rate*multiplier),money(result.extra)];
    }
    outputs.forEach((o,i)=>o.textContent=values[i]);
    print.disabled=false;
  } catch(error) {
    el('error').textContent = error.message;
  }
}
form.addEventListener('submit',e=>{
  e.preventDefault();
  calculate();
  if (!print.disabled) document.querySelector('.result').scrollIntoView({block:'nearest'});
});
form.addEventListener('input',calculate);
form.addEventListener('reset',()=>setTimeout(calculate,0));
for (const btn of document.querySelectorAll('[data-multiplier]')) {
  btn.addEventListener('click',()=>{
    el('multiplier').value=btn.dataset.multiplier;
    calculate();
  });
}
el('repeat')?.addEventListener('click',()=>{
  if(!el('start0').value || !el('end0').value || !form.checkValidity()) {
    el('error').textContent = 'Enter a valid shift in the first row to copy it.';
    return;
  }
  for(let i=1;i<5;i++){
    const keys=['start','end','rest'];
    if(keys.every(key=>!el(key+i).value)) {
      keys.forEach(key=>{el(key+i).value = el(key+0).value});
    }
  }
  calculate();
});
print.onclick=()=>window.print();
calculate();
