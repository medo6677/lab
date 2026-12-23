import { useState } from 'react'
import { Preview } from './scene/Preview'

const steps = [
  'اختَر تجربة جاهزة أو تحدٍّ صعب',
  'ضع المختبر على الطاولة',
  'أضف المواد عن طريق السحب أو بالنقر',
  'راقب التفاعل فورًا: لون، ترسيب، غاز، حرارة',
  'اقرأ المعادلة المتوازنة والشرح بالعربية',
]

export default function App() {
  const [started, setStarted] = useState(false)

  return (
    <main className="home-page" dir="rtl">
      {!started ? (
        <div className="home-shell">
          <header className="site-header">
            <a className="brand" href="#" aria-label="مختبر الكيمياء الافتراضي">
              <span className="brand-mark" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M9 3h6M10 3v6.2L5.5 17a2.6 2.6 0 0 0 2.2 4h8.6a2.6 2.6 0 0 0 2.2-4L14 9.2V3" />
                  <path d="M7.5 16h9" />
                </svg>
              </span>
              <span>مختبر الكيمياء <b>الافتراضي</b></span>
            </a>
            <span className="header-note">
              <span className="status-dot" />
              تجارب تفاعلية على موبايلك
            </span>
          </header>

          <section className="hero">
            <div className="hero-copy">
              <p className="eyebrow"><span /> العلم أقرب مما تتخيّل</p>
              <h1>
                جرّب الكيمياء
                <br />
                <span>بإيدك.</span>
              </h1>
              <p className="hero-description">
                حوّل أي ترابيزة لمختبر تفاعلي. اختار المواد، اخلطها، وشوف التفاعل
                قدامك بالواقع المعزّز.
              </p>
              <div className="hero-actions">
                <button
                  type="button"
                  onClick={() => setStarted(true)}
                  className="start-button"
                >
                  ابدأ التجربة
                  <span aria-hidden="true">←</span>
                </button>
                <span className="compatibility">
                  <span aria-hidden="true">✦</span>
                  محتاج Chrome على Android
                </span>
              </div>
              <div className="hero-proof">
                <span className="proof-icon" aria-hidden="true">◎</span>
                <p>من غير حساب، ومن غير تجهيزات خاصة</p>
              </div>
            </div>

            <div className="hero-art" aria-label="رسم توضيحي لأدوات المختبر">
              <div className="art-glow" />
              <div className="art-grid" />
              <div className="orbit orbit-one" />
              <div className="orbit orbit-two" />
              <div className="art-equation" dir="ltr">
                <span>HCl</span>
                <b>+</b>
                <span>NaOH</span>
                <b>→</b>
                <span>NaCl + H₂O</span>
              </div>
              <div className="flask flask-large" aria-hidden="true">
                <div className="flask-neck" />
                <div className="flask-liquid liquid-mint" />
                <span className="bubble bubble-one" />
                <span className="bubble bubble-two" />
                <span className="bubble bubble-three" />
              </div>
              <div className="flask flask-small" aria-hidden="true">
                <div className="flask-neck" />
                <div className="flask-liquid liquid-blue" />
              </div>
              <div className="art-caption caption-top">
                <span className="caption-icon">↗</span>
                <span><b>تفاعل لحظي</b><small>شوف النتيجة بنفسك</small></span>
              </div>
              <div className="art-caption caption-bottom">
                <span className="caption-pulse" />
                <span><b>معادلات حقيقية</b><small>من تجارب المعمل</small></span>
              </div>
              <span className="sparkle sparkle-one" aria-hidden="true">✳</span>
              <span className="sparkle sparkle-two" aria-hidden="true">✳</span>
            </div>
          </section>

          <section className="how-section" aria-labelledby="how-title">
            <div className="section-heading">
              <div>
                <p className="section-kicker">ببساطة كده</p>
                <h2 id="how-title">مختبرك في ٣ خطوات</h2>
              </div>
              <p>استكشف التفاعلات وشوف تفاصيلها خطوة بخطوة.</p>
            </div>
            <ol className="steps-grid">
              {steps.slice(1, 4).map((step, index) => (
                <li className="step-card" key={step}>
                  <span className="step-number">0{index + 1}</span>
                  <span className="step-icon" aria-hidden="true">
                    {['⌖', '＋', '◉'][index]}
                  </span>
                  <h3>{['اختار مكانك', 'ضيف المواد', 'تابع التفاعل'][index]}</h3>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>

          <footer className="site-footer">
            <span>مختبر الكيمياء الافتراضي</span>
            <span>نسخة ١ · تجربة تعليمية تفاعلية</span>
          </footer>
        </div>
      ) : (
        <Preview />
      )}
    </main>
  )
}
