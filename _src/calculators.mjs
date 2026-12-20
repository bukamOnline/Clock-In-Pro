const rate = '<label>Hourly rate ($)<input id="rate" type="number" min="0" max="1000000" step=".01" placeholder="Optional" inputmode="decimal"></label>';
const threshold = '<label>Overtime after (hours)<input id="threshold" type="number" min="0" max="168" step=".01" value="40" required inputmode="decimal"></label>';
const multiplier = '<label>Overtime multiplier<input id="multiplier" type="number" min="1" max="100" step=".01" value="1.5" required inputmode="decimal"></label>';
function shift(index) {
  const single = index === undefined;
  const prefix = single ? '' : 'Day '+(index+1)+' ';
  const input = (label, type, id, more='') => `<label><span>${label}</span><input type="${type}" aria-label="${prefix}${label}" id="${id}${index??''}" ${more}></label>`;
  return `<div class="${single?'single':'day'}">
    ${single?'':'<strong class="day-name">Day '+(index+1)+'</strong>'}
    ${input('Clock in','time','start',single?'value="09:00" required':'')}
    ${input('Clock out','time','end',single?'value="17:00" required':'')}
    ${input('Break (min)','number','rest','min="0" step="1" max="1439" inputmode="numeric" '+ (single?'value="30"':'placeholder="0"'))}
    ${single?rate:'<output class="day-total" aria-label="Day '+(index+1)+' total">—</output>'}
  </div>`;
}
export const calculators = [
  {
    slug:'work-hours-calculator',icon:'watch',kind:'hours',name:'Work hours calculator',
    title:'Work Hours Calculator with Breaks & Lunch | Clock In Pro',
    description:'Calculate hours worked between two times, subtract unpaid breaks and see decimal hours and gross pay. Works for shifts that cross midnight.',
    teaser:'Subtract lunch and breaks from a shift, including overnight hours.',
    heading:'Work hours calculator with breaks',
    lead:'Find your paid hours for one shift. Enter your start and end times, then subtract any unpaid lunch or breaks.',
    fields:shift(),
    results:['Hours worked','Decimal hours','Unpaid break','Estimated gross pay'],
    note:'An end time earlier than the start rolls into the next day. Enter only unpaid break minutes.',
    how:'How to calculate hours worked',
    body:`<p>Count the minutes between clock-in and clock-out. Subtract your unpaid break minutes, then divide by 60 to get decimal hours. For pay, multiply the unrounded hours by your hourly rate.</p>
      <h3>What is 9 to 5 with a 30-minute lunch?</h3>
      <p>From 9:00 AM to 5:00 PM is 480 minutes. After a 30-minute lunch you have 450 paid minutes, or 7 hours 30 minutes. On a decimal timesheet that’s 7.50 hours. At $20 an hour, the shift pays $150 before deductions.</p>
      <h3>What if my shift ends after midnight?</h3>
      <p>For a 10 PM to 6 AM shift, the calculator adds two hours before midnight and six after. A 45-minute break leaves 7 hours 15 minutes, or 7.25 hours. This quick calculation assumes a 24-hour day. Use the <a href="/app/#add">dated shift form</a> for a daylight saving change.</p>
      <h3>Minutes to decimal hours</h3>
      <p>Divide the minutes by 60. For quick reference, 6 minutes is 0.10 hours, 15 is 0.25, 30 is 0.50 and 45 is 0.75. For several days, try the <a href="/time-card-calculator/">weekly time card calculator</a>.</p>`
  },{
    slug:'time-card-calculator',icon:'card',kind:'card',name:'Time card calculator',
    title:'Free Time Card Calculator with Breaks & Overtime | Clock In Pro',
    description:'Add up a weekly timesheet with lunch breaks, overtime and estimated pay. Enter seven days of clock-in and clock-out times, then print your time card or save a PDF.',
    teaser:'Total a week of shifts and print your timesheet with estimated pay.',
    heading:'Weekly time card calculator',
    lead:'Build a free seven-day timesheet with breaks and overtime. Print your hours or save a PDF from your browser.',
    fields:`<div class="field-grid"><label>Week starting<input id="start-day" type="date" required></label>${rate}${threshold}${multiplier}</div>
      <div class="days"><div class="day headings" aria-hidden="true"><span>Day</span><span>Clock in</span><span>Clock out</span><span>Break (min)</span><span>Hours</span></div>
      ${Array.from({length:7},(_,i)=>shift(i)).join('\n')}</div>
      <button type="button" class="text-link" id="repeat">Copy first shift to next 4 empty days</button>`,
    results:['Total hours','Decimal hours','Regular hours','Overtime hours','Estimated gross pay'],
    note:'Leave days off blank. Shifts ending after midnight count on their start day. Use one row per shift day.',
    how:'How to total a weekly timesheet',
    body:`<p>Choose your first workday. Enter each shift and total unpaid break minutes, then check the daily hours. The calculator adds the paid minutes across all seven days and applies your overtime threshold once for the week.</p>
      <h3>Sample time card with lunch and overtime</h3>
      <p>Work 8:30 AM to 5:00 PM with a 30-minute unpaid lunch for five days and you have 40 paid hours. Add three hours on Saturday for 43 total. With a $20 rate, a 40-hour threshold and a 1.5 multiplier, that’s $800 regular pay plus $90 overtime, or $890 gross.</p>
      <h3>How do I save or print my time card?</h3>
      <p>Choose Print time card and select your printer or Save as PDF if your device offers it. This worksheet clears when you leave. The <a href="/app/">personal time tracker</a> saves multiple shifts per day, individual breaks and notes in this browser.</p>
      <h3>Which hours go into overtime?</h3>
      <p>The weekly calculator applies one multiplier to hours above your chosen threshold. If you already have the weekly total, use the <a href="/overtime-calculator/">overtime calculator</a> to compare rates.</p>`
  },{
    slug:'overtime-calculator',icon:'coin',kind:'overtime',name:'Overtime calculator',
    title:'Overtime Calculator for Time and a Half | Clock In Pro',
    description:'Calculate weekly overtime pay at time and a half, double time or a custom multiplier. See your overtime rate, regular pay, extra hours and total gross pay.',
    teaser:'Compare regular pay, time and a half, and double time.',
    heading:'Overtime pay calculator',
    lead:'Find your overtime rate and estimated weekly pay. Use time and a half, double time or your own multiplier.',
    fields:`<div class="field-grid">${rate.replace('placeholder="Optional"','value="20" required')}
       <label>Weekly hours worked<input type="number" min="0" max="168" step=".01" id="hours" value="43" required inputmode="decimal"></label>
       ${threshold}${multiplier}</div>
       <div class="actions"><button class="btn small soft" type="button" data-multiplier="1.5">Time and a half</button><button class="btn small soft" type="button" data-multiplier="2">Double time</button></div>`,
    results:['Estimated gross pay','Regular pay','Overtime hours','Overtime rate','Overtime pay'],
    note:'Use paid hours after unpaid breaks. Set the weekly threshold and multiplier that apply to your schedule.',
    how:'How to calculate overtime pay',
    body:`<p>Subtract the weekly threshold from total paid hours. If the result is positive, those are overtime hours. Multiply them by your hourly rate and your overtime multiplier, then add regular pay.</p>
      <h3>What is time and a half for $20 an hour?</h3>
      <p>At 1.5 times $20, the overtime rate is $30 an hour. With 43 hours and a 40-hour threshold you earn $800 for the first 40 hours and $90 for the last three. The total is $890 before deductions.</p>
      <h3>How much is double time?</h3>
      <p>Double time uses a 2.0 multiplier. At $20 per hour, three hours at double time pay $120, bringing the same week to $920. Use the buttons above to compare both examples.</p>
      <h3>Can I use a different workweek?</h3>
      <p>Yes. The threshold and multiplier are editable examples. This tool models one weekly rule. It doesn’t determine eligibility or apply daily, holiday or combined premiums. Use the <a href="/work-hours-calculator/">work hours calculator</a> to convert minutes to decimal hours first.</p>`
  }
];

for (const c of calculators) {
  c.html = `<div class="wrap calc-shell">
    <div class="crumb"><a href="/">Clock In Pro</a> {{icon:right}} <span>${c.name}</span></div>
    <h1>${c.heading}</h1>
    <p class="lead">${c.lead}</p>
    <div class="calc-grid ${c.kind}">
      <form class="panel" id="calculator" data-kind="${c.kind}">
        <h2>{{icon:${c.icon}}} ${c.kind === 'card'?'Your time card':c.kind === 'hours'?'Shift details':'Hours and pay'}</h2>
        ${c.fields}
        <p class="hint">${c.note}</p>
        <div class="actions"><button type="submit" class="btn green">Calculate</button><button type="reset" class="btn soft">Reset</button></div>
        <p class="error" id="error" role="alert"></p>
        <noscript>Enable JavaScript to use the calculator.</noscript>
      </form>
      <section class="panel result"><h2>${c.kind==='card'?'Week total':'Your results'}</h2>
        <dl aria-live="polite">${c.results.map((label,i)=>`<div class="pair"><dt>${label}</dt><dd id="result-${i}">—</dd></div>`).join('\n')}</dl>
        <button class="btn navy" type="button" id="print">${c.kind==='card'?'Print time card':'Print results'}</button>
        <p class="hint">Estimates before deductions. This calculator won’t add hours to your tracker.</p>
      </section>
    </div>
    <div class="learn">
      <article><h2>${c.how}</h2>${c.body}</article>
      <aside class="panel next"><h2>Keep a record</h2><p>Save shifts, edit breaks and export your hours from this browser.</p><a class="text-link" href="/app/">Open full tracker {{icon:forward}}</a>
      <hr><h3>More calculators</h3>${calculators.filter(other=>other!==c).map(other=>`<a class="text-link" href="/${other.slug}/">{{icon:${other.icon}}} ${other.name}</a>`).join('')}</aside>
    </div>
  </div>{{choices}}`;
}
