import { DietPlanTemplate } from '../types/app';

export const DIET_PLANS: DietPlanTemplate[] = [
  {
    id: 'balanced_iranian',
    nameFa: 'رژیم متعادل ایرانی',
    tagline: 'سازگار با سفره روزمره خانواده بدون حذف غذاهای سنتی',
    description:
      'مدیریت هوشمند حجم برنج و نان در کنار خورشت‌های کم‌روغن، پروتئین کافی و سبزیجات تازه برای تداوم طولانی‌مدت بدون احساس محرومیت.',
    macroSplit: { proteinPct: 25, carbsPct: 48, fatPct: 27 },
    calorieAdjustment: -250,
    waterTargetGlasses: 8,
    sampleSchedule: [
      { mealType: 'breakfast', time: '۰۷:۳۰', suggestion: 'دو کف دست نان سنگک + پنیر سفید کم‌چرب + ۲ عدد گردو + چای و خیار', approxCalories: 350 },
      { mealType: 'lunch', time: '۱۳:۳۰', suggestion: '۲ کفگیر برنج + یک کاسه خورشت قورمه‌سبزی کم‌روغن + سالاد شیرازی', approxCalories: 540 },
      { mealType: 'snack', time: '۱۷:۰۰', suggestion: 'یک عدد سیب درختی + ۱۰ عدد بادام خام + چای سبز', approxCalories: 170 },
      { mealType: 'dinner', time: '۲۰:۳۰', suggestion: 'یک سیخ جوجه‌کباب سینه مرغ + سبزی خوردن + ماست و خیار', approxCalories: 420 },
    ],
  },
  {
    id: 'weight_loss',
    nameFa: 'کاهش وزن اصولی و پایدار',
    tagline: 'کسری کالری کنترل‌شده برای کاهش ۰.۵ تا ۰.۷ کیلوگرم در هفته',
    description:
      'تمرکز بر غذاهای با حجم بالا، فیبر زیاد و پروتئین مناسب جهت حفظ توده عضلانی و جلوگیری از گرسنگی عصبی در طول روز.',
    macroSplit: { proteinPct: 30, carbsPct: 40, fatPct: 30 },
    calorieAdjustment: -450,
    waterTargetGlasses: 10,
    sampleSchedule: [
      { mealType: 'breakfast', time: '۰۷:۴۵', suggestion: '۲ عدد تخم‌مرغ آب‌پز + ۱ کف دست نان سنگک + گوجه‌فرنگی و سبزی', approxCalories: 290 },
      { mealType: 'lunch', time: '۱۳:۰۰', suggestion: '۱۵۰ گرم سینه مرغ گریل + ۱ کفگیر برنج قهوه‌ای + بروکلی بخارپز', approxCalories: 430 },
      { mealType: 'snack', time: '۱۶:۴۵', suggestion: '۱۵۰ گرم ماست یونانی کم‌چرب + نصف پیمانه انار', approxCalories: 185 },
      { mealType: 'dinner', time: '۲۰:۰۰', suggestion: 'کاسه عدسی گرم خانگی + سالاد شیرازی با آبغوره', approxCalories: 320 },
    ],
  },
  {
    id: 'high_protein',
    nameFa: 'پرپروتئین ورزشی و عضله‌سازی',
    tagline: 'مناسب بدنسازان، دونده‌ها و ورزشکاران پرتمرین',
    description:
      'تامین ۱.۶ تا ۲ گرم پروتئین به ازای هر کیلوگرم وزن بدن همراه با کربوهیدرات پیچیده برای ریکاوری سریع عضلات و ارتقای توان تمرین.',
    macroSplit: { proteinPct: 36, carbsPct: 42, fatPct: 22 },
    calorieAdjustment: 200,
    waterTargetGlasses: 11,
    sampleSchedule: [
      { mealType: 'breakfast', time: '۰۷:۳۰', suggestion: 'اوتمیل جو دوسر + ۱ اسکوپ پروتئین وی + موز + کره بادام‌زمینی', approxCalories: 490 },
      { mealType: 'lunch', time: '۱۳:۳۰', suggestion: '۱۸۰ گرم کباب برگ یا سینه مرغ + ۲.۵ کفگیر برنج + ماست یونانی', approxCalories: 690 },
      { mealType: 'snack', time: '۱۷:۳۰', suggestion: 'قوطی تن ماهی رژیمی یا پروتئین بار + یک عدد سیب', approxCalories: 260 },
      { mealType: 'dinner', time: '۲۱:۰۰', suggestion: '۱۵۰ گرم ماهی سالمون گریل + سیب‌زمینی شیرین تنوری + سالاد', approxCalories: 520 },
    ],
  },
  {
    id: 'keto',
    nameFa: 'رژیم کم‌کربوهیدرات (کتوژنیک)',
    tagline: 'کربوهیدرات زیر ۱۰٪ با چربی‌های سالم و پروتئین متعادل',
    description:
      'کاهش شدید قندها و نشاسته‌ها جهت هدایت سوخت‌وساز بدن به سمت چربی‌سوزی؛ همراه با مصرف کافی آب، سبزیجات برگ‌سبز و الکترولیت‌ها.',
    macroSplit: { proteinPct: 25, carbsPct: 10, fatPct: 65 },
    calorieAdjustment: -350,
    waterTargetGlasses: 10,
    sampleSchedule: [
      { mealType: 'breakfast', time: '۰۸:۳۰', suggestion: 'املت قارچ و اسفناج با ۲ تخم‌مرغ + نصف آووکادو + گردو', approxCalories: 430 },
      { mealType: 'lunch', time: '۱۴:۰۰', suggestion: '۱ سیخ جوجه‌کباب زعفرانی + میرزاقاسمی + زیتون و سبزی', approxCalories: 520 },
      { mealType: 'snack', time: '۱۷:۳۰', suggestion: '۱۵ عدد پسته و بادام خام + پنیر سفید کم‌چرب', approxCalories: 220 },
      { mealType: 'dinner', time: '۲۰:۳۰', suggestion: '۱۵۰ گرم ماهی سالمون گریل + بروکلی بخارپز با روغن زیتون', approxCalories: 440 },
    ],
  },
  {
    id: 'mediterranean',
    nameFa: 'رژیم مدیترانه‌ای و سلامت قلب',
    tagline: 'غنی از روغن زیتون، ماهی، حبوبات، مغزها و آنتی‌اکسیدان‌ها',
    description:
      'الگوی تغذیه‌ای مورد تایید پژوهش‌های پزشکی برای کاهش التهاب، تنظیم قند خون و حفظ سلامت قلب و عروق در بلندمدت.',
    macroSplit: { proteinPct: 22, carbsPct: 45, fatPct: 33 },
    calorieAdjustment: -150,
    waterTargetGlasses: 9,
    sampleSchedule: [
      { mealType: 'breakfast', time: '۰۸:۰۰', suggestion: 'ماست یونانی + دانه چیا + گردو + میوه فصل + چای سبز', approxCalories: 360 },
      { mealType: 'lunch', time: '۱۳:۳۰', suggestion: 'سبزی‌پلو با ماهی قزل‌آلا + سالاد شیرازی با روغن زیتون بکر', approxCalories: 540 },
      { mealType: 'snack', time: '۱۷:۰۰', suggestion: 'حمص نخود و ارده با خیار و هویج تازه + ۲ عدد خرما', approxCalories: 210 },
      { mealType: 'dinner', time: '۲۰:۳۰', suggestion: 'سالاد سزار مرغ گریل + کینوا پخته + دوغ کم‌نمک', approxCalories: 420 },
    ],
  },
];
