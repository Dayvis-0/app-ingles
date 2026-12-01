import { ArrowLeft, Check } from "lucide-react";
import { ETAPAS_LECCION } from "./etapas";

interface LessonProgressBarProps {
  currentStepIndex: number;
  lessonTitle: string;
  onSelectStep: (index: number) => void;
  onBackToMenu: () => void;
}

export default function LessonProgressBar({
  currentStepIndex,
  lessonTitle,
  onSelectStep,
  onBackToMenu,
}: LessonProgressBarProps) {
  const totalSteps = ETAPAS_LECCION.length;
  const safeIndex = Math.max(0, Math.min(currentStepIndex, totalSteps - 1));
  const currentStep = ETAPAS_LECCION[safeIndex];

  return (
    <header className="sticky top-0 z-20 bg-white border-b-2 border-slate-200 shadow-xs">
      <div className="max-w-5xl w-full mx-auto px-3 py-3 md:px-8 space-y-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToMenu}
            aria-label="Volver a mis lecciones"
            className="inline-flex items-center justify-center w-10 h-10 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="min-w-0 flex-1">
            <p
              className="text-base md:text-lg font-black text-slate-800 truncate"
              title={lessonTitle}
            >
              {lessonTitle}
            </p>
            <p className="text-xs font-bold text-[#1cb0f6] truncate">
              {currentStep.label}
            </p>
          </div>
        </div>

        {/* 5-step interactive stepper */}
        <nav aria-label="Etapas de la lección" className="grid grid-cols-5 gap-1.5">
          {ETAPAS_LECCION.map((step, i) => {
            const isCompleted = i < safeIndex;
            const isActive = i === safeIndex;

            return (
              <button
                key={step.key}
                type="button"
                onClick={() => onSelectStep(i)}
                aria-current={isActive ? "step" : undefined}
                title={`Etapa ${step.number}: ${step.label}`}
                className={`flex items-center justify-center gap-1 px-1.5 py-1.5 rounded-xl border-2 text-[11px] md:text-xs font-extrabold transition-all cursor-pointer truncate ${
                  isActive
                    ? "bg-sky-50 border-[#1cb0f6] text-[#1cb0f6] shadow-xs"
                    : isCompleted
                      ? "bg-emerald-50 border-emerald-300 text-emerald-700 hover:bg-emerald-100/70"
                      : "bg-slate-50 border-slate-200 text-slate-400 hover:border-slate-300 hover:text-slate-600"
                }`}
              >
                <span
                  className={`w-4 h-4 md:w-5 md:h-5 rounded-full inline-flex items-center justify-center text-[10px] font-black shrink-0 ${
                    isActive
                      ? "bg-[#1cb0f6] text-white"
                      : isCompleted
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-200 text-slate-600"
                  }`}
                >
                  {isCompleted ? <Check className="w-3 h-3 stroke-[3px]" /> : step.number}
                </span>
                <span className="truncate md:hidden">{step.shortLabel}</span>
                <span className="truncate hidden md:inline">{step.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
