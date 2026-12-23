import { useEffect, useState } from 'react'
import { useLabStore } from '../store/useLabStore'
import { getSubstance } from '../domain/substances'
import { reactionCount } from '../domain/reactions'
import { REAGENT_BOTTLES } from '../scene/layout'
import { useARStore } from '../xr/useARStore'
import { xrStore } from '../xr/xrStore'
import { isMuted, toggleMuted } from '../audio/sfx'
import { Equation } from './Equation'
import { ExperimentsDrawer } from './ExperimentsDrawer'
import { ChallengesDrawer } from './ChallengesDrawer'
import { LAB_CHALLENGES } from './challenges'
import { useDiscoveredStore } from './useDiscoveredStore'
import { useChallengesStore } from './useChallengesStore'

interface LabHUDProps {
  inAR: boolean
  arSupported: boolean | null
  arError: string | null
  onEnterAR: () => void
  onExitAR: () => void
}

const totalReactions = reactionCount()

export function LabHUD({ inAR, arSupported, arError, onEnterAR, onExitAR }: LabHUDProps) {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [challengesOpen, setChallengesOpen] = useState(false)
  const [muted, setMutedState] = useState(() => isMuted())

  const emptyVessel = useLabStore((state) => state.emptyVessel)
  const selected = useLabStore((state) => state.selected)
  const dragging = useLabStore((state) => state.dragging)
  const hoveringBeaker = useLabStore((state) => state.hoveringBeaker)
  const contents = useLabStore((state) => state.contents)
  const lastReaction = useLabStore((state) => state.lastReaction)
  const heatOn = useLabStore((state) => state.heatOn)
  const beakerOnBurner = useLabStore((state) => state.beakerOnBurner)
  const heatProgress = useLabStore((state) => state.heatProgress)
  const heatReady = useLabStore((state) => state.heatReady)
  const toggleHeat = useLabStore((state) => state.toggleHeat)
  const toggleBeakerOnBurner = useLabStore((state) => state.toggleBeakerOnBurner)
  const addIndicator = useLabStore((state) => state.addIndicator)

  const placed = useARStore((state) => state.placed)
  const surfaceFound = useARStore((state) => state.surfaceFound)
  const requestPlace = useARStore((state) => state.requestPlace)
  const resetPlacement = useARStore((state) => state.resetPlacement)

  const discovered = useDiscoveredStore((state) => state.discovered)
  const markDiscovered = useDiscoveredStore((state) => state.markDiscovered)
  const completedChallenges = useChallengesStore((state) => state.completed)
  const checkChallenge = useChallengesStore((state) => state.checkReaction)

  useEffect(() => {
    if (lastReaction?.kind === 'fired') {
      markDiscovered(lastReaction.reaction.id)
      checkChallenge(lastReaction.reaction.id)
    }
  }, [lastReaction, markDiscovered, checkChallenge])

  const selectedBottle = REAGENT_BOTTLES.find((bottle) => bottle.id === selected) ?? null
  const draggingBottle = REAGENT_BOTTLES.find((bottle) => bottle.id === dragging) ?? null
  const formulas = Array.from(contents, (id) => getSubstance(id)?.formula ?? id)
  const needsHeat = contents.has('cuoh2') || contents.has('cuso4_5h2o')
  const percent = Math.round(heatProgress * 100)
  const isExothermic =
    lastReaction?.kind === 'fired' && lastReaction.reaction.exothermic === true
  const temperatureC =
    heatOn && beakerOnBurner
      ? Math.round(25 + Math.max(0.15, heatProgress) * 67)
      : isExothermic
        ? 56
        : 25

  const isScanning = inAR && !placed

  const handleToggleMute = () => {
    setMutedState(toggleMuted())
  }

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col items-center gap-1 px-3 pt-2">
        {/* AR session controls bar */}
        <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2">
          {inAR ? (
            <>
              <button
                type="button"
                onClick={onExitAR}
                className="rounded-xl bg-slate-900/90 px-3 py-1.5 text-[11px] font-bold text-slate-100 ring-1 ring-slate-700 active:bg-slate-800"
              >
                خروج من AR
              </button>
              {placed && (
                <button
                  type="button"
                  onClick={resetPlacement}
                  className="rounded-xl bg-slate-900/90 px-3 py-1.5 text-[11px] font-bold text-emerald-300 ring-1 ring-emerald-700/60 active:bg-slate-800"
                >
                  نقل المختبر
                </button>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onEnterAR}
              disabled={arSupported === false}
              className={
                arSupported === false
                  ? 'rounded-xl bg-slate-800/90 px-3 py-1.5 text-[11px] font-semibold text-slate-400 ring-1 ring-slate-700'
                  : 'rounded-xl bg-emerald-500 px-3 py-1.5 text-[11px] font-bold text-slate-950 shadow-lg active:bg-emerald-400'
              }
            >
              {arSupported === false
                ? 'وضع المعاينة ثلاثية الأبعاد (AR غير مدعوم هنا)'
                : 'دخول الواقع المعزز (AR)'}
            </button>
          )}

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={muted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="rounded-xl bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-bold text-slate-200 ring-1 ring-slate-700 active:bg-slate-800"
            >
              {muted ? 'صامت' : 'صوت'}
            </button>
            <button
              type="button"
              onClick={() => setChallengesOpen(true)}
              className="rounded-xl bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-bold text-amber-300 ring-1 ring-slate-700 active:bg-slate-800"
            >
              التحديات ({completedChallenges.size}/{LAB_CHALLENGES.length})
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-xl bg-slate-900/90 px-2.5 py-1.5 text-[11px] font-bold text-sky-300 ring-1 ring-slate-700 active:bg-slate-800"
            >
              التجارب ({discovered.size}/{totalReactions})
            </button>
          </div>
        </div>

        {arError !== null && (
          <p className="max-w-[22rem] rounded-xl bg-rose-950/90 px-3 py-1 text-center text-[11px] text-rose-200 ring-1 ring-rose-700/60">
            {arError}
          </p>
        )}

        {isScanning ? (
          <p className="mt-1 max-w-[22rem] rounded-2xl bg-slate-900/90 px-4 py-1.5 text-center text-xs font-semibold text-emerald-200 ring-1 ring-emerald-600/50">
            {surfaceFound
              ? 'تم اكتشاف السطح — اضغط على الشاشة أو زر التثبيت لوضع المختبر'
              : 'حرّك الموبايل ببطء ناحية طاولة أو سطح مستوٍ...'}
          </p>
        ) : (
          <>
            {draggingBottle !== null && hoveringBeaker ? (
              <p className="max-w-[22rem] rounded-2xl bg-emerald-600/95 px-3.5 py-1 text-center text-xs font-bold text-slate-950 shadow-lg">
                أفلت لإضافة {draggingBottle.arabicName}{' '}
                <span dir="ltr">({draggingBottle.formula})</span> إلى الكأس
              </p>
            ) : (
              <p className="max-w-[22rem] rounded-2xl bg-slate-900/85 px-3.5 py-1 text-center text-[11px] font-medium leading-relaxed text-slate-200 ring-1 ring-slate-700">
                {selectedBottle ? (
                  <>
                    اخترت{' '}
                    <span className="font-bold text-emerald-300">
                      {selectedBottle.arabicName}
                    </span>{' '}
                    — اضغط على الكأس
                  </>
                ) : (
                  'اسحب زجاجة على الكأس، أو اضغط على زجاجة وبعدين على الكأس'
                )}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <p className="max-w-[22rem] rounded-2xl bg-slate-900/75 px-3.5 py-0.5 text-center text-[11px] leading-relaxed text-slate-300 ring-1 ring-slate-800">
                {formulas.length === 0 ? (
                  'الكأس فاضي'
                ) : (
                  <>
                    اللي في الكأس:{' '}
                    <span dir="ltr" className="font-medium text-slate-100">
                      {formulas.join(' + ')}
                    </span>
                  </>
                )}
              </p>
              <span
                dir="ltr"
                className={`rounded-2xl px-2.5 py-0.5 text-[11px] font-bold ring-1 ${
                  temperatureC >= 60
                    ? 'bg-orange-950/90 text-orange-300 ring-orange-600/60'
                    : temperatureC >= 40
                      ? 'bg-amber-950/90 text-amber-300 ring-amber-600/60'
                      : 'bg-slate-900/80 text-sky-300 ring-slate-800'
                }`}
              >
                {temperatureC}°C
              </span>
            </div>

            {lastReaction?.kind === 'fired' && (
              <div className="max-w-[23rem] rounded-2xl bg-emerald-950/90 px-3.5 py-1.5 text-center ring-1 ring-emerald-600/60">
                <p className="text-xs font-bold text-emerald-100">{lastReaction.reaction.effect}</p>
                <div className="my-1 overflow-x-auto rounded-lg bg-slate-950/60 px-2 py-1 text-xs text-slate-100">
                  <Equation mhchem={lastReaction.reaction.equation} />
                </div>
                <p className="text-[11px] leading-relaxed text-emerald-50/90">
                  {lastReaction.reaction.arabic}
                </p>
                {lastReaction.reaction.toxic && (
                  <p className="mt-0.5 text-[11px] font-bold text-rose-300">
                    تحذير: الناتج سام — اتعامل بحذر
                  </p>
                )}
              </div>
            )}

            {lastReaction?.kind === 'no-match' && contents.size > 0 && (
              <p className="max-w-[22rem] rounded-2xl bg-slate-900/85 px-3.5 py-0.5 text-center text-[11px] leading-relaxed text-slate-300 ring-1 ring-slate-700">
                {lastReaction.message}
              </p>
            )}

            {needsHeat && !heatReady && (
              <p className="max-w-[22rem] rounded-2xl bg-amber-950/85 px-3.5 py-0.5 text-center text-[11px] font-semibold leading-relaxed text-amber-200 ring-1 ring-amber-700/50">
                {heatOn && beakerOnBurner
                  ? 'جاري التسخين فوق النار... استنى 3 ثواني لحد ما التفاعل يتم'
                  : heatOn && !beakerOnBurner
                    ? 'النار شغالة — اسحب الكأس وحطه فوق الموقد عشان يسخن'
                    : !heatOn && beakerOnBurner
                      ? 'الكأس على الموقد — شغّل النار عشان يبدأ التسخين'
                      : 'التفاعل ده محتاج تحط الكأس على الموقد وتشغّل النار 3 ثواني'}
              </p>
            )}
            {!needsHeat && heatOn && !beakerOnBurner && (
              <p className="max-w-[22rem] rounded-2xl bg-amber-950/75 px-3.5 py-0.5 text-center text-[11px] font-medium leading-relaxed text-amber-200 ring-1 ring-amber-700/40">
                الموقد شغال — اسحب الكأس وحطه فوق الموقد للتسخين
              </p>
            )}
          </>
        )}
      </div>

      <div className="pointer-events-auto fixed inset-x-0 bottom-3 z-20 flex flex-col items-center gap-1.5 px-3">
        {isScanning ? (
          <button
            type="button"
            onClick={requestPlace}
            disabled={!surfaceFound}
            className={
              surfaceFound
                ? 'rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg active:bg-emerald-400'
                : 'rounded-xl bg-slate-800/85 px-5 py-2.5 text-sm font-semibold text-slate-400 ring-1 ring-slate-700'
            }
          >
            {surfaceFound ? 'ثبّت المختبر هنا' : 'بندور على سطح...'}
          </button>
        ) : (
          <>
            {heatOn && beakerOnBurner && !heatReady && (
              <div className="w-full max-w-xs rounded-xl bg-slate-900/90 px-3 py-1.5 ring-1 ring-amber-500/40">
                <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-amber-200">
                  <span>جاري التسخين فوق الموقد</span>
                  <span>{percent}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: `${percent}%` }} />
                </div>
              </div>
            )}
            {heatOn && beakerOnBurner && heatReady && (
              <p className="rounded-full bg-amber-500/20 px-3 py-0.5 text-[11px] font-semibold text-amber-200 ring-1 ring-amber-400/40">
                الكأس سخن والحرارة جاهزة
              </p>
            )}

            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={toggleBeakerOnBurner}
                className={
                  beakerOnBurner
                    ? 'rounded-xl bg-orange-500 px-2.5 py-2 text-[11px] font-bold text-slate-950 shadow-lg active:bg-orange-400'
                    : 'rounded-xl bg-slate-800 px-2.5 py-2 text-[11px] font-bold text-amber-200 ring-1 ring-amber-500/40 shadow-lg active:bg-slate-700'
                }
              >
                {beakerOnBurner ? 'نزّل الكأس' : 'حط الكأس على النار'}
              </button>
              <button
                type="button"
                onClick={toggleHeat}
                className={
                  heatOn
                    ? 'rounded-xl bg-amber-400 px-2.5 py-2 text-[11px] font-bold text-slate-950 shadow-lg active:bg-amber-300'
                    : 'rounded-xl bg-amber-600 px-2.5 py-2 text-[11px] font-bold text-white shadow-lg active:bg-amber-500'
                }
              >
                {heatOn ? 'إطفاء النار' : 'تشغيل النار'}
              </button>
              <button
                type="button"
                onClick={addIndicator}
                className="rounded-xl bg-pink-600 px-2.5 py-2 text-[11px] font-bold text-white shadow-lg active:bg-pink-500"
              >
                فينولفثالين
              </button>
              <button
                type="button"
                onClick={emptyVessel}
                className="rounded-xl bg-red-500 px-2.5 py-2 text-[11px] font-bold text-white shadow-lg shadow-red-950/40 active:bg-red-400"
              >
                إفراغ
              </button>
            </div>
          </>
        )}
      </div>

      <ExperimentsDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
      <ChallengesDrawer open={challengesOpen} onClose={() => setChallengesOpen(false)} />
    </>
  )
}

export function enterARSession(setError: (msg: string | null) => void): void {
  setError(null)
  void xrStore.enterAR().catch(() => {
    setError('مقدرناش نبدأ الواقع المعزز. لو ظهر تنبيه عن طبقة عائمة، اقفل فقاعات التطبيقات أو أي نافذة فوق Chrome وجرب تاني. اتأكد كمان إن إذن الكاميرا مسموح للموقع.')
  })
}
