import { ArrowLeft, Download, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";

import { downloadReport, getResults } from "../api/mriApi";
import ReportPanel from "../components/ReportPanel";

function ReportPage() {
  const { scanId } = useParams();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [scanData, setScanData] = useState(null);

  useEffect(() => {
    let ignore = false;

    async function loadReportData() {
      setLoading(true);
      try {
        const data = await getResults(scanId);
        if (ignore) {
          return;
        }
        setScanData(data);
      } catch (error) {
        if (ignore) {
          return;
        }
        const message = error?.response?.data?.detail || "Failed to load report data.";
        setErrorMessage(message);
        toast.error(message);
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadReportData();

    return () => {
      ignore = true;
    };
  }, [scanId]);

  const handleDownload = () => {
    downloadReport(scanId);
  };

  if (loading) {
    return (
      <section className="glass-card section-block" style={{ textAlign: "center" }}>
        <Loader2 size={24} className="spin" style={{ margin: "0 auto" }} />
        <p className="text-muted" style={{ marginTop: "10px" }}>
          Loading report...
        </p>
      </section>
    );
  }

  if (errorMessage || !scanData) {
    return (
      <section className="glass-card section-block" style={{ textAlign: "center" }}>
        <h2 className="section-title">Report unavailable</h2>
        <p className="text-muted">{errorMessage || "No scan data found."}</p>
        <div className="actions-row" style={{ justifyContent: "center", marginTop: "12px" }}>
          <button type="button" className="ghost-btn" onClick={() => navigate("/upload")}>
            Back to Upload
          </button>
        </div>
      </section>
    );
  }

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Analysis Report</h1>
          <p className="page-subtitle mono">
            Scan ID: {scanId} | Date: {new Date().toLocaleString()}
          </p>
        </div>
        <div className="actions-row">
          <button type="button" className="secondary-btn" onClick={() => navigate(`/results/${scanId}`)}>
            <ArrowLeft size={16} /> Back to Results
          </button>
          <button type="button" className="primary-btn" onClick={handleDownload}>
            <Download size={16} /> Download PDF
          </button>
        </div>
      </header>

      <ReportPanel scanData={scanData} onDownload={handleDownload} />
    </div>
  );
}

export default ReportPage;
