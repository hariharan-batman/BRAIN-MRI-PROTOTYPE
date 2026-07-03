function ScanPreview({ imageUrl, label, placeholderText = "Preview unavailable" }) {
  return (
    <section className="glass-card image-panel neon-hover">
      <h4>{label}</h4>
      <div className="image-frame">
        {imageUrl ? (
          <img src={imageUrl} alt={label} />
        ) : (
          <p className="placeholder">{placeholderText}</p>
        )}
      </div>
    </section>
  );
}

export default ScanPreview;
