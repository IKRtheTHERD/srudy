import type { ContactFloor, FloorId } from './config'
export type Lang = 'en' | 'ar' | 'ckb'
export const langs: { id: Lang; label: string; short: string }[] = [
  { id: 'en', label: 'English', short: 'EN' }, { id: 'ar', label: 'العربية', short: 'عربي' }, { id: 'ckb', label: 'کوردی', short: 'کوردی' },
]
export const isRtl = (l: Lang) => l !== 'en'
type Dict = {
  title: string; intro: string; soon: string; enterSound: string; enterQuiet: string; loading: string
  scroll: string; hint: string; soundOn: string; soundOff: string; language: string; floorsNav: string; outside: string
  floors: Record<FloorId, { name: string; text: string }>
  contact: Record<ContactFloor, string>
  topics: Record<ContactFloor, string[]>
  dialog: { about: string; name: string; send: string; noNumber: string; close: string; hello: string; from: string }
  end: { title: string; text: string; address: string; directions: string; talk: string }
  say: Record<string, string>
  noWebgl: string
  brand: string; city: string; tagline: string; concept: string; credits: string; conceptAlt: string
  map: { title: string; text: string }
  exterior: { title: string; text: string }
}
const en: Dict = {
  title: 'Four floors, one happy place', soon: 'Opening soon',
  intro: 'A cafe, a gym, a gymnastics hall and a kids’ playground, all in one building in Sulaymaniyah.',
  enterSound: 'Enter with sound', enterQuiet: 'Enter without sound', loading: 'Building your floors',
  scroll: 'Scroll to fly in', hint: 'Drag to look around. Tap the people and the glowing rings.',
  soundOn: 'Turn sound on', soundOff: 'Turn sound off', language: 'Language', floorsNav: 'Floors', outside: 'Outside',
  floors: {
    cafe: { name: 'Cafe', text: 'Come in, sit down, stay a while. Meet a friend here, or enjoy a quiet coffee while the kids play upstairs.' },
    gym: { name: 'Gym', text: 'Lift, run, ride or box. A full floor to train on, whether it is your first week or your tenth year.' },
    gymnastic: { name: 'Gymnastic', text: 'Rings, beam, bars and a soft floor to land on. A place to learn to balance, flip and fly.' },
    playground: { name: 'Kids’ Playground', text: 'Slides, swings, a castle and a very deep ball pit. The whole top floor belongs to the kids.' },
  },
  contact: { gym: 'Contact the gym', gymnastic: 'Contact gymnastics', playground: 'Contact the playground' },
  topics: {
    gym: ['Membership', 'Personal training', 'Opening date'],
    gymnastic: ['Kids’ classes', 'Adult classes', 'Opening date'],
    playground: ['Visiting', 'Birthday party', 'Opening date'],
  },
  dialog: { about: 'What is it about?', name: 'Your name', send: 'Continue in WhatsApp', noNumber: 'We are not open yet, so our phone number is coming soon. You can already find us here:', close: 'Close', hello: 'Hello Happy Land!', from: 'My name is' },
  end: { title: 'See you soon', text: 'We are getting every floor ready for you.', address: 'Near Mawlana, Sulaymaniyah', directions: 'Get directions', talk: 'Talk to a floor' },
  say: {
    barista: 'Welcome! What can I make you?', machine: 'Fresh coffee, coming up!', reader: 'Shh, best chapter.', friends: 'So, tell me everything!', waiter: 'Hot cups, coming through!',
    runner: 'Five more minutes!', squat: 'Last one… I promise!', boxer: 'Keep your hands up!', trainer: 'Great form, keep going!', bag: 'Thud!', bench: 'And… up!', cyclist: 'All uphill from here!',
    rings: 'Watch this one!', beam: 'Don’t look down…', flipper: 'Wheeee!', coach: 'Point those toes!', trampoline: 'Higher! Higher!', stretch: 'Breathe and reach.',
    slider: 'Again! Again!', swing: 'Push me higher!', pit: 'Find me if you can!', seesaw: 'Up you go!', chase: 'You can’t catch me!', truck: 'Beep beep!', builder: 'It’s a castle!', balls: 'Splash!',
  },
  brand: 'Happy Land', city: 'Sulaymaniyah', tagline: 'Build a Happier Life', concept: 'Interior concept. The building is still being finished.', credits: 'Credits', conceptAlt: 'Interior concept',
  map: { title: 'Near Mawlana', text: 'South-west of the city centre, just off the Malik Mahmud Ring Road.' },
  exterior: { title: 'One building, four worlds', text: 'Glass and dark stone on the outside. A different kind of happy on every floor.' },
  noWebgl: 'Your browser cannot show the 3D building, but here is everything inside it.',
}
const ar: Dict = {
  title: 'أربعة طوابق ومكان واحد للسعادة', soon: 'الافتتاح قريبًا',
  intro: 'مقهى ونادٍ رياضي وصالة جمباز وملعب للأطفال، كلها في مبنى واحد في السليمانية.',
  enterSound: 'ادخل مع الصوت', enterQuiet: 'ادخل بدون صوت', loading: 'نجهّز الطوابق',
  scroll: 'مرّر للاقتراب', hint: 'اسحب لتنظر حولك، واضغط على الأشخاص والحلقات المضيئة.',
  soundOn: 'تشغيل الصوت', soundOff: 'إيقاف الصوت', language: 'اللغة', floorsNav: 'الطوابق', outside: 'الخارج',
  floors: {
    cafe: { name: 'المقهى', text: 'تفضّل بالدخول واجلس على راحتك. التقِ بصديق، أو استمتع بقهوة هادئة بينما يلعب الأطفال في الأعلى.' },
    gym: { name: 'النادي الرياضي', text: 'أثقال وجري ودراجات وملاكمة. طابق كامل للتمرين، سواء كان أسبوعك الأول أو عامك العاشر.' },
    gymnastic: { name: 'الجمباز', text: 'حلقات وعارضة توازن ومتوازيان وأرضية ناعمة للهبوط. مكان لتتعلّم التوازن والقفز والتحليق.' },
    playground: { name: 'ملعب الأطفال', text: 'زحاليق وأراجيح وقلعة ومسبح كرات عميق جدًا. الطابق العلوي كله للأطفال.' },
  },
  contact: { gym: 'تواصل مع النادي', gymnastic: 'تواصل مع قسم الجمباز', playground: 'تواصل مع ملعب الأطفال' },
  topics: {
    gym: ['الاشتراك', 'تدريب شخصي', 'موعد الافتتاح'],
    gymnastic: ['دروس الأطفال', 'دروس الكبار', 'موعد الافتتاح'],
    playground: ['الزيارة', 'حفلة عيد ميلاد', 'موعد الافتتاح'],
  },
  dialog: { about: 'ما موضوع رسالتك؟', name: 'اسمك', send: 'المتابعة في واتساب', noNumber: 'لم نفتتح بعد، ورقم هاتفنا قادم قريبًا. يمكنك معرفة موقعنا من الآن:', close: 'إغلاق', hello: 'مرحبًا هابي لاند!', from: 'اسمي' },
  end: { title: 'نراكم قريبًا', text: 'نجهّز كل طابق من أجلكم.', address: 'قرب مولانا، السليمانية', directions: 'الاتجاهات', talk: 'تواصل مع أحد الطوابق' },
  say: {
    barista: 'أهلًا وسهلًا! ماذا أحضّر لك؟', machine: 'قهوة طازجة في الطريق!', reader: 'هشش، أجمل فصل.', friends: 'هيّا، احكِ لي كل شيء!', waiter: 'انتبهوا، أكواب ساخنة!',
    runner: 'خمس دقائق أخرى!', squat: 'الأخيرة… أعدك!', boxer: 'ارفع يديك!', trainer: 'أداء رائع، واصل!', bag: 'بوم!', bench: 'هيّا… إلى الأعلى!', cyclist: 'الطريق كله صعود!',
    rings: 'شاهدوا هذه!', beam: 'لا تنظر إلى الأسفل…', flipper: 'ييييه!', coach: 'مدّ أصابع قدميك!', trampoline: 'أعلى! أعلى!', stretch: 'تنفّس وتمدّد.',
    slider: 'مرة أخرى!', swing: 'ادفعني أعلى!', pit: 'ابحثوا عني!', seesaw: 'هيّا إلى الأعلى!', chase: 'لن تمسك بي!', truck: 'بيب بيب!', builder: 'إنها قلعة!', balls: 'طششش!',
  },
  brand: 'هابي لاند', city: 'السليمانية', tagline: 'ابنِ حياةً أسعد', concept: 'تصميم داخلي مقترح، فالمبنى لا يزال قيد الإنجاز.', credits: 'المصادر', conceptAlt: 'تصميم داخلي مقترح',
  map: { title: 'قرب مولانا', text: 'جنوب غرب مركز المدينة، بجوار شارع ملك محمود الدائري.' },
  exterior: { title: 'مبنى واحد وأربعة عوالم', text: 'زجاج وحجر داكن من الخارج، وسعادة مختلفة في كل طابق.' },
  noWebgl: 'متصفحك لا يستطيع عرض المبنى ثلاثي الأبعاد، لكن إليك كل ما بداخله.',
}
const ckb: Dict = {
  title: 'چوار نهۆم، یەک شوێنی دڵخۆش', soon: 'بەم زووانە دەکرێتەوە',
  intro: 'کافێ، هۆڵی وەرزشی، هۆڵی جمناستیک و یاریگای منداڵان، هەموویان لە یەک باڵەخانەدا لە سلێمانی.',
  enterSound: 'بە دەنگەوە بچۆ ژوورەوە', enterQuiet: 'بەبێ دەنگ بچۆ ژوورەوە', loading: 'نهۆمەکان ئامادە دەکەین',
  scroll: 'بڕۆ خوارەوە بۆ نزیکبوونەوە', hint: 'ڕایبکێشە بۆ ئەوەی دەوروبەر ببینیت. دەست لە کەسەکان و ئەڵقە درەوشاوەکان بدە.',
  soundOn: 'دەنگ بکەرەوە', soundOff: 'دەنگ دابخە', language: 'زمان', floorsNav: 'نهۆمەکان', outside: 'دەرەوە',
  floors: {
    cafe: { name: 'کافێ', text: 'فەرموو وەرە ژوورەوە و دابنیشە. لێرە هاوڕێیەک ببینە، یان لە کاتی یاریکردنی منداڵەکان لە سەرەوە قاوەیەکی هێمن بخۆرەوە.' },
    gym: { name: 'هۆڵی وەرزشی', text: 'ئاسن، ڕاکردن، پاسکیل یان بۆکسێن. نهۆمێکی تەواو بۆ ڕاهێنان، چ یەکەم هەفتەت بێت یان دەیەم ساڵت.' },
    gymnastic: { name: 'جمناستیک', text: 'ئەڵقە، تەختەی هاوسەنگی، باڕ و زەوییەکی نەرم. شوێنێک بۆ فێربوونی هاوسەنگی و بازدان و فڕین.' },
    playground: { name: 'یاریگای منداڵان', text: 'خلیسکێنە، جۆلانە، قەڵا و حەوزێکی پڕ لە تۆپ. نهۆمی سەرەوە هەمووی هی منداڵانە.' },
  },
  contact: { gym: 'پەیوەندی بە هۆڵی وەرزشی', gymnastic: 'پەیوەندی بە جمناستیک', playground: 'پەیوەندی بە یاریگا' },
  topics: {
    gym: ['بەشداریکردن', 'ڕاهێنەری تایبەت', 'کاتی کردنەوە'],
    gymnastic: ['وانەی منداڵان', 'وانەی گەورەکان', 'کاتی کردنەوە'],
    playground: ['سەردان', 'ئاهەنگی لەدایکبوون', 'کاتی کردنەوە'],
  },
  dialog: { about: 'دەربارەی چییە؟', name: 'ناوت', send: 'لە واتساپ بەردەوام بە', noNumber: 'هێشتا نەکراوینەتەوە، ژمارەی تەلەفۆنمان بەم زووانە دادەنێین. لە ئێستاوە دەتوانیت شوێنەکەمان بدۆزیتەوە:', close: 'داخستن', hello: 'سڵاو هاپی لاند!', from: 'ناوم' },
  end: { title: 'بەم زووانە دەتانبینین', text: 'هەموو نهۆمەکانتان بۆ ئامادە دەکەین.', address: 'نزیک مەولانا، سلێمانی', directions: 'ڕێگاکەم پیشان بدە', talk: 'پەیوەندی بە نهۆمێکەوە بکە' },
  say: {
    barista: 'بەخێربێیت! چیت بۆ ئامادە بکەم؟', machine: 'قاوەی تازە وا هات!', reader: 'هێواش، خۆشترین بەشە.', friends: 'دەی، هەموو شتێکم بۆ بگێڕەوە!', waiter: 'ئاگاداربن، کوپی گەرم!',
    runner: 'پێنج خولەکی تر!', squat: 'ئەمە دوایینە… بەڵێن بێت!', boxer: 'دەستەکانت بەرز بکەرەوە!', trainer: 'زۆر باشە، بەردەوام بە!', bag: 'بوم!', bench: 'دەی… بۆ سەرەوە!', cyclist: 'هەمووی سەربەرەوژوورە!',
    rings: 'سەیری ئەمە بکەن!', beam: 'سەیری خوارەوە مەکە…', flipper: 'هەی هەی!', coach: 'پەنجەکانی پێت ڕێک بکە!', trampoline: 'بەرزتر! بەرزتر!', stretch: 'هەناسە بدە و خۆت بکێشە.',
    slider: 'دووبارە! دووبارە!', swing: 'بەرزتر پاڵم پێوە بنێ!', pit: 'بمدۆزنەوە!', seesaw: 'دەی بۆ سەرەوە!', chase: 'ناتوانیت بمگریت!', truck: 'بیپ بیپ!', builder: 'ئەمە قەڵایە!', balls: 'شڵپ!',
  },
  brand: 'هاپی لاند', city: 'سلێمانی', tagline: 'ژیانێکی دڵخۆشتر بنیات بنێ', concept: 'دیزاینی ناوەوە پێشنیازە، باڵەخانەکە هێشتا تەواو نەبووە.', credits: 'سەرچاوەکان', conceptAlt: 'دیزاینی پێشنیازکراوی ناوەوە',
  map: { title: 'نزیک مەولانا', text: 'باشووری ڕۆژئاوای ناوەندی شار، لە تەنیشت شەقامی بازنەیی مەلیک مەحمود.' },
  exterior: { title: 'یەک باڵەخانە، چوار جیهان', text: 'لە دەرەوە شووشە و بەردی تاریک، لە هەر نهۆمێکیش دڵخۆشییەکی جیاواز.' },
  noWebgl: 'وێبگەڕەکەت ناتوانێت باڵەخانە سێ ڕەهەندییەکە پیشان بدات، بەڵام ئەمە هەموو ئەو شتانەیە کە تێیدایە.',
}
export const dict: Record<Lang, Dict> = { en, ar, ckb }
