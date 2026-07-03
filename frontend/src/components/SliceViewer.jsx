import { useMemo, useState } from "react";

const captions = {
  axial: "Axial View - Middle slice of scan volume",
  coronal: "Coronal View - Middle slice of scan volume",
  sagittal: "Sagittal View - Middle slice of scan volume",
};

function SliceViewer({ slices }) {
  const [activeTab, setActiveTab] = useState("axial");

  const activeImage = useMemo(() => slices?.[activeTab] || null, [activeTab, slices]);

  return (
    <section className="glass-card section-block">
      <h3 className="section-title">Slice Viewer</h3>
      <div className="slice-tabs">
        {Object.keys(captions).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`slice-tab ${tab === activeTab ? "active" : ""}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab[0].toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      <div className="image-frame">
        {activeImage ? (
          <img src={activeImage} alt={`${activeTab} slice`} />
        ) : (
          <p className="placeholder">No slice data available</p>
        )}
      </div>
      <p className="slice-caption">{captions[activeTab]}</p>
    </section>
  );
}

export default SliceViewer;
