import { Brain, Cpu, Download, FileUp } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { Link } from "react-router-dom";

const steps = [
  { icon: FileUp, title: "Upload Scan", text: "Drop PNG/JPG/DICOM/NIfTI scans in one step." },
  { icon: Cpu, title: "Auto Preprocessing", text: "Grayscale, denoise, normalize, and contrast enhancement." },
  { icon: Brain, title: "Region Detection", text: "Thresholding + contour analysis identifies suspicious regions." },
  { icon: Download, title: "Download Report", text: "Generate structured findings with highlighted visuals." },
];

const supportedFormats = ["PNG", "JPG", "DICOM (.dcm)", "NIfTI (.nii/.nii.gz)"];

function HomePage() {
  const { scrollY } = useScroll();
  const heroY = useTransform(scrollY, [0, 500], [0, 120]);
  const heroOpacity = useTransform(scrollY, [0, 300], [1, 0.55]);

  return (
    <div>
      <section className="glass-card hero">
        <motion.div className="hero-content" style={{ y: heroY, opacity: heroOpacity }}>
          <p className="mono text-muted">Brain MRI Image Processing Prototype</p>
          <h1 className="hero-title">Visualize. Analyze. Understand.</h1>
          <p className="hero-subtitle">
            Detect suspicious MRI regions without AI/ML using deterministic image processing,
            slice extraction, and structured reporting.
          </p>
          <div className="hero-actions">
            <Link to="/upload" className="primary-btn">
              Upload MRI Scan ->
            </Link>
            <a href="#how-it-works" className="ghost-btn">
              Explore Workflow
            </a>
          </div>
          <p className="text-muted" style={{ marginTop: "10px" }}>
            No data stored. Session-based prototype.
          </p>
        </motion.div>

        <motion.div className="hero-floating" style={{ y: useTransform(scrollY, [0, 500], [0, -80]) }} />
      </section>

      <section id="how-it-works" className="glass-card section-block" style={{ marginTop: "24px" }}>
        <h2 className="section-title">How It Works</h2>
        <div className="grid-4">
          {steps.map((step, index) => {
            const Icon = step.icon;
            return (
              <motion.article
                className="glass-card info-card neon-hover"
                key={step.title}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ delay: index * 0.08 }}
              >
                <Icon size={22} color="#00F5FF" />
                <h3 style={{ marginTop: "8px" }}>{step.title}</h3>
                <p className="text-muted" style={{ marginTop: "6px" }}>
                  {step.text}
                </p>
              </motion.article>
            );
          })}
        </div>
      </section>

      <section className="glass-card section-block">
        <h2 className="section-title">Supported Formats</h2>
        <div className="grid-4">
          {supportedFormats.map((format) => (
            <div className="info-card glass-card neon-hover" key={format}>
              <strong>{format}</strong>
            </div>
          ))}
        </div>
      </section>

      <section className="warning-box" style={{ marginTop: "16px" }}>
        <strong>Prototype Only - Not for Clinical Use.</strong>
        <p>
          This tool does not provide medical diagnosis. All results must be reviewed by a licensed
          radiologist.
        </p>
      </section>

      <p className="footer-note">
        BrainScan Prototype v1.0 | Built with FastAPI + React | Educational Use Only
      </p>
    </div>
  );
}

export default HomePage;
