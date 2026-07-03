import { toAssetUrl } from "../api/mriApi";

function ReportPanel({ scanData, onDownload }) {
  const metadata = scanData?.metadata || {};
  const regions = scanData?.regions || [];
  const highlightedImage = toAssetUrl(scanData?.highlighted_image_url);

  return (
    <section className="glass-card section-block">
      <h3 className="section-title">BrainScan Prototype - Session Report</h3>

      <div className="report-grid">
        <div className="report-field">
          <strong>Scan ID</strong>
          <p className="mono text-muted">{scanData?.scan_id || "N/A"}</p>
        </div>
        <div className="report-field">
          <strong>Upload Date</strong>
          <p className="text-muted">{metadata.upload_timestamp || "Unknown"}</p>
        </div>
        <div className="report-field">
          <strong>File Format</strong>
          <p className="text-muted">{(scanData?.file_type || "unknown").toUpperCase()}</p>
        </div>
        <div className="report-field">
          <strong>Image Dimensions</strong>
          <p className="text-muted">{metadata.dimensions || "Unknown"}</p>
        </div>
      </div>

      <div className="report-log">
        [OK] Grayscale conversion applied
        <br />
        [OK] Gaussian blur (kernel 5x5) applied
        <br />
        [OK] CLAHE contrast enhancement applied
        <br />
        [OK] Image normalized to 0-255 range
      </div>

      <table className="report-table">
        <thead>
          <tr>
            <th>Region</th>
            <th>Area (px^2)</th>
            <th>Location (x,y)</th>
            <th>Intensity Score</th>
            <th>Severity</th>
          </tr>
        </thead>
        <tbody>
          {regions.length ? (
            regions.map((region) => (
              <tr key={region.region_id}>
                <td>R{region.region_id}</td>
                <td>{region.area_pixels}</td>
                <td>
                  ({region.centroid_x}, {region.centroid_y})
                </td>
                <td>{Number(region.intensity_score).toFixed(2)}</td>
                <td>{region.severity_label}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5}>No suspicious regions detected.</td>
            </tr>
          )}
        </tbody>
      </table>

      <div style={{ marginTop: "12px" }}>
        <h4 style={{ marginBottom: "8px" }}>Highlighted Scan</h4>
        <div className="image-frame">
          {highlightedImage ? (
            <img src={highlightedImage} alt="Highlighted scan" />
          ) : (
            <p className="placeholder">No highlighted image available</p>
          )}
        </div>
      </div>

      <div className="warning-box">
        <strong>IMPORTANT NOTICE</strong>
        <p>
          This report is produced by a prototype image processing system. It is NOT equivalent to a
          radiological report or clinical diagnosis. Findings must be reviewed and confirmed by a
          qualified radiologist or medical professional before any clinical decision is made.
        </p>
      </div>

      <div style={{ marginTop: "14px", display: "flex", justifyContent: "flex-end" }}>
        <button type="button" className="primary-btn" onClick={onDownload}>
          Download Full PDF Report
        </button>
      </div>
    </section>
  );
}

export default ReportPanel;
