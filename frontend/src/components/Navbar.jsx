import { Brain, Menu, Upload, X } from "lucide-react";
import { useState } from "react";
import { NavLink } from "react-router-dom";

const navItems = [
  { to: "/", label: "Home" },
  { to: "/upload", label: "Upload" },
  { to: "/", label: "About" },
];

function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="navbar">
      <div className="nav-brand">
        <Brain color="#00F5FF" size={21} />
        <span>BrainScan</span>
      </div>

      <nav className="nav-links" aria-label="Main navigation">
        {navItems.map((item) => (
          <NavLink
            key={`${item.label}-${item.to}`}
            to={item.to}
            className={({ isActive }) =>
              isActive && item.label !== "About" ? "nav-link active" : "nav-link"
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <button
        type="button"
        className="icon-btn mobile-toggle"
        onClick={() => setMobileOpen((state) => !state)}
        aria-label="Toggle menu"
      >
        {mobileOpen ? <X size={18} /> : <Menu size={18} />}
      </button>

      {mobileOpen ? (
        <div className="mobile-menu glass-card" style={{ padding: "10px", width: "100%" }}>
          {navItems.map((item) => (
            <NavLink
              key={`mobile-${item.label}-${item.to}`}
              to={item.to}
              className="nav-link"
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          <NavLink to="/upload" className="primary-btn" onClick={() => setMobileOpen(false)}>
            <Upload size={16} /> Upload MRI
          </NavLink>
        </div>
      ) : null}
    </header>
  );
}

export default Navbar;
