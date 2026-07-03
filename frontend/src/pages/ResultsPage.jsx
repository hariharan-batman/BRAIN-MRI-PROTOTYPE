import { ArrowLeft, Download, FileText, Loader2, ScanSearch } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { downloadReport, getResults, toAssetUrl } from "../api/mriApi";
import HighlightedScanViewer from "../components/HighlightedScanViewer";
import RegionInfoCard from "../components/RegionInfoCard";
import ScanPreview from "../components/ScanPreview";
import SliceViewer from "../components/SliceViewer";

const ThreeDViewer = lazy(() => import("../components/ThreeDViewer"));

function ResultsPage() {
  const { scanId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState(null);
  const [threeDEnabled, setThreeDEnabled] = useState(false);

  useEffect(() => {
    let ignore = false;

    async function loadResults() {
      setLoading(true);
      try {
        const data = await getResults(scanId);
        if (ignore) {
          return;
        }
        setResult(data);
      } catch (error) {
        if (ignore) {
          return;
        }
        const message = error?.response?.data?.detail || "Failed to load scan results";
        setErrorMessage(message);
        toast.error(message);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadResults();
    return () => {
      ignore = true;
    };
  }, [scanId]);

  const originalImage = useMemo(() => toAssetUrl(result?.original_image_url), [result]);
  const highlightedImage = useMemo(() => toAssetUrl(result?.highlighted_image_url), [result]);
  const slices = useMemo(
    () => ({
      axial: toAssetUrl(result?.slices?.axial),
      coronal: toAssetUrl(result?.slices?.coronal),
      sagittal: toAssetUrl(result?.slices?.sagittal),
    }),
    [result]
  );

  if (loading) {
    return (
      <section className="glass-card section-block" style={{ textAlign: "center" }}>
        <Loader2 size={24} className="spin" style={{ margin: "0 auto" }} />
        <p className="text-muted" style={{ marginTop: "10px" }}>
          Loading results...
        </p>
      </section>
    );
  }

  if (errorMessage || !result) {
    return (
      <section className="glass-card section-block" style={{ textAlign: "center" }}>
        <h2 className="section-title">Unable to load results</h2>
        <p className="text-muted">{errorMessage || "Missing result data"}</p>
        <div className="actions-row" style={{ justifyContent: "center", marginTop: "12px" }}>
          <button type="button" className="ghost-btn" onClick={() => navigate("/upload")}>New Scan</button>
        </div>
      </section>
    );
  }

  const suspiciousFound = Boolean(result.suspicious_found);
  const canUseThreeD = Boolean(result.three_d?.enabled);

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Analysis Results</h1>
          <div className="actions-row" style={{ marginTop: "10px" }}>
            <span className="status-badge mono">{scanId}</span>
            <span className={`status-badge ${suspiciousFound ? "status-alert" : "status-ok"}`}>
              {suspiciousFound ? "Suspicious Regions Found" : "No Regions Detected"}
            </span>
          </div>
        </div>

        <div className="actions-row">
          <button type="button" className="secondary-btn" onClick={() => downloadReport(scanId)}>
            <Download size={16} /> Download Report
          </button>
          <button type="button" className="ghost-btn" onClick={() => navigate("/upload")}>
            <ArrowLeft size={16} /> New Scan
          </button>
        </div>
      </header>

      <section className="grid-2">
        <ScanPreview
          label="Original Scan"
          imageUrl={originalImage}
          placeholderText="Original image preview unavailable"
        />
        <HighlightedScanViewer imageUrl={highlightedImage} regions={result.regions || []} />
      </section>

      <section className="glass-card section-block" style={{ marginTop: "16px" }}>
        <h3 className="section-title">Region Insights</h3>
        {(result.regions || []).length ? (
          <div className="regions-grid">
            {result.regions.map((region) => (
              <RegionInfoCard key={region.region_id} region={region} />
            ))}
          </div>
        ) : (
          <div className="status-badge status-ok">No suspicious regions detected in this scan.</div>
        )}
      </section>

      <div style={{ marginTop: "16px" }}>
        <SliceViewer slices={slices} />
      </div>

      <section className="glass-card section-block" style={{ marginTop: "16px" }}>
        <div className="actions-row" style={{ justifyContent: "space-between" }}>
          <h3 className="section-title" style={{ marginBottom: 0 }}>
            3D Brain Model Preview
          </h3>
          <button
            type="button"
            className="secondary-btn"
            onClick={() => setThreeDEnabled((state) => !state)}
            disabled={!canUseThreeD}
          >
            <ScanSearch size={16} />
            {threeDEnabled ? "Disable 3D View" : "Enable 3D View"}
          </button>
        </div>

        {canUseThreeD ? (
          <Suspense fallback={<p className="placeholder">Preparing 3D renderer...</p>}>
            <ThreeDViewer
              enabled={threeDEnabled}
              slices={slices}
              fallbackImage={originalImage || toAssetUrl(result?.preprocessed_image_url)}
              overlayMaskSource={highlightedImage}
              isImageInput={result.file_type === "image"}
            />
          </Suspense>
        ) : (
          <p className="placeholder">3D metadata is unavailable for this scan.</p>
        )}
      </section>

      <div className="actions-row" style={{ marginTop: "16px", justifyContent: "space-between" }}>
        <button type="button" className="ghost-btn" onClick={() => navigate("/upload")}>
          &larr; Upload New Scan
        </button>
        <button type="button" className="primary-btn" onClick={() => navigate(`/report/${scanId}`)}>
          <FileText size={16} /> View Full Report ->
        </button>
      </div>
    </div>
  );
}

export default ResultsPage;
