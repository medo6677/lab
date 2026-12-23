export interface LabChallenge {
  id: number
  title: string
  goal: string
  hint: string
  reactionId: number
  points: number
}

export const LAB_CHALLENGES: readonly LabChallenge[] = [
  {
    id: 1,
    title: 'راسب أبيض ناصع',
    goal: 'كوّن راسبًا أبيض من كلوريد الفضة.',
    hint: 'اخلط نترات الفضة (AgNO₃) مع كلوريد الصوديوم (NaCl).',
    reactionId: 2,
    points: 10,
  },
  {
    id: 2,
    title: 'المطر الذهبي',
    goal: 'اصنع راسبًا أصفر سامًا من يوديد الرصاص.',
    hint: 'اخلط نترات الرصاص (Pb(NO₃)₂) مع يوديد البوتاسيوم (KI).',
    reactionId: 7,
    points: 15,
  },
  {
    id: 3,
    title: 'الراسب الأزرق',
    goal: 'كوّن راسبًا أزرق من هيدروكسيد النحاس الثنائي.',
    hint: 'أضف هيدروكسيد الصوديوم (NaOH) إلى محلول كبريتات النحاس (CuSO₄).',
    reactionId: 4,
    points: 15,
  },
  {
    id: 4,
    title: 'من الأزرق للأسود',
    goal: 'حوّل راسب هيدروكسيد النحاس الأزرق إلى أكسيد النحاس الأسود.',
    hint: 'بعد تكوين Cu(OH)₂، ضع الكأس فوق الموقد وشغّل النار 3 ثوانٍ.',
    reactionId: 5,
    points: 25,
  },
  {
    id: 5,
    title: 'تفاعل طارد للحرارة',
    goal: 'أجرِ تفاعل تعادل يرفع حرارة المحلول.',
    hint: 'اخلط حمض الهيدروكلوريك (HCl) مع هيدروكسيد الصوديوم (NaOH).',
    reactionId: 1,
    points: 15,
  },
  {
    id: 6,
    title: 'نزع ماء التبلور',
    goal: 'سخّن بلورات كبريتات النحاس الزرقاء لتصبح بيضاء.',
    hint: 'ضع CuSO₄.5H₂O في الكأس وسخّنه فوق الموقد 3 ثوانٍ.',
    reactionId: 11,
    points: 20,
  },
]
