import { allReactions } from '../domain/reactions'
import { getSubstance } from '../domain/substances'
import { useLabStore } from '../store/useLabStore'
import { Equation } from './Equation'
import { useDiscoveredStore } from './useDiscoveredStore'

interface ExperimentsDrawerProps {
  open: boolean
  onClose: () => void
}

const reactions = allReactions()

export function ExperimentsDrawer({ open, onClose }: ExperimentsDrawerProps) {
  const discovered = useDiscoveredStore((state) => state.discovered)
  const loadExperiment = useLabStore((state) => state.loadExperiment)

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/75 p-2 backdrop-blur-sm sm:items-center"
      role="dialog"
      aria-modal="true"
      aria-label="دليل التجارب"
      onClick={onClose}
    >
      <div
        className="flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-slate-900 ring-1 ring-slate-700"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h2 className="text-base font-bold text-slate-100">دليل تجارب المعمل</h2>
            <p className="text-xs text-emerald-300">
              اكتشفت {discovered.size} من {reactions.length} تفاعل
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
          {reactions.map((reaction) => {
            const done = discovered.has(reaction.id)
            const reactantLabels = reaction.reactants.map(
              (id) => getSubstance(id)?.formula ?? id,
            )

            return (
              <li
                key={reaction.id}
                className={`rounded-xl p-3 ring-1 ${
                  done
                    ? 'bg-emerald-950/40 ring-emerald-700/60'
                    : 'bg-slate-950/60 ring-slate-800'
                }`}
              >
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-slate-300">
                      تجربة #{reaction.id}
                    </span>
                    {reaction.heatRequired && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold text-amber-300">
                        تسخين
                      </span>
                    )}
                    {reaction.toxic && (
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-300">
                        سام
                      </span>
                    )}
                    {reaction.exothermic && (
                      <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-[10px] font-bold text-orange-300">
                        طارد للحرارة
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      done
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {done ? 'تم اكتشافه' : 'لسه'}
                  </span>
                </div>

                <div className="mb-1 overflow-x-auto rounded-lg bg-slate-900/90 px-2.5 py-1.5 text-center text-xs text-slate-100">
                  <Equation mhchem={reaction.equation} />
                </div>

                <p className="text-[11px] leading-relaxed text-slate-300">{reaction.arabic}</p>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <p className="text-[10px] text-slate-400">
                    المتفاعلات:{' '}
                    <span dir="ltr" className="font-semibold text-slate-200">
                      {reactantLabels.join(' + ')}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      loadExperiment(reaction.reactants, reaction.heatRequired)
                      onClose()
                    }}
                    className="rounded-lg bg-emerald-500 px-2.5 py-1 text-[10px] font-bold text-slate-950 active:bg-emerald-400"
                  >
                    جرّب التفاعل
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
