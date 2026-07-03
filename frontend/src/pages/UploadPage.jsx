import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import MRIUploadForm from "../components/MRIUploadForm";
import ScanPreview from "../components/ScanPreview";

function UploadPage() {
  const navigate = useNavigate();
  const [selectedFile, setSelectedFile] = useState(null);

  const previewUrl = useMemo(() => {
    if (!selectedFile || !selectedFile.type.startsWith("image/")) {
      return null;
    }
    return URL.createObjectURL(selectedFile);
  }, [selectedFile]);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFileSelect = (file) => {
    setSelectedFile(file);
  };

  const handleUploadComplete = (scanId) => {
    navigate(`/processing/${scanId}`);
  };

  return (
    <div>
      <header className="page-header">
        <div>
          <h1 className="page-title">Upload MRI Scan</h1>
          <p className="page-subtitle">
            Supported: PNG, JPG, DICOM (.dcm), NIfTI (.nii, .nii.gz)
          </p>
        </div>
        <button type="button" className="ghost-btn" onClick={() => navigate(-1)}>
          <ArrowLeft size={16} /> Back
        </button>
      </header>

      <MRIUploadForm onFileSelect={handleFileSelect} onUploadComplete={handleUploadComplete} />

      <section className="grid-2" style={{ marginTop: "16px" }}>
        <ScanPreview
          label="Scan Preview"
          imageUrl={previewUrl}
          placeholderText={
            selectedFile
              ? "3D Volume detected. Preview available after preprocessing."
              : "Choose a file to preview"
          }
        />
        <div className="glass-card image-panel">
          <h4>File Snapshot</h4>
          {selectedFile ? (
            <div className="file-meta">
              <p>
                <strong>Name:</strong> {selectedFile.name}
              </p>
              <p className="text-muted" style={{ marginTop: "6px" }}>
                Type: {selectedFile.type || "Unknown"}
              </p>
              <p className="text-muted" style={{ marginTop: "6px" }}>
                Size: {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          ) : (
            <p className="placeholder">No file selected</p>
          )}
        </div>
      </section>
    </div>
  );
}

export default UploadPage;
