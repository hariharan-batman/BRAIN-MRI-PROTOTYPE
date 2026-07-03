import { useMemo, useState } from "react";

function HighlightedScanViewer({ imageUrl, regions = [] }) {
  const [hoveredRegionId, setHoveredRegionId] = useState(null);

  const normalizedRegions = useMemo(() => {
    return regions.map((region) => {
      const imageWidth = region.image_width || 1;
      const imageHeight = region.image_height || 1;
      return {
        ...region,
        leftPercent: (region.centroid_x / imageWidth) * 100,
        topPercent: (region.centroid_y / imageHeight) * 100,
      };
    });
  }, [regions]);

  return (
    <section className="glass-card image-panel neon-hover">
      <h4>Highlighted Analysis</h4>
      <div className="image-frame overlay-wrapper">
        {imageUrl ? <img src={imageUrl} alt="Highlighted MRI scan" /> : null}

        {imageUrl
          ? normalizedRegions.map((region) => {
              const showTooltip = hoveredRegionId === region.region_id;
              return (
                <div
                  key={region.region_id}
                  className="region-pin"
                  style={{ left: `${region.leftPercent}%`, top: `${region.topPercent}%` }}
                  onMouseEnter={() => setHoveredRegionId(region.region_id)}
                  onMouseLeave={() => setHoveredRegionId(null)}
                >
                  {showTooltip ? (
                    <div className="region-tooltip">
                      Region {region.region_id} | Area: {region.area_pixels}px | Severity: {region.severity_label}
                    </div>
                  ) : null}
                </div>
              );
            })
          : null}

        {!imageUrl ? <p className="placeholder">No highlighted image available</p> : null}
      </div>
    </section>
  );
}

export default HighlightedScanViewer;
