export interface PromoRule {
  code: string;
  percentDiscount: number;
  fixedDiscountEgp: number;
  minOrderEgp: number;
  maxDiscountEgp: number;
  descriptionAr: string;
}

export const StoreConfig = {
  STORE_NAME: '4R ONLINE',
  VODAFONE_CASH_NUMBER: '01060842931',
  INSTAPAY_NUMBER: '01014796589',
  ANDROID_APK_URL: 'https://github.com/elsafy2005/4R-ONLINE/releases/download/v2/4R.ONLINE.apk',
  LEGACY_ANDROID_APK_URL:
    'https://github.com/elsafy2005/4R-ONLINE/releases/download/v1.0/4R.ONLINE.apk',
  LEGACY_ANDROID_APK_URLS: new Set([
    'https://github.com/elsafy2005/4R-ONLINE/releases/download/v1.0/4R.ONLINE.apk',
    'https://github.com/elsafy2005/4R-ONLINE/releases/download/v1.1/4R.ONLINE.apk'
  ]),
  ADMIN_EMAILS: new Set(['zezosoly015@gmail.com', 'zezosoly66@gmail.com']),
  FREE_SHIPPING_THRESHOLD_EGP: 1000,
  STANDARD_SHIPPING_FEE_EGP: 50,

  PROMO_RULES: [
    {
      code: '4R10',
      percentDiscount: 0.1,
      fixedDiscountEgp: 0,
      minOrderEgp: 0,
      maxDiscountEgp: 300,
      descriptionAr: 'خصم 10% (حد أقصى 300 ج.م)'
    },
    {
      code: 'TECH10',
      percentDiscount: 0.1,
      fixedDiscountEgp: 0,
      minOrderEgp: 0,
      maxDiscountEgp: 300,
      descriptionAr: 'خصم 10% (حد أقصى 300 ج.م)'
    },
    {
      code: 'GAMER50',
      percentDiscount: 0,
      fixedDiscountEgp: 50,
      minOrderEgp: 400,
      maxDiscountEgp: 300,
      descriptionAr: 'خصم فوري 50 ج.م للطلبات من 400 ج.م'
    }
  ] as PromoRule[],

  normalizeDigits(raw: string): string {
    let out = '';
    for (const ch of raw.trim()) {
      const code = ch.charCodeAt(0);
      if (code >= 0x0660 && code <= 0x0669) {
        out += String.fromCharCode(0x0030 + (code - 0x0660));
      } else if (code >= 0x06f0 && code <= 0x06f9) {
        out += String.fromCharCode(0x0030 + (code - 0x06f0));
      } else {
        out += ch;
      }
    }
    return out;
  },

  normalizeEgyptianPhone(raw: string): string {
    let cleaned = StoreConfig.normalizeDigits(raw)
      .replaceAll(' ', '')
      .replaceAll('-', '')
      .replaceAll('(', '')
      .replaceAll(')', '');
    if (cleaned.startsWith('+20')) {
      cleaned = '0' + cleaned.slice(3);
    } else if (cleaned.startsWith('0020')) {
      cleaned = '0' + cleaned.slice(4);
    } else if (cleaned.startsWith('20') && cleaned.length === 12) {
      cleaned = '0' + cleaned.slice(2);
    }
    return cleaned;
  },

  isValidEgyptianMobile(raw: string): boolean {
    return /^01[0125][0-9]{8}$/.test(StoreConfig.normalizeEgyptianPhone(raw));
  },

  isValidInstaPaySender(raw: string): boolean {
    const cleaned = StoreConfig.normalizeDigits(raw).trim();
    return (
      StoreConfig.isValidEgyptianMobile(cleaned) ||
      (cleaned.length >= 4 && !cleaned.includes(' '))
    );
  }
};

export function formatEgp(amount: number): string {
  const rounded = Math.round(amount);
  return `${rounded.toLocaleString('en-US')} ج.م`;
}

export function formatNumberAr(num: number): string {
  return num.toLocaleString('en-US');
}
