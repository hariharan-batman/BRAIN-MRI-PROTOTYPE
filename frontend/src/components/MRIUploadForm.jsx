import { Brain, FileUp, RefreshCw, UploadCloud } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import toast from "react-hot-toast";

import { uploadScan } from "../api/mriApi";

const MAX_SIZE = 100 * 1024 * 1024;
const ALLOWED_EXTENSIONS = [".png", ".jpg", ".jpeg", ".dcm", ".nii", ".nii.gz"];

function getExtension(fileName) {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".nii.gz")) {
    return ".nii.gz";
  }
  const dotIndex = lower.lastIndexOf(".");
  return dotIndex > -1 ? lower.slice(dotIndex) : "";
}

function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function MRIUploadForm({ onFileSelect, onUploadComplete }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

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

  const onDrop = (acceptedFiles) => {
    const file = acceptedFiles[0];
    if (!file) {
      return;
    }

    const extension = getExtension(file.name);
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      toast.error("Unsupported format. Please upload PNG, JPG, DICOM, or NIfTI.");
      return;
    }

    if (file.size > MAX_SIZE) {
      toast.error("File too large. Maximum size is 100MB.");
      return;
    }

    setSelectedFile(file);
    setProgress(0);
    onFileSelect?.(file);
  };

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    multiple: false,
    noClick: true,
    noKeyboard: true,
    onDrop,
  });

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Select an MRI file first.");
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const response = await uploadScan(selectedFile, (nextProgress) => setProgress(nextProgress));
      toast.success("Upload successful. Starting analysis...");
      onUploadComplete?.(response.scan_id);
    } catch (error) {
      const message =
        error?.response?.data?.detail ||
        "Upload failed. Please check your connection and try again.";
      toast.error(message);
    } finally {
      setUploading(false);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setProgress(0);
    onFileSelect?.(null);
  };

  return (
    <div className="glass-card" style={{ padding: "18px" }}>
      <div {...getRootProps({ className: `upload-zone ${isDragActive ? "drag-active" : ""}` })}>
        <input {...getInputProps()} />
        <UploadCloud size={38} color="#00F5FF" />
        <h3>Drag and Drop your MRI file here</h3>
        <p>Supported: PNG, JPG, DICOM (.dcm), NIfTI (.nii, .nii.gz)</p>

        <div style={{ marginTop: "14px", display: "flex", gap: "10px", justifyContent: "center" }}>
          <button type="button" className="secondary-btn" onClick={open}>
            <FileUp size={16} /> Browse Files
          </button>
        </div>
      </div>

      {selectedFile ? (
        <div className="file-meta fade-up">
          <div style={{ display: "flex", justifyContent: "space-between", gap: "8px" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Brain size={16} color="#00F5FF" />
                <strong>{selectedFile.name}</strong>
              </div>
              <p className="text-muted" style={{ marginTop: "4px" }}>
                {formatBytes(selectedFile.size)} • {getExtension(selectedFile.name).toUpperCase()}
              </p>
            </div>
            <button type="button" className="ghost-btn" onClick={clearFile}>
              <RefreshCw size={15} /> Change File
            </button>
          </div>

          {uploading ? (
            <div className="progress-track">
              <div className="progress-fill" style={{ width: `${progress}%` }} />
            </div>
          ) : null}
        </div>
      ) : null}

      <div style={{ marginTop: "14px", display: "flex", justifyContent: "space-between", gap: "10px" }}>
        <span className="text-muted">No data is stored permanently. Session-based prototype.</span>
        <button
          type="button"
          className="primary-btn"
          onClick={handleUpload}
          disabled={!selectedFile || uploading}
        >
          {uploading ? "Uploading..." : "Analyze Scan ->"}
        </button>
      </div>
    </div>
  );
}

export default MRIUploadForm;
