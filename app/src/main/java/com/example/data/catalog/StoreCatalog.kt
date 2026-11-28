package com.example.data.catalog

import androidx.compose.ui.graphics.Color
import com.example.R
import com.example.data.model.GameTopUpTitle
import com.example.data.model.ProductItem
import com.example.data.model.StoreCategory
import com.example.data.model.TopUpPackage

/**
 * كتالوج متجر 4R:
 * - لتعديل أو إضافة إكسسوارات الموبايل وأسعارها: عدّل قائمة [accessories] بالأسفل.
 *   (priceEgp = السعر الحالي، originalPriceEgp = السعر قبل الخصم أو null).
 * - لتعديل أو إضافة باقات شحن الألعاب وأسعارها: عدّل قائمة [games] بالأسفل.
 */
object StoreCatalog {

    val accessories: List<ProductItem> = listOf(
        ProductItem(
            id = "acc_gan_65w",
            titleAr = "شاحن سريع GaN 65W بمنفذين",
            subtitleAr = "تقنية PD 3.0 + منفذ USB-C & USB-A",
            descriptionAr = "شاحن جداري فائق الصغر بتقنية GaN يدعم الشحن السريع للهواتف والتابلت واللابتوب بأمان حراري كامل.",
            category = StoreCategory.CHARGERS,
            priceEgp = 749.0,
            originalPriceEgp = 920.0,
            rating = 4.9,
            specs = listOf("قدرة 65 وات", "منفذان شحن سريع", "حماية من زيادة التيار"),
            accentColor = Color(0xFF06B6D4),
            badgeAr = "الأكثر مبيعاً",
            featuredDeal = true
        ),
        ProductItem(
            id = "acc_magsafe_pb",
            titleAr = "باور بانك مغناطيسي 10000mAh",
            subtitleAr = "شحن لاسلكي MagSafe 15W + سلكي 20W",
            descriptionAr = "بطارية محمولة أنيقة تثبت مغناطيسياً على ظهر الهاتف مع شاشة رقمية لعرض نسبة الشحن المتبقية.",
            category = StoreCategory.CHARGERS,
            priceEgp = 1290.0,
            originalPriceEgp = 1550.0,
            rating = 4.8,
            specs = listOf("سعة 10,000 مللي أمبير", "شحن لاسلكي 15W", "مؤشر LED رقمي"),
            accentColor = Color(0xFF3B82F6),
            badgeAr = "خصم 17%",
            featuredDeal = true
        ),
        ProductItem(
            id = "acc_braided_cable",
            titleAr = "كابل مضفر USB-C إلى USB-C",
            subtitleAr = "قوة 100W — طول 2 متر ضد القطع",
            descriptionAr = "كابل نايلون مضفر عالي التحمل لنقل البيانات والشحن السريع مع رؤوس ألمنيوم مقاومة للانثناء.",
            category = StoreCategory.CHARGERS,
            priceEgp = 220.0,
            originalPriceEgp = 280.0,
            rating = 4.7,
            specs = listOf("طول 2 متر", "يدعم 100W PD", "اختبار 25,000 ثنية"),
            accentColor = Color(0xFF0EA5E9)
        ),
        ProductItem(
            id = "acc_wireless_pad",
            titleAr = "قاعدة شحن لاسلكية 3 في 1",
            subtitleAr = "للهاتف والساعة والسماعة معاً",
            descriptionAr = "منصة شحن مكتبية قابلة للطي تشحن هاتفك وساعتك الذكية وسماعاتك اللاسلكية في وقت واحد.",
            category = StoreCategory.CHARGERS,
            priceEgp = 1450.0,
            rating = 4.9,
            specs = listOf("3 أجهزة معاً", "إضاءة ليلية خافتة", "تصميم قابل للطي"),
            accentColor = Color(0xFF6366F1)
        ),
        ProductItem(
            id = "acc_anc_earbuds",
            titleAr = "سماعة لاسلكية ANC Pro",
            subtitleAr = "عزل ضوضاء نشط + بطارية 36 ساعة",
            descriptionAr = "صوت نقي بتقنية Bass العميق مع وضع الألعاب منخفض التأخير و4 ميكروفونات لعزل الضوضاء أثناء المكالمات.",
            category = StoreCategory.AUDIO,
            priceEgp = 1590.0,
            originalPriceEgp = 1950.0,
            rating = 4.9,
            specs = listOf("عزل ضوضاء 42dB", "وضع جيمنج 45ms", "مقاومة رذاذ IPX5"),
            accentColor = Color(0xFF10B981),
            badgeAr = "عرض خاص",
            featuredDeal = true
        ),
        ProductItem(
            id = "acc_gaming_wired",
            titleAr = "سماعة ألعاب سلكية Type-C",
            subtitleAr = "ميكروفون قابل للفصل + صوت محيطي",
            descriptionAr = "مصممة خصيصاً لألعاب الموبايل التنافسية مثل ببجي وفري فاير لتحديد اتجاه الخطوات بدقة متناهية.",
            category = StoreCategory.AUDIO,
            priceEgp = 430.0,
            originalPriceEgp = 520.0,
            rating = 4.7,
            specs = listOf("منفذ Type-C مباشر", "ميكروفون HD مزدوج", "مريحة للأذن"),
            accentColor = Color(0xFF14B8A6)
        ),
        ProductItem(
            id = "acc_magsafe_case",
            titleAr = "جراب MagSafe شفاف مضاد للصدمات",
            subtitleAr = "حماية عسكرية للحواف + لا يتغير لونه",
            descriptionAr = "جراب شفاف كريستالي بحلقة مغناطيسية قوية وزوايا ممتصة للصدمات مع بروز لحماية عدسات الكاميرا.",
            category = StoreCategory.PROTECTION,
            priceEgp = 310.0,
            originalPriceEgp = 390.0,
            rating = 4.8,
            specs = listOf("مقاوم للاصفرار", "حماية كاميرا بارزة", "متوافق مع MagSafe"),
            accentColor = Color(0xFF8B5CF6)
        ),
        ProductItem(
            id = "acc_matte_armor",
            titleAr = "جراب Armor مطفي مع مسند مدمج",
            subtitleAr = "مسند دوار 360° + ملمس غير قابل للانزلاق",
            descriptionAr = "تصميم متين بمظهر عصري مع حلقة معدنية مدمجة لتثبيت الهاتف أثناء مشاهدة الفيديو أو اللعب.",
            category = StoreCategory.PROTECTION,
            priceEgp = 360.0,
            rating = 4.6,
            specs = listOf("حامل مدمج 360°", "ضد بصمات الأصابع", "حماية من السقوط 2م"),
            accentColor = Color(0xFFEC4899)
        ),
        ProductItem(
            id = "acc_glass_9h",
            titleAr = "اسكرينة زجاج مقوى 9H (عبوة قطعتين)",
            subtitleAr = "تركيب سهل بإطار محاذاة + حماية كاملة",
            descriptionAr = "زجاج حماية فائق النقاء مقاوم للخدوش والبصمات بدون أي تأثير على حساسية اللمس أو ألوان الشاشة.",
            category = StoreCategory.PROTECTION,
            priceEgp = 165.0,
            originalPriceEgp = 220.0,
            rating = 4.8,
            specs = listOf("صلابة 9H حقيقية", "طبقة مضادة للزيوت", "قطعتان في العبوة"),
            accentColor = Color(0xFF0284C7)
        ),
        ProductItem(
            id = "acc_phone_cooler",
            titleAr = "مبرد هاتف مغناطيسي RGB احترافي",
            subtitleAr = "تبريد فوري بالذكاء الحراري حتى 8° مئوية",
            descriptionAr = "مروحة تبريد صامتة بشريحة بيلتيير تمنع ارتفاع حرارة الهاتف وهبوط الفريمات أثناء اللعب المتواصل.",
            category = StoreCategory.GAMING_GEAR,
            priceEgp = 690.0,
            originalPriceEgp = 850.0,
            rating = 4.9,
            specs = listOf("إضاءة RGB قابلة للتعديل", "تبريد فوري 15W", "يدعم المغناطيس والمشبك"),
            accentColor = Color(0xFFF59E0B),
            badgeAr = "بطل الجيمنج",
            featuredDeal = true
        ),
        ProductItem(
            id = "acc_triggers_pro",
            titleAr = "أزرار كتف Trigger ميكانيكية للألعاب",
            subtitleAr = "استجابة فورية 4 أصابع — متوافقة مع كل الهواتف",
            descriptionAr = "مفاتيح ميكانيكية بنقرة سريعة تمنحك تحكماً فورياً في التصويب وإطلاق النار بدون حجب الشاشة.",
            category = StoreCategory.GAMING_GEAR,
            priceEgp = 295.0,
            rating = 4.7,
            specs = listOf("سويتش ميكانيكي سريع", "وسادات سيليكون آمنة", "بدون بطارية"),
            accentColor = Color(0xFFEF4444)
        ),
        ProductItem(
            id = "acc_finger_sleeves",
            titleAr = "قفازات أصابع احترافية للجيمنج (6 قطع)",
            subtitleAr = "ألياف فضية فائقة الحساسية ومضادة للتعرق",
            descriptionAr = "تمنحك انزلاقاً سلساً ودقة عالية على الشاشة مع تهوية ممتازة تمنع التعرق أثناء البطولات.",
            category = StoreCategory.GAMING_GEAR,
            priceEgp = 120.0,
            originalPriceEgp = 160.0,
            rating = 4.8,
            specs = listOf("ألياف فضية موصلة", "مقاس مرن مريح", "6 قطع مع علبة معدنية"),
            accentColor = Color(0xFFF97316)
        )
    )

    val games: List<GameTopUpTitle> = listOf(
        GameTopUpTitle(
            id = "pubg",
            nameAr = "ببجي موبايل",
            nameEn = "PUBG Mobile",
            currencyNameAr = "شدات UC",
            deliveryTimeAr = "شحن فوري خلال 30 ثانية",
            requiresServerZone = false,
            idPlaceholderAr = "أدخل معرّف اللاعب (Player ID) مثل 5123456789",
            accentColor = Color(0xFFF59E0B),
            imageRes = R.drawable.img_game_pubg,
            packages = listOf(
                TopUpPackage("pubg_60", "60 UC", "60 شدة", null, 49.0),
                TopUpPackage("pubg_325", "325 UC", "300 + 25 مجاناً", "+25 بونص", 245.0, popular = true),
                TopUpPackage("pubg_660", "660 UC", "600 + 60 مجاناً", "+60 بونص", 480.0, popular = true),
                TopUpPackage("pubg_1800", "1800 UC", "1500 + 300 مجاناً", "+300 بونص", 1210.0),
                TopUpPackage("pubg_3850", "3850 UC", "3000 + 850 مجاناً", "+850 بونص", 2390.0),
                TopUpPackage("pubg_8100", "8100 UC", "6000 + 2100 مجاناً", "+2100 بونص", 4750.0)
            )
        ),
        GameTopUpTitle(
            id = "freefire",
            nameAr = "فري فاير",
            nameEn = "Free Fire",
            currencyNameAr = "جواهر Diamonds",
            deliveryTimeAr = "شحن فوري عبر ID",
            requiresServerZone = false,
            idPlaceholderAr = "أدخل معرّف اللاعب (Player ID)",
            accentColor = Color(0xFFEF4444),
            imageRes = R.drawable.img_game_freefire,
            packages = listOf(
                TopUpPackage("ff_100", "100 جوهرة", "100 + 10 مجاناً", "+10 بونص", 55.0),
                TopUpPackage("ff_310", "310 جوهرة", "310 + 31 مجاناً", "+31 بونص", 160.0, popular = true),
                TopUpPackage("ff_520", "520 جوهرة", "520 + 52 مجاناً", "+52 بونص", 265.0, popular = true),
                TopUpPackage("ff_1060", "1060 جوهرة", "1060 + 106 مجاناً", "+106 بونص", 520.0),
                TopUpPackage("ff_2180", "2180 جوهرة", "2180 + 218 مجاناً", "+218 بونص", 1030.0)
            )
        ),
        GameTopUpTitle(
            id = "mlbb",
            nameAr = "موبايل ليجندز",
            nameEn = "Mobile Legends",
            currencyNameAr = "ماسات Diamonds",
            deliveryTimeAr = "شحن مباشر بالـ ID والسيرفر",
            requiresServerZone = true,
            idPlaceholderAr = "أدخل معرّف المستخدم (User ID)",
            zonePlaceholderAr = "رقم السيرفر (Zone ID مثل 1234)",
            accentColor = Color(0xFF3B82F6),
            imageRes = R.drawable.img_game_mlbb,
            packages = listOf(
                TopUpPackage("mlbb_86", "86 ماسة", "78 + 8 بونص", "+8 بونص", 75.0),
                TopUpPackage("mlbb_172", "172 ماسة", "156 + 16 بونص", "+16 بونص", 145.0, popular = true),
                TopUpPackage("mlbb_257", "257 ماسة", "234 + 23 بونص", "+23 بونص", 215.0),
                TopUpPackage("mlbb_706", "706 ماسة", "625 + 81 بونص", "+81 بونص", 560.0, popular = true),
                TopUpPackage("mlbb_2195", "2195 ماسة", "1860 + 335 بونص", "+335 بونص", 1690.0)
            )
        ),
        GameTopUpTitle(
            id = "valorant",
            nameAr = "فالورانت",
            nameEn = "Valorant VP",
            currencyNameAr = "نقاط VP",
            deliveryTimeAr = "كود فوري / شحن Riot ID",
            requiresServerZone = false,
            idPlaceholderAr = "أدخل Riot ID مع التاج مثل Player#EGY",
            accentColor = Color(0xFFF43F5E),
            imageRes = R.drawable.img_game_valorant,
            packages = listOf(
                TopUpPackage("val_475", "475 VP", "475 نقطة فالورانت", null, 240.0),
                TopUpPackage("val_1000", "1000 VP", "1000 نقطة فالورانت", "الأكثر طلباً", 480.0, popular = true),
                TopUpPackage("val_2050", "2050 VP", "2050 نقطة فالورانت", "+50 بونص", 940.0),
                TopUpPackage("val_3650", "3650 VP", "3650 نقطة فالورانت", "+150 بونص", 1650.0)
            )
        ),
        GameTopUpTitle(
            id = "roblox",
            nameAr = "روبلوكس",
            nameEn = "Roblox Robux",
            currencyNameAr = "روبوكس Robux",
            deliveryTimeAr = "تسليم فوري لحسابك",
            requiresServerZone = false,
            idPlaceholderAr = "أدخل اسم المستخدم في Roblox",
            accentColor = Color(0xFF10B981),
            imageRes = R.drawable.img_game_roblox,
            packages = listOf(
                TopUpPackage("rbx_400", "400 Robux", "400 روبوكس", null, 250.0),
                TopUpPackage("rbx_800", "800 Robux", "800 روبوكس", "شائع", 490.0, popular = true),
                TopUpPackage("rbx_1700", "1700 Robux", "1700 روبوكس", "+100 بونص", 990.0),
                TopUpPackage("rbx_4500", "4500 Robux", "4500 روبوكس", "+500 بونص", 2450.0)
            )
        ),
        GameTopUpTitle(
            id = "psn",
            nameAr = "بلايستيشن ستور",
            nameEn = "PlayStation Store",
            currencyNameAr = "بطاقات رصيد PSN",
            deliveryTimeAr = "كود رقمي فوري (حساب أمريكي)",
            requiresServerZone = false,
            idPlaceholderAr = "أدخل البريد أو ID لاستلام كود التفعيل",
            accentColor = Color(0xFF6366F1),
            imageRes = R.drawable.img_game_psn,
            packages = listOf(
                TopUpPackage("psn_10", "بطاقة 10$", "رصيد 10 دولار أمريكي", null, 510.0),
                TopUpPackage("psn_25", "بطاقة 25$", "رصيد 25 دولار أمريكي", "الأكثر طلباً", 1250.0, popular = true),
                TopUpPackage("psn_50", "بطاقة 50$", "رصيد 50 دولار أمريكي", null, 2480.0),
                TopUpPackage("psn_100", "بطاقة 100$", "رصيد 100 دولار أمريكي", "أفضل قيمة", 4900.0)
            )
        )
    )

    fun findAccessoryById(id: String): ProductItem? = accessories.firstOrNull { it.id == id }
    fun findGameById(id: String): GameTopUpTitle? = games.firstOrNull { it.id == id }
}
