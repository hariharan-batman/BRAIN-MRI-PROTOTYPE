import { Brain } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import ProgressLoader from "../components/ProgressLoader";
import { processScan } from "../api/mriApi";

const steps = [
  { label: "Upload Complete" },
  { label: "Preprocessing Image" },
  { label: "Detecting Suspicious Regions" },
  { label: "Generating Highlights" },
  { label: "Extracting Slice Views" },
  { label: "Generating Report" },
];

const messages = [
  "Upload complete.",
  "Applying Gaussian blur and CLAHE...",
  "Running threshold and contour analysis...",
  "Drawing region contours and bounding boxes...",
  "Extracting axial, coronal, sagittal views...",
  "Building PDF report assets...",
];

function ProcessingPage() {
  const { scanId } = useParams();
  const navigate = useNavigate();

  const [currentStep, setCurrentStep] = useState(1);
  const [statusMessage, setStatusMessage] = useState(messages[1]);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    const interval = setInterval(() => {
      setCurrentStep((previous) => {
        if (previous >= steps.length - 1) {
          return previous;
        }
        const next = previous + 1;
        setStatusMessage(messages[next]);
        return next;
      });
    }, 1500);

    async function runPipeline() {
      try {
        await processScan(scanId);
        if (cancelled) {
          return;
        }

        setCurrentStep(steps.length - 1);
        setStatusMessage("Pipeline complete. Redirecting to results...");

        setTimeout(() => {
          navigate(`/results/${scanId}`);
        }, 900);
      } catch (error) {
        clearInterval(interval);
        if (cancelled) {
          return;
        }

        const message =
          error?.response?.data?.detail || "Processing failed. Please try uploading again.";
        setErrorMessage(message);
        toast.error(message);
      }
    }

    runPipeline();

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [navigate, scanId]);

  if (errorMessage) {
    return (
      <section className="glass-card section-block" style={{ textAlign: "center" }}>
        <h2 className="section-title">Processing Failed</h2>
        <p className="text-muted">{errorMessage}</p>
        <div className="actions-row" style={{ justifyContent: "center", marginTop: "12px" }}>
          <button type="button" className="secondary-btn" onClick={() => navigate(`/processing/${scanId}`)}>
            Try Again
          </button>
          <button type="button" className="ghost-btn" onClick={() => navigate("/upload")}>Back to Upload</button>
        </div>
      </section>
    );
  }

  return (
    <section className="glass-card section-block" style={{ maxWidth: "780px", margin: "0 auto" }}>
      <div style={{ display: "grid", placeItems: "center", marginBottom: "18px" }}>
        <div
          style={{
            width: "86px",
            height: "86px",
            borderRadius: "50%",
            display: "grid",
            placeItems: "center",
            border: "1px solid rgba(0,245,255,0.35)",
            animation: "glow-pulse 2.1s infinite",
          }}
        >
          <Brain size={34} color="#00F5FF" />
        </div>
      </div>

      <ProgressLoader steps={steps} currentStep={currentStep} />

      <div className="status-line mono">{statusMessage}</div>
      <p className="text-muted" style={{ marginTop: "10px" }}>
        Session ID: <span className="mono">{scanId}</span>
      </p>
    </section>
  );
}

export default ProcessingPage;
