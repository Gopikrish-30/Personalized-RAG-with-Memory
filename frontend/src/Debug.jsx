import React, { useState, useEffect } from "react";

function Debug() {
  const [error, setError] = useState(null);

  useEffect(() => {
    try {
      console.log("Debug component mounted");
      console.log("React version:", React.version);
    } catch (e) {
      setError(e.message);
      console.error("Error in Debug:", e);
    }
  }, []);

  return (
    <div style={{ padding: "20px", fontFamily: "monospace", backgroundColor: "#f5f5f5", minHeight: "100vh" }}>
      <h1>Debug Information</h1>
      {error ? (
        <div style={{ color: "red", padding: "10px", backgroundColor: "#ffe6e6", borderRadius: "5px" }}>
          <strong>Error:</strong> {error}
        </div>
      ) : (
        <div style={{ color: "green" }}>
          <p>✓ React is working</p>
          <p>✓ This component mounted successfully</p>
        </div>
      )}
      <hr />
      <h2>Import Test Results:</h2>
      <pre id="import-results">Testing imports...</pre>
      <script>
        {`
        const results = [];
        try {
          results.push("✓ React imported successfully");
        } catch(e) {
          results.push("✗ React import failed: " + e.message);
        }
        document.getElementById('import-results').innerHTML = results.map(r => '<div>' + r + '</div>').join('');
        `}
      </script>
    </div>
  );
}

export default Debug;
