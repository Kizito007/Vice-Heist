const en = {
  armor: 'Armour', nitro: 'Nitro', mph: 'mph', radio: 'Police radio', brainTitle: 'Police prediction',
  title: 'Vice <em>Heist</em>', tagline: 'Grab the cash, reach the exit, and get out of Mirage Bay. The police learn how you drive, and they carry it into the next district. Break your habits to get through.',
  play: 'Start the heist', resume: 'Continue: {name}', newGame: 'New game', again: 'Try again', next: 'Drive to {name}', menu: 'Main menu', paused: 'Paused', goOn: 'Resume',
  kDrive: 'Drive and steer', kNitro: 'Nitro, rams police', kDrift: 'Handbrake', kBrain: 'Show or hide prediction', kView: '3D or 2D view', kPause: 'Pause', kMute: 'Mute', kPad: 'Gamepad works too',
  goal: 'Collect {left} more, then find the exit', exit: 'Exit open. Get out!',
  strip: 'Neon Strip', docks: 'The Docks', oldtown: 'Old Town', causeway: 'The Causeway',
  stripTip: 'Wide streets. The police are watching how you turn.', docksTip: 'Dead ends. Police now park across the junctions you favour.',
  oldtownTip: 'Tight streets and traffic. Units cut in from the side.', causewayTip: 'The last bridges out. They know your habits, so stop having any.',
  next1: 'Expects you to go {turn} ({p}%)', noNext: 'Watching', score: '{hits} of {n} turns guessed right', habit: 'Under pressure you go {turn} {p}% of the time', habitCalm: 'When clear you go {turn} {p}% of the time',
  left: 'left', right: 'right', straight: 'straight', uturn: 'back',
  rStart: 'Suspect vehicle spotted. All units respond.', rBlock: 'Unit {unit} cutting off {place}. {p}% likely.', rFlank: 'Unit {unit} going around to {place}. {p}% likely.', rDown: 'Unit {unit} is out of action!',
  rWrong: 'Lost that one, suspect went {turn}. Updating.', rRight: 'Suspect went {turn}, as expected.', rUp: 'Heat level {heat}. Sending more units.', rDownHeat: 'Lost sight of them. Heat level {heat}.', rExit: 'Suspect is heading for the exit!',
  takedown: 'Takedown +$500', exitToast: 'Exit open',
  cleared: 'Out of {name}', wrecked: 'Wrecked', wonTitle: 'You got away', wonText: 'Four districts, one car, and a police force that studied every turn.',
  wall: 'You hit a wall too hard.', police: 'The police rammed you off the road.', traffic: 'You hit traffic.', retryText: 'You keep your upgrades. The police keep what they learned.',
  fCash: 'Cash taken', fDown: 'Takedowns', fGuess: 'Your turns they predicted', fBase: 'Guessing “straight” would get', bank: 'Bank: {cash}',
  speed: 'Engine', speedD: 'Higher top speed', armorD: 'Take more hits', nitroD: 'Bigger nitro tank', buy: 'Buy for {price}', max: 'Fully upgraded', level: 'Level {n} of 3',
  tigers: 'The Tigers ran you off the road.', skip: 'Skip', nextLine: 'Next', brawl: 'Tigers and police collide!', rTigers: 'Orange vehicles in the area. Not ours.', stolen: 'Tigers took the cash. Ram them!', recovered: 'Recovered +{cash}', rotate: 'Turn your phone sideways for a better view',
  echo: 'The Echo Hunt', armorEcho: 'Echo armour', echoTitle: 'Where Echo will go', huntClock: 'left', huntGoal: 'Cut Echo off and ram it', echoNext: 'Next: {turn} ({p}%)',
  builtFrom: 'Built from {n} of your turns', builtNone: 'No record of your driving yet, so it mostly guesses',
  hStart: 'Echo is moving. The pink road is where it will probably go.', hHit: 'Echo hit. Armour at {left}%.', hLoot: 'Echo took a drop. {n} seconds lost.', hTip: 'Head-on hits do the most damage.', hurry: 'Time is running out!',
  caught: 'Echo stopped', caughtText: 'You beat a car that drives like you. Saber lost her best machine, so one less Tiger will be waiting on the Causeway.',
  escaped: 'Echo got away', escapedText: 'It turned the way you would have. Try again, or move on and face the Tigers at full strength.', moveOn: 'Move on', fHits: 'Hits landed', fLeft: 'Time left', fTurns: 'Your turns it learned from', secs: '{n} s',
  no3d: '3D is not available here, so the game is using the 2D view.'
};
const ar = {
  armor: 'الدرع', nitro: 'النيترو', mph: 'ميل/س', radio: 'لاسلكي الشرطة', brainTitle: 'توقعات الشرطة',
  title: 'سطو <em>فايس</em>', tagline: 'اجمع المال، وصل إلى المخرج، واهرب من ميراج باي. الشرطة تتعلم أسلوب قيادتك وتستخدمه في المنطقة التالية. غيّر عاداتك لتنجو.',
  play: 'ابدأ السطو', resume: 'متابعة: {name}', newGame: 'لعبة جديدة', again: 'حاول مجدداً', next: 'انطلق إلى {name}', menu: 'القائمة الرئيسية', paused: 'إيقاف مؤقت', goOn: 'استئناف',
  kDrive: 'القيادة والتوجيه', kNitro: 'نيترو وصدم الشرطة', kDrift: 'فرامل اليد', kBrain: 'إظهار التوقعات أو إخفاؤها', kView: 'عرض ثلاثي أو ثنائي الأبعاد', kPause: 'إيقاف مؤقت', kMute: 'كتم الصوت', kPad: 'يدعم يد التحكم',
  goal: 'اجمع {left} أخرى ثم اتجه إلى المخرج', exit: 'المخرج مفتوح. اهرب!',
  strip: 'شارع النيون', docks: 'الميناء', oldtown: 'المدينة القديمة', causeway: 'الجسر',
  stripTip: 'شوارع واسعة. الشرطة تراقب انعطافاتك.', docksTip: 'طرق مسدودة. الشرطة تغلق التقاطعات التي تفضلها.',
  oldtownTip: 'شوارع ضيقة وازدحام. الوحدات تأتي من الجانب.', causewayTip: 'آخر الجسور. يعرفون عاداتك، فتخلَّ عنها.',
  next1: 'يتوقعون اتجاهك: {turn} ({p}%)', noNext: 'مراقبة', score: 'توقعوا {hits} من {n} انعطافات', habit: 'تحت الضغط تتجه {turn} بنسبة {p}%', habitCalm: 'عند الهدوء تتجه {turn} بنسبة {p}%',
  left: 'يساراً', right: 'يميناً', straight: 'للأمام', uturn: 'للخلف',
  rStart: 'رُصدت سيارة المشتبه به. على جميع الوحدات الاستجابة.', rBlock: 'الوحدة {unit} تقطع الطريق عند {place}. احتمال {p}%.', rFlank: 'الوحدة {unit} تلتف نحو {place}. احتمال {p}%.', rDown: 'تعطلت الوحدة {unit}!',
  rWrong: 'أخطأنا، المشتبه به اتجه {turn}. جارٍ التحديث.', rRight: 'اتجه المشتبه به {turn} كما توقعنا.', rUp: 'مستوى الخطر {heat}. إرسال وحدات إضافية.', rDownHeat: 'فقدنا أثره. مستوى الخطر {heat}.', rExit: 'المشتبه به يتجه إلى المخرج!',
  takedown: 'إسقاط +$500', exitToast: 'المخرج مفتوح',
  cleared: 'خرجت من {name}', wrecked: 'تحطمت السيارة', wonTitle: 'لقد هربت', wonText: 'أربع مناطق وسيارة واحدة وشرطة درست كل انعطافة.',
  wall: 'اصطدمت بالجدار بقوة.', police: 'صدمتك الشرطة.', traffic: 'اصطدمت بسيارة عابرة.', retryText: 'تحتفظ بالترقيات، وتحتفظ الشرطة بما تعلمته.',
  fCash: 'المال', fDown: 'الإسقاطات', fGuess: 'الانعطافات المتوقعة', fBase: 'نسبة تخمين «للأمام»', bank: 'الرصيد: {cash}',
  speed: 'المحرك', speedD: 'سرعة قصوى أعلى', armorD: 'تحمّل ضربات أكثر', nitroD: 'خزان نيترو أكبر', buy: 'شراء مقابل {price}', max: 'مكتمل', level: 'المستوى {n} من 3',
  tigers: 'أخرجك النمور عن الطريق.', skip: 'تخطٍ', nextLine: 'التالي', brawl: 'تصادم بين النمور والشرطة!', rTigers: 'سيارات برتقالية في المنطقة. ليست لنا.', stolen: 'أخذ النمور المال. اصدمهم!', recovered: 'استرجعت +{cash}', rotate: 'أدر هاتفك أفقياً لرؤية أفضل',
  echo: 'مطاردة إيكو', armorEcho: 'درع إيكو', echoTitle: 'إلى أين ستتجه إيكو', huntClock: 'متبقية', huntGoal: 'اقطع طريق إيكو واصدمها', echoNext: 'التالي: {turn} ({p}%)',
  builtFrom: 'مبنية من {n} من انعطافاتك', builtNone: 'لا يوجد سجل لقيادتك بعد، لذا فهي تخمن غالباً',
  hStart: 'إيكو تتحرك. الطريق الوردي هو مسارها المتوقع.', hHit: 'أصيبت إيكو. الدرع عند {left}%.', hLoot: 'أخذت إيكو المال. خسرت {n} ثوانٍ.', hTip: 'الصدمات الأمامية هي الأقوى.', hurry: 'الوقت ينفد!',
  caught: 'توقفت إيكو', caughtText: 'هزمت سيارة تقود مثلك. خسرت سيبر أفضل آلاتها، لذا سينتظرك نمر أقل على الجسر.',
  escaped: 'هربت إيكو', escapedText: 'انعطفت كما كنت ستفعل أنت. حاول مجدداً، أو تابع وواجه النمور بكامل قوتهم.', moveOn: 'تابع', fHits: 'الإصابات', fLeft: 'الوقت المتبقي', fTurns: 'انعطافاتك التي تعلمت منها', secs: '{n} ث',
  no3d: 'العرض ثلاثي الأبعاد غير متاح، لذا تعمل اللعبة بالعرض الثنائي.'
};
export const LANGS = { en, ar };
let lang = 'en';
export function t(key, vars = {}) {
  return (LANGS[lang][key] ?? en[key] ?? key).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
}
/** Picks a story line's text in the current language. */
export const spoken = (line) => line[lang];
export const pair = ([en2, ar2]) => (lang === 'ar' ? ar2 : en2);
export const language = () => lang;
export function toggleLang() {
  lang = lang === 'en' ? 'ar' : 'en';
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  applyLabels();
}
export function applyLabels() {
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
}
export const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
