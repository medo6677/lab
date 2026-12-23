import { LAB_CHALLENGES } from './challenges'
import { useChallengesStore } from './useChallengesStore'

interface ChallengesDrawerProps {
  open: boolean
  onClose: () => void
}

const totalPoints = LAB_CHALLENGES.reduce((sum, c) => sum + c.points, 0)

export function ChallengesDrawer({ open, onClose }: ChallengesDrawerProps) {
  const completed = useChallengesStore((state) => state.completed)
  const earnedPoints = LAB_CHALLENGES.reduce(
    (sum, c) => sum + (completed.has(c.id) ? c.points : 0),
    0,
  )

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="تحديات المعمل"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-700"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-slate-100">تحديات الكيمياء</h2>
            <p className="text-xs text-amber-300">
              النقاط: {earnedPoints} / {totalPoints} · أنجزت {completed.size} من{' '}
              {LAB_CHALLENGES.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-bold text-slate-200 active:bg-slate-700"
          >
            إغلاق
          </button>
        </div>

        <ul className="flex flex-1 flex-col gap-2.5 overflow-y-auto p-3">
          {LAB_CHALLENGES.map((challenge) => {
            const done = completed.has(challenge.id)
            return (
              <li
                key={challenge.id}
                className={`rounded-xl p-3 ring-1 ${
                  done
                    ? 'bg-emerald-950/45 ring-emerald-600/60'
                    : 'bg-slate-950/60 ring-slate-800'
                }`}
              >
                <div className="mb-1 flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-100">
                    {challenge.id}. {challenge.title}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      done
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                    }`}
                  >
                    {done ? 'مكتمل' : `${challenge.points} نقطة`}
                  </span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-300">{challenge.goal}</p>
                <p className="mt-1 text-[10px] text-sky-300/90">تلميح: {challenge.hint}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
