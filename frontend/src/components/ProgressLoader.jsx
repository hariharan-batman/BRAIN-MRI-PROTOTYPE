import { Check, LoaderCircle } from "lucide-react";

function ProgressLoader({ steps, currentStep }) {
  return (
    <div className="stepper">
      {steps.map((step, index) => {
        const done = index < currentStep;
        const active = index === currentStep;

        return (
          <div
            key={step.label}
            className={`step-item ${done ? "done" : ""} ${active ? "active" : ""}`}
          >
            <div className="step-dot" aria-hidden="true">
              {done ? <Check size={10} /> : active ? <LoaderCircle size={10} className="spin" /> : null}
            </div>
            <span>{step.label}</span>
          </div>
        );
      })}
    </div>
  );
}

export default ProgressLoader;
