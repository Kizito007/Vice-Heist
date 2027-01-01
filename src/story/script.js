/**
 * The whole script. Every line is [speaker, English, Arabic].
 *   intro   plays before the district
 *   choice  a decision after the intro. `effect` is read by campaign.choose()
 *   calls   play while driving, once each, when that event really happens
 */
export const CHAPTERS = {
  strip: {
    intro: [
      ['dahlia', 'Ren. Tell me the car is running.', 'رين، قل لي إن السيارة جاهزة.'],
      ['ren', 'Running, fuelled, and very pink.', 'جاهزة ومليئة بالوقود، ووردية جداً.'],
      ['dahlia', 'Cash is dropped all over the Strip. Grab it, get to the exit. Easy night.', 'المال موزع في شارع النيون. اجمعه واتجه إلى المخرج. ليلة سهلة.'],
      ['okoro', 'Patrol, hold back. I want to see how this one drives.', 'إلى الدوريات، تمهلوا. أريد أن أرى كيف يقود هذا السائق.']
    ],
    calls: {
      loot: [['dahlia', 'That is one. Keep moving.', 'هذه الأولى. واصل التحرك.']],
      readLeft: [['okoro', 'Left again. People are habits with a steering wheel.', 'يسار مرة أخرى. الناس عادات خلف المقود.']],
      readRight: [['okoro', 'Right again. Write that down.', 'يمين مرة أخرى. دوّنوا ذلك.']],
      readStraight: [['okoro', 'Straight on, every time. Write that down.', 'للأمام في كل مرة. دوّنوا ذلك.']],
      surprised: [['okoro', 'Hm. I did not see that coming. Good.', 'لم أتوقع ذلك. جيد.']],
      takedown: [['ren', 'Sorry about your car!', 'آسف على سيارتك!']],
      exitOpen: [['dahlia', 'That is enough. Exit is lit, go!', 'هذا يكفي. المخرج مفتوح، انطلق!']]
    }
  },
  docks: {
    intro: [
      ['dahlia', 'New job. Cash in the container yard, no guards. Almost too good.', 'مهمة جديدة. مال في ساحة الحاويات بلا حراس. شيء لا يُصدق.'],
      ['ren', 'Why are there claw marks on this bag?', 'لماذا توجد آثار مخالب على هذه الحقيبة؟'],
      ['dahlia', 'Claw marks? Ren, that is Tiger money.', 'مخالب؟ رين، هذا مال النمور.']
    ],
    choice: {
      ask: ['dahlia', 'We can send them half of what you have and hope. Or we keep it.', 'يمكننا أن نعيد لهم نصف ما لديك ونأمل خيراً، أو نحتفظ به.'],
      options: [
        { id: 'peace', label: ['Send half back', 'أعد النصف'], hint: ['You lose half your bank. Fewer Tigers hunt you.', 'تخسر نصف رصيدك، ويطاردك عدد أقل من النمور.'], effect: { bank: 0.5, tigers: -1 } },
        { id: 'war', label: ['Keep it all', 'احتفظ بالكل'], hint: ['Keep your money. The Tigers come in force.', 'تحتفظ بمالك، ويأتي النمور بكل قوتهم.'], effect: {} }
      ]
    },
    calls: {
      tigersArrive: [['saber', 'You have something of mine, little driver.', 'لديك شيء يخصني أيها السائق الصغير.'], ['dahlia', 'Orange cars. Those are not police!', 'سيارات برتقالية. هذه ليست الشرطة!']],
      stolen: [['saber', 'Thank you for finding my money.', 'شكراً لأنك وجدت مالي.'], ['dahlia', 'Ram that car and take it back!', 'اصدم تلك السيارة واسترد المال!']],
      recovered: [['ren', 'Finders keepers.', 'من يجده يحتفظ به.']],
      brawl: [['okoro', 'Who is hitting my units? That is not the suspect.', 'من يصدم وحداتي؟ هذا ليس المشتبه به.']],
      exitOpen: [['dahlia', 'Exit is open. Get out of there!', 'المخرج مفتوح. اخرج من هناك!']]
    }
  },
  oldtown: {
    intro: [
      ['okoro', 'Two gangs of criminals, one narrow district. I have read every turn you made, Ren.', 'عصابتان وحي ضيق واحد. لقد قرأت كل منعطف سلكته يا رين.'],
      ['ren', 'The detective knows my name now?', 'المحقق يعرف اسمي الآن؟'],
      ['saber', 'I can make the detective look elsewhere. For a price.', 'يمكنني أن أجعل المحقق ينظر بعيداً. مقابل ثمن.']
    ],
    choice: {
      ask: ['saber', 'Well, little driver? Whose problem would you rather be?', 'حسناً أيها السائق الصغير؟ مشكلة من تفضل أن تكون؟'],
      options: [
        { id: 'deal', label: ['Take her deal', 'اقبل الصفقة'], hint: ['One less police car. One more Tiger wants your cash.', 'سيارة شرطة أقل، ونمر إضافي يريد مالك.'], effect: { police: -1, tigers: 1 } },
        { id: 'refuse', label: ['Refuse', 'ارفض'], hint: ['Nothing changes. She will remember it.', 'لا شيء يتغير، لكنها لن تنسى.'], effect: {} }
      ]
    },
    calls: {
      loot: [['dahlia', 'Let them fight each other. Lead one into the other.', 'دعهم يتقاتلون. استدرج بعضهم نحو بعض.']],
      stolen: [['saber', 'Too slow.', 'بطيء جداً.']],
      recovered: [['ren', 'Tell your boss I said hello.', 'أبلغ رئيستك تحياتي.']],
      brawl: [['ren', 'They are wrecking each other. Beautiful.', 'إنهم يحطمون بعضهم. رائع.']],
      surprised: [['okoro', 'You are changing how you drive. Clever.', 'أنت تغير أسلوب قيادتك. ذكي.']],
      readLeft: [['okoro', 'Under pressure, you go left. I knew it.', 'تحت الضغط تتجه يساراً. كنت أعرف.']],
      readRight: [['okoro', 'Under pressure, you go right. I knew it.', 'تحت الضغط تتجه يميناً. كنت أعرف.']],
      exitOpen: [['dahlia', 'Exit is open. Go, go!', 'المخرج مفتوح. انطلق!']]
    }
  },
  echo: {
    intro: [
      ['okoro', 'Somebody copied my file on Ren. Every turn. Every habit.', 'شخص ما نسخ ملفي عن رين. كل منعطف وكل عادة.'],
      ['saber', 'I put it in a car with no driver, Detective. I call it Echo.', 'وضعته في سيارة بلا سائق أيها المحقق. أسميها إيكو.'],
      ['ren', 'So the police are chasing a car that drives like me? This I have to hear.', 'إذن الشرطة تطارد سيارة تقود مثلي؟ هذا يجب أن أسمعه.'],
      ['okoro', 'If it drives like Ren, I know where it is going. Give me the keys.', 'إن كانت تقود مثل رين، فأنا أعرف إلى أين تتجه. أعطوني المفاتيح.']
    ],
    calls: {
      echoHit: [['okoro', 'Got it. Do not follow it. Be where it is going.', 'أصبتها. لا تتبعها، بل كن حيث ستذهب.']],
      echoLoot: [['saber', 'Echo is collecting for me. Tick tock, Detective.', 'إيكو تجمع المال لي. الوقت يمر أيها المحقق.']],
      hurry: [['ren', 'Come on, Detective. I am not that hard to catch. Wait.', 'هيا أيها المحقق. لست صعب الإمساك إلى هذا الحد. لحظة.']]
    }
  },
  causeway: {
    intro: [
      ['dahlia', 'The Causeway is the last road out. Everybody knows that, including them.', 'الجسر هو آخر طريق للخروج. الجميع يعرف ذلك، حتى هم.'],
      ['okoro', 'I know your next turn before you do, Ren. Pull over.', 'أعرف منعطفك التالي قبلك يا رين. توقف.'],
      ['saber', 'The detective can have the car. I want the driver.', 'ليأخذ المحقق السيارة. أنا أريد السائق.'],
      ['ren', 'Then I will drive like someone else.', 'إذن سأقود كشخص آخر.']
    ],
    calls: {
      tigersArrive: [['saber', 'No more games.', 'انتهت الألعاب.']],
      surprised: [['okoro', 'That is not you. Who taught you that?', 'هذا ليس أسلوبك. من علمك ذلك؟']],
      readStraight: [['okoro', 'Straight for the bridge. Of course.', 'مباشرة نحو الجسر. بالطبع.']],
      brawl: [['dahlia', 'They are fighting over you. Drive!', 'إنهم يتقاتلون عليك. انطلق!']],
      exitOpen: [['dahlia', 'I can see you from here. Come home!', 'أراك من هنا. عد إلى البيت!']]
    }
  },
  ending: {
    intro: [
      ['okoro', 'Units, stand down. Let the car go.', 'إلى الوحدات، توقفوا. دعوا السيارة تذهب.'],
      ['saber', 'Run, little driver. Tigers are patient.', 'اهرب أيها السائق الصغير. النمور صبورة.'],
      ['dahlia', 'So. Same time next week?', 'إذن، الموعد نفسه الأسبوع القادم؟'],
      ['ren', 'Different colour car.', 'بسيارة ذات لون مختلف.']
    ]
  }
};

const line = (id, [who, en, ar]) => ({ id, who, en, ar });
export const introOf = (chapter) => CHAPTERS[chapter].intro.map((l, i) => line(`${chapter}-intro-${i + 1}`, l));
export const callOf = (chapter, key) => (CHAPTERS[chapter].calls?.[key] ?? []).map((l, i) => line(`${chapter}-${key}-${i + 1}`, l));
export function choiceOf(chapter) {
  const c = CHAPTERS[chapter].choice;
  return c ? { ...c, ask: line(`${chapter}-choice`, c.ask) } : null;
}
/** Every line in order, for the voice script. */
export const allLines = () => Object.keys(CHAPTERS).flatMap((ch) => [
  ...introOf(ch), ...(choiceOf(ch) ? [choiceOf(ch).ask] : []),
  ...Object.keys(CHAPTERS[ch].calls ?? {}).flatMap((k) => callOf(ch, k))
]);
