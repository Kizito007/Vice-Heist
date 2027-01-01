// Writes every spoken line as CSV, ready for recording: npm run voice-script
import { writeFileSync } from 'node:fs';
import { allLines } from '../src/story/script.js';
import { CAST } from '../src/story/characters.js';

const rows = allLines().map((l) => [`${l.id}.mp3`, CAST[l.who].name, l.en]);
const csv = [['file', 'character', 'line'], ...rows].map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(',')).join('\n');
writeFileSync(new URL('../docs/voice-script.csv', import.meta.url), csv);
console.log(`${rows.length} lines written to docs/voice-script.csv`);
