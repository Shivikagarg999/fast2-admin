const Tabs = ({ tabs, active, onChange }) => (
  <div
    style={{
      display: "flex",
      gap: "4px",
      backgroundColor: "var(--field, #fef9ea)",
      border: "1px solid var(--line, rgba(15, 23, 42, 0.08))",
      borderRadius: "14px",
      padding: "4px",
      marginBottom: "20px",
      overflowX: "auto",
      width: "fit-content",
      maxWidth: "100%",
    }}
  >
    {tabs.map((tab) => {
      const isActive = active === tab.key;
      return (
        <button
          key={tab.key}
          onClick={() => onChange(tab.key)}
          style={{
            padding: "7px 14px",
            fontSize: "12px",
            fontWeight: "600",
            borderRadius: "10px",
            border: "none",
            backgroundColor: isActive ? "#111827" : "transparent",
            color: isActive ? "#ffffff" : "#6b7280",
            boxShadow: isActive ? "0 1px 3px rgba(0, 0, 0, 0.15)" : "none",
            cursor: "pointer",
            whiteSpace: "nowrap",
            transition: "all 0.15s",
          }}
        >
          {tab.label}
        </button>
      );
    })}
  </div>
);

export default Tabs;
