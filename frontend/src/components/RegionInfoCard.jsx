function severityClass(severity) {
  if (severity === "High") {
    return "status-alert";
  }
  if (severity === "Moderate") {
    return "status-warn";
  }
  return "status-ok";
}

function RegionInfoCard({ region }) {
  return (
    <article className="glass-card region-card neon-hover">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong className="mono">R{region.region_id}</strong>
        <span className={`status-badge ${severityClass(region.severity_label)}`}>{region.severity_label}</span>
      </div>

      <div className="region-row">
        <span>Area</span>
        <span>{region.area_pixels} px^2</span>
      </div>
      <div className="region-row">
        <span>Centroid</span>
        <span>
          ({region.centroid_x}, {region.centroid_y})
        </span>
      </div>
      <div className="region-row">
        <span>Intensity Score</span>
        <span>{Number(region.intensity_score).toFixed(2)} / 1.0</span>
      </div>
    </article>
  );
}

export default RegionInfoCard;
