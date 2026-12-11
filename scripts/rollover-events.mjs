import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const eventsPath = path.resolve(__dirname, '../src/data/events.json');

// Current date in Europe/Oslo (YYYY-MM-DD)
const todayOslo = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Oslo',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date());

const events = JSON.parse(fs.readFileSync(eventsPath, 'utf8'));
const updated = [];

for (const ev of events) {
  if (ev.status === 'upcoming' && ev.isoDate < todayOslo) {
    ev.status = 'past';
    if (ev.nb?.cta === 'Påmelding') ev.nb.cta = 'Program';
    if (ev.en?.cta === 'Register') ev.en.cta = 'Details';
    updated.push({ id: ev.id, isoDate: ev.isoDate });
  }
}

if (updated.length > 0) {
  fs.writeFileSync(eventsPath, `${JSON.stringify(events, null, 2)}\n`, 'utf8');
  console.log(`Rolled over ${updated.length} past event(s) (today in Oslo: ${todayOslo}):`);
  for (const item of updated) {
    console.log(`  - ${item.id} (${item.isoDate}) -> past`);
  }
} else {
  console.log(`No upcoming events needed rollover (today in Oslo: ${todayOslo}).`);
}
