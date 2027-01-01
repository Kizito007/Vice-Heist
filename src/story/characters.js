/** The cast. Portraits are drawn in code as stand-ins: set `image` to a file to replace one. */
export const CAST = {
  ren: { name: 'Ren', ar: 'رين', color: '#ff3fb4', image: null },
  dahlia: { name: 'Dahlia', ar: 'داليا', color: '#ffd166', image: null },
  okoro: { name: 'Detective Okoro', ar: 'المحقق أوكورو', color: '#4aa3ff', image: null },
  saber: { name: 'Madam Saber', ar: 'مدام سيبر', color: '#ff8a1f', image: null }
};

const ART = {
  ren: { skin: '#c98d6b', coat: '#d12784', hair: '#1c1030',
    back: '', hairPath: 'M30 46 Q28 18 52 17 Q76 16 71 46 L66 36 Q58 30 48 33 L40 30 L34 38Z',
    extra: '<path d="M33 45h15v8q-7 5-14 0zM52 45h15l-1 8q-7 5-14 0z" fill="#120a22"/><path d="M48 47h4" stroke="#120a22" stroke-width="2"/><path d="M36 47l5 0" stroke="#ff8fd0" stroke-width="1.5"/>' },
  dahlia: { skin: '#8d5a3c', coat: '#3a2a5e', hair: '#5a1f4a',
    back: '<path d="M27 48 Q24 14 50 14 Q76 14 73 48 L78 80 L22 80Z" fill="#5a1f4a"/>', hairPath: 'M31 44 Q32 20 50 20 Q69 20 69 44 Q62 30 46 31 Q36 33 31 44Z',
    extra: '<path d="M30 44 Q30 14 50 14 Q70 14 70 44" fill="none" stroke="#ffd166" stroke-width="3"/><rect x="26" y="42" width="7" height="13" rx="3" fill="#ffd166"/><path d="M30 55 Q32 64 43 63" fill="none" stroke="#ffd166" stroke-width="2"/>' },
  okoro: { skin: '#5f3b28', coat: '#24406e', hair: '#15101c',
    back: '', hairPath: 'M32 40 Q32 20 50 20 Q68 20 68 40 Q66 29 50 29 Q34 29 32 40Z',
    extra: '<g fill="none" stroke="#e8eefc" stroke-width="1.8"><circle cx="42" cy="48" r="6"/><circle cx="58" cy="48" r="6"/><path d="M48 48h4"/></g><path d="M44 74l6 9 6-9 3 26H41z" fill="#e8eefc"/><path d="M49 82h3l2 18h-7z" fill="#4aa3ff"/>' },
  saber: { skin: '#e3b48f', coat: '#17101f', hair: '#17101f',
    back: '<path d="M26 64 Q20 15 50 15 Q80 15 74 64Z" fill="#17101f"/>', hairPath: 'M31 46 Q30 20 50 20 Q70 20 69 46 L66 34 L34 34Z',
    extra: '<path d="M52 20 Q72 20 72 62 L67 62 Q69 36 52 20Z" fill="#ff8a1f"/><path d="M34 54l7 7M37 52l7 7M40 50l7 7" stroke="#a8432f" stroke-width="1.5"/><path d="M36 84l8-7M64 84l-8-7M32 93l10-7M68 93l-10-7" stroke="#ff8a1f" stroke-width="3"/>' }
};

/** Returns markup for a character's portrait. */
export function portrait(id) {
  const who = CAST[id];
  if (who.image) return `<img src="${who.image}" alt="">`;
  const a = ART[id];
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#21123d"/><circle cx="50" cy="48" r="40" fill="${who.color}" opacity=".28"/>${a.back}
    <path d="M10 100 Q14 76 38 73 L62 73 Q86 76 90 100Z" fill="${a.coat}"/><path d="M42 62h16v13q-8 7-16 0z" fill="${a.skin}" style="filter:brightness(.8)"/>
    <path d="M32 40 Q32 24 50 24 Q68 24 68 40 L66 55 Q60 68 50 68 Q40 68 34 55Z" fill="${a.skin}"/>
    <circle cx="42" cy="48" r="2" fill="#120a22"/><circle cx="58" cy="48" r="2" fill="#120a22"/><path d="M45 60q5 3 10 0" stroke="#3a1522" stroke-width="1.8" fill="none"/>
    <path d="${a.hairPath}" fill="${a.hair}"/>${a.extra}</svg>`;
}
