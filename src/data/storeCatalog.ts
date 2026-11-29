import { GameTopUpTitle, ProductItem, StoreCategory } from '../types/store';

export const STORE_ASSET_IMAGES = {
  appLogo: '/assets/aistudio/186d8f8a-e53c-44c2-9b90-c19b21b29436_a8084efe.webp',
  heroBanner: '/assets/images/img_hero_banner.jpg',
  accessoriesBanner: '/assets/images/img_accessories_showcase.jpg',
  gamingBanner: '/assets/images/img_gaming_topup.jpg'
};

export const DEFAULT_ACCESSORIES: ProductItem[] = [
  {
    id: 'acc_gan_65w',
    titleAr: 'شاحن سريع GaN 65W بمنفذين',
    subtitleAr: 'تقنية PD 3.0 + منفذ USB-C & USB-A',
    descriptionAr:
      'شاحن جداري فائق الصغر بتقنية GaN يدعم الشحن السريع للهواتف والتابلت واللابتوب بأمان حراري كامل.',
    category: StoreCategory.CHARGERS,
    categoryKey: StoreCategory.CHARGERS,
    priceEgp: 749,
    originalPriceEgp: 920,
    rating: 4.9,
    specs: ['قدرة 65 وات', 'منفذان شحن سريع', 'حماية من زيادة التيار'],
    accentColor: '#06B6D4',
    badgeAr: 'الأكثر مبيعاً',
    featuredDeal: true,
    warrantyMonths: 0
  },
  {
    id: 'acc_magsafe_pb',
    titleAr: 'باور بانك مغناطيسي 10000mAh',
    subtitleAr: 'شحن لاسلكي MagSafe 15W + سلكي 20W',
    descriptionAr:
      'بطارية محمولة أنيقة تثبت مغناطيسياً على ظهر الهاتف مع شاشة رقمية لعرض نسبة الشحن المتبقية.',
    category: StoreCategory.CHARGERS,
    categoryKey: StoreCategory.CHARGERS,
    priceEgp: 1290,
    originalPriceEgp: 1550,
    rating: 4.8,
    specs: ['سعة 10,000 مللي أمبير', 'شحن لاسلكي 15W', 'مؤشر LED رقمي'],
    accentColor: '#3B82F6',
    badgeAr: 'خصم 17%',
    featuredDeal: true,
    warrantyMonths: 0
  },
  {
    id: 'acc_braided_cable',
    titleAr: 'كابل مضفر USB-C إلى USB-C',
    subtitleAr: 'قوة 100W — طول 2 متر ضد القطع',
    descriptionAr:
      'كابل نايلون مضفر عالي التحمل لنقل البيانات والشحن السريع مع رؤوس ألمنيوم مقاومة للانثناء.',
    category: StoreCategory.CHARGERS,
    categoryKey: StoreCategory.CHARGERS,
    priceEgp: 220,
    originalPriceEgp: 280,
    rating: 4.7,
    specs: ['طول 2 متر', 'يدعم 100W PD', 'اختبار 25,000 ثنية'],
    accentColor: '#0EA5E9',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_wireless_pad',
    titleAr: 'قاعدة شحن لاسلكية 3 في 1',
    subtitleAr: 'للهاتف والساعة والسماعة معاً',
    descriptionAr:
      'منصة شحن مكتبية قابلة للطي تشحن هاتفك وساعتك الذكية وسماعاتك اللاسلكية في وقت واحد.',
    category: StoreCategory.CHARGERS,
    categoryKey: StoreCategory.CHARGERS,
    priceEgp: 1450,
    originalPriceEgp: null,
    rating: 4.9,
    specs: ['3 أجهزة معاً', 'إضاءة ليلية خافتة', 'تصميم قابل للطي'],
    accentColor: '#6366F1',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_anc_earbuds',
    titleAr: 'سماعة لاسلكية ANC Pro',
    subtitleAr: 'عزل ضوضاء نشط + بطارية 36 ساعة',
    descriptionAr:
      'صوت نقي بتقنية Bass العميق مع وضع الألعاب منخفض التأخير و4 ميكروفونات لعزل الضوضاء أثناء المكالمات.',
    category: StoreCategory.AUDIO,
    categoryKey: StoreCategory.AUDIO,
    priceEgp: 1590,
    originalPriceEgp: 1950,
    rating: 4.9,
    specs: ['عزل ضوضاء 42dB', 'وضع جيمنج 45ms', 'مقاومة رذاذ IPX5'],
    accentColor: '#10B981',
    badgeAr: 'عرض خاص',
    featuredDeal: true,
    warrantyMonths: 0
  },
  {
    id: 'acc_gaming_wired',
    titleAr: 'سماعة ألعاب سلكية Type-C',
    subtitleAr: 'ميكروفون قابل للفصل + صوت محيطي',
    descriptionAr:
      'مصممة خصيصاً لألعاب الموبايل التنافسية مثل ببجي وفري فاير لتحديد اتجاه الخطوات بدقة متناهية.',
    category: StoreCategory.AUDIO,
    categoryKey: StoreCategory.AUDIO,
    priceEgp: 430,
    originalPriceEgp: 520,
    rating: 4.7,
    specs: ['منفذ Type-C مباشر', 'ميكروفون HD مزدوج', 'مريحة للأذن'],
    accentColor: '#14B8A6',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_magsafe_case',
    titleAr: 'جراب MagSafe شفاف مضاد للصدمات',
    subtitleAr: 'حماية عسكرية للحواف + لا يتغير لونه',
    descriptionAr:
      'جراب شفاف كريستالي بحلقة مغناطيسية قوية وزوايا ممتصة للصدمات مع بروز لحماية عدسات الكاميرا.',
    category: StoreCategory.PROTECTION,
    categoryKey: StoreCategory.PROTECTION,
    priceEgp: 310,
    originalPriceEgp: 390,
    rating: 4.8,
    specs: ['مقاوم للاصفرار', 'حماية كاميرا بارزة', 'متوافق مع MagSafe'],
    accentColor: '#8B5CF6',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_matte_armor',
    titleAr: 'جراب Armor مطفي مع مسند مدمج',
    subtitleAr: 'مسند دوار 360° + ملمس غير قابل للانزلاق',
    descriptionAr:
      'تصميم متين بمظهر عصري مع حلقة معدنية مدمجة لتثبيت الهاتف أثناء مشاهدة الفيديو أو اللعب.',
    category: StoreCategory.PROTECTION,
    categoryKey: StoreCategory.PROTECTION,
    priceEgp: 360,
    originalPriceEgp: null,
    rating: 4.6,
    specs: ['حامل مدمج 360°', 'ضد بصمات الأصابع', 'حماية من السقوط 2م'],
    accentColor: '#EC4899',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_glass_9h',
    titleAr: 'اسكرينة زجاج مقوى 9H (عبوة قطعتين)',
    subtitleAr: 'تركيب سهل بإطار محاذاة + حماية كاملة',
    descriptionAr:
      'زجاج حماية فائق النقاء مقاوم للخدوش والبصمات بدون أي تأثير على حساسية اللمس أو ألوان الشاشة.',
    category: StoreCategory.PROTECTION,
    categoryKey: StoreCategory.PROTECTION,
    priceEgp: 165,
    originalPriceEgp: 220,
    rating: 4.8,
    specs: ['صلابة 9H حقيقية', 'طبقة مضادة للزيوت', 'قطعتان في العبوة'],
    accentColor: '#0284C7',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_phone_cooler',
    titleAr: 'مبرد هاتف مغناطيسي RGB احترافي',
    subtitleAr: 'تبريد فوري بالذكاء الحراري حتى 8° مئوية',
    descriptionAr:
      'مروحة تبريد صامتة بشريحة بيلتيير تمنع ارتفاع حرارة الهاتف وهبوط الفريمات أثناء اللعب المتواصل.',
    category: StoreCategory.GAMING_GEAR,
    categoryKey: StoreCategory.GAMING_GEAR,
    priceEgp: 690,
    originalPriceEgp: 850,
    rating: 4.9,
    specs: ['إضاءة RGB قابلة للتعديل', 'تبريد فوري 15W', 'يدعم المغناطيس والمشبك'],
    accentColor: '#F59E0B',
    badgeAr: 'بطل الجيمنج',
    featuredDeal: true,
    warrantyMonths: 0
  },
  {
    id: 'acc_triggers_pro',
    titleAr: 'أزرار كتف Trigger ميكانيكية للألعاب',
    subtitleAr: 'استجابة فورية 4 أصابع — متوافقة مع كل الهواتف',
    descriptionAr:
      'مفاتيح ميكانيكية بنقرة سريعة تمنحك تحكماً فورياً في التصويب وإطلاق النار بدون حجب الشاشة.',
    category: StoreCategory.GAMING_GEAR,
    categoryKey: StoreCategory.GAMING_GEAR,
    priceEgp: 295,
    originalPriceEgp: null,
    rating: 4.7,
    specs: ['سويتش ميكانيكي سريع', 'وسادات سيليكون آمنة', 'بدون بطارية'],
    accentColor: '#EF4444',
    featuredDeal: false,
    warrantyMonths: 0
  },
  {
    id: 'acc_finger_sleeves',
    titleAr: 'قفازات أصابع احترافية للجيمنج (6 قطع)',
    subtitleAr: 'ألياف فضية فائقة الحساسية ومضادة للتعرق',
    descriptionAr:
      'تمنحك انزلاقاً سلساً ودقة عالية على الشاشة مع تهوية ممتازة تمنع التعرق أثناء البطولات.',
    category: StoreCategory.GAMING_GEAR,
    categoryKey: StoreCategory.GAMING_GEAR,
    priceEgp: 120,
    originalPriceEgp: 160,
    rating: 4.8,
    specs: ['ألياف فضية موصلة', 'مقاس مرن مريح', '6 قطع مع علبة معدنية'],
    accentColor: '#F97316',
    featuredDeal: false,
    warrantyMonths: 0
  }
];

export const DEFAULT_GAMES: GameTopUpTitle[] = [
  {
    id: 'pubg',
    nameAr: 'ببجي موبايل',
    nameEn: 'PUBG Mobile',
    currencyNameAr: 'شدات UC',
    deliveryTimeAr: 'شحن فوري خلال 30 ثانية',
    requiresServerZone: false,
    idPlaceholderAr: 'أدخل معرّف اللاعب (Player ID) مثل 5123456789',
    zonePlaceholderAr: 'معرف السيرفر (Zone ID)',
    accentColor: '#F59E0B',
    imageUrl: '/assets/images/img_game_pubg.jpg',
    packages: [
      { id: 'pubg_60', label: '60 UC', amountText: '60 شدة', bonusText: null, priceEgp: 49 },
      { id: 'pubg_325', label: '325 UC', amountText: '300 + 25 مجاناً', bonusText: '+25 بونص', priceEgp: 245, popular: true },
      { id: 'pubg_660', label: '660 UC', amountText: '600 + 60 مجاناً', bonusText: '+60 بونص', priceEgp: 480, popular: true },
      { id: 'pubg_1800', label: '1800 UC', amountText: '1500 + 300 مجاناً', bonusText: '+300 بونص', priceEgp: 1210 },
      { id: 'pubg_3850', label: '3850 UC', amountText: '3000 + 850 مجاناً', bonusText: '+850 بونص', priceEgp: 2390 },
      { id: 'pubg_8100', label: '8100 UC', amountText: '6000 + 2100 مجاناً', bonusText: '+2100 بونص', priceEgp: 4750 }
    ]
  },
  {
    id: 'freefire',
    nameAr: 'فري فاير',
    nameEn: 'Free Fire',
    currencyNameAr: 'جواهر Diamonds',
    deliveryTimeAr: 'شحن فوري عبر ID',
    requiresServerZone: false,
    idPlaceholderAr: 'أدخل معرّف اللاعب (Player ID)',
    zonePlaceholderAr: 'معرف السيرفر (Zone ID)',
    accentColor: '#EF4444',
    imageUrl: '/assets/images/img_game_freefire.jpg',
    packages: [
      { id: 'ff_100', label: '100 جوهرة', amountText: '100 + 10 مجاناً', bonusText: '+10 بونص', priceEgp: 55 },
      { id: 'ff_310', label: '310 جوهرة', amountText: '310 + 31 مجاناً', bonusText: '+31 بونص', priceEgp: 160, popular: true },
      { id: 'ff_520', label: '520 جوهرة', amountText: '520 + 52 مجاناً', bonusText: '+52 بونص', priceEgp: 265, popular: true },
      { id: 'ff_1060', label: '1060 جوهرة', amountText: '1060 + 106 مجاناً', bonusText: '+106 بونص', priceEgp: 520 },
      { id: 'ff_2180', label: '2180 جوهرة', amountText: '2180 + 218 مجاناً', bonusText: '+218 بونص', priceEgp: 1030 }
    ]
  },
  {
    id: 'mlbb',
    nameAr: 'موبايل ليجندز',
    nameEn: 'Mobile Legends',
    currencyNameAr: 'ماسات Diamonds',
    deliveryTimeAr: 'شحن مباشر بالـ ID والسيرفر',
    requiresServerZone: true,
    idPlaceholderAr: 'أدخل معرّف المستخدم (User ID)',
    zonePlaceholderAr: 'رقم السيرفر (Zone ID مثل 1234)',
    accentColor: '#3B82F6',
    imageUrl: '/assets/images/img_game_mlbb.jpg',
    packages: [
      { id: 'mlbb_86', label: '86 ماسة', amountText: '78 + 8 بونص', bonusText: '+8 بونص', priceEgp: 75 },
      { id: 'mlbb_172', label: '172 ماسة', amountText: '156 + 16 بونص', bonusText: '+16 بونص', priceEgp: 145, popular: true },
      { id: 'mlbb_257', label: '257 ماسة', amountText: '234 + 23 بونص', bonusText: '+23 بونص', priceEgp: 215 },
      { id: 'mlbb_706', label: '706 ماسة', amountText: '625 + 81 بونص', bonusText: '+81 بونص', priceEgp: 560, popular: true },
      { id: 'mlbb_2195', label: '2195 ماسة', amountText: '1860 + 335 بونص', bonusText: '+335 بونص', priceEgp: 1690 }
    ]
  },
  {
    id: 'valorant',
    nameAr: 'فالورانت',
    nameEn: 'Valorant VP',
    currencyNameAr: 'نقاط VP',
    deliveryTimeAr: 'كود فوري / شحن Riot ID',
    requiresServerZone: false,
    idPlaceholderAr: 'أدخل Riot ID مع التاج مثل Player#EGY',
    zonePlaceholderAr: 'معرف السيرفر (Zone ID)',
    accentColor: '#F43F5E',
    imageUrl: '/assets/images/img_game_valorant.jpg',
    packages: [
      { id: 'val_475', label: '475 VP', amountText: '475 نقطة فالورانت', bonusText: null, priceEgp: 240 },
      { id: 'val_1000', label: '1000 VP', amountText: '1000 نقطة فالورانت', bonusText: 'الأكثر طلباً', priceEgp: 480, popular: true },
      { id: 'val_2050', label: '2050 VP', amountText: '2050 نقطة فالورانت', bonusText: '+50 بونص', priceEgp: 940 },
      { id: 'val_3650', label: '3650 VP', amountText: '3650 نقطة فالورانت', bonusText: '+150 بونص', priceEgp: 1650 }
    ]
  },
  {
    id: 'roblox',
    nameAr: 'روبلوكس',
    nameEn: 'Roblox Robux',
    currencyNameAr: 'روبوكس Robux',
    deliveryTimeAr: 'تسليم فوري لحسابك',
    requiresServerZone: true,
    idPlaceholderAr: 'اسم المستخدم في Roblox (Username)',
    zonePlaceholderAr: 'كلمة مرور حساب Roblox (Password)',
    accentColor: '#10B981',
    imageUrl: '/assets/images/img_game_roblox.jpg',
    packages: [
      { id: 'rbx_400', label: '400 Robux', amountText: '400 روبوكس', bonusText: null, priceEgp: 250 },
      { id: 'rbx_800', label: '800 Robux', amountText: '800 روبوكس', bonusText: 'شائع', priceEgp: 490, popular: true },
      { id: 'rbx_1700', label: '1700 Robux', amountText: '1700 روبوكس', bonusText: '+100 بونص', priceEgp: 990 },
      { id: 'rbx_4500', label: '4500 Robux', amountText: '4500 روبوكس', bonusText: '+500 بونص', priceEgp: 2450 }
    ]
  },
  {
    id: 'psn',
    nameAr: 'بلايستيشن ستور',
    nameEn: 'PlayStation Store',
    currencyNameAr: 'بطاقات رصيد PSN',
    deliveryTimeAr: 'كود رقمي فوري (حساب أمريكي)',
    requiresServerZone: false,
    idPlaceholderAr: 'أدخل البريد أو ID لاستلام كود التفعيل',
    zonePlaceholderAr: 'معرف السيرفر (Zone ID)',
    accentColor: '#6366F1',
    imageUrl: '/assets/images/img_game_psn.jpg',
    packages: [
      { id: 'psn_10', label: 'بطاقة 10$', amountText: 'رصيد 10 دولار أمريكي', bonusText: null, priceEgp: 510 },
      { id: 'psn_25', label: 'بطاقة 25$', amountText: 'رصيد 25 دولار أمريكي', bonusText: 'الأكثر طلباً', priceEgp: 1250, popular: true },
      { id: 'psn_50', label: 'بطاقة 50$', amountText: 'رصيد 50 دولار أمريكي', bonusText: null, priceEgp: 2480 },
      { id: 'psn_100', label: 'بطاقة 100$', amountText: 'رصيد 100 دولار أمريكي', bonusText: 'أفضل قيمة', priceEgp: 4900 }
    ]
  }
];
