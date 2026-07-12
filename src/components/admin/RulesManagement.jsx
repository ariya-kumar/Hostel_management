// src/components/admin/RulesManagement.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../utils/supabase";
import "../../styles/RulesManagement-new.css";

const DEFAULT_RULES = {
  general: [
    "All students must carry their hostel identity card at all times within the premises.",
    "Students must maintain strict discipline and decorum in the hostel premises.",
    "Rooms and common areas must be kept clean and tidy at all times.",
    "Damage to hostel property will result in heavy fines and disciplinary action.",
    "Smoking, consumption of alcohol, and use of drugs is strictly prohibited.",
    "Visitors must register at the security desk and are allowed only during specified hours.",
    "Students must return to the hostel by the specified curfew time."
  ],
  mess_timings: [
    { meal: "Breakfast", time: "7:30 AM - 9:00 AM" },
    { meal: "Lunch", time: "12:30 PM - 2:00 PM" },
    { meal: "Snacks", time: "4:30 PM - 5:30 PM" },
    { meal: "Dinner", time: "7:30 PM - 9:00 PM" }
  ],
  mess_note: "Mess will remain closed on the second Sunday of every month.",
  gate_timings: [
    { label: "Gate Opens", time: "5:30 AM" },
    { label: "Day Scholars", time: "9:00 AM - 4:00 PM" },
    { label: "Regular Curfew", time: "9:30 PM" },
    { label: "Weekend Curfew", time: "10:30 PM" }
  ],
  gate_note: "Late entry after curfew requires prior permission from the warden.",
  prohibited_items: {
    electrical: ["Electric iron", "Immersion rod", "Electric kettle", "Induction cooktop"],
    entertainment: ["Large Speakers", "Sound systems", "Amplifiers", "Gaming Consoles"],
    restricted: ["Candles / Incense", "Combustibles", "Weapons", "Pets"]
  },
  consequences: [
    { title: "1st Violation", text: "Written warning and fine of ₹500" },
    { title: "2nd Violation", text: "Fine of ₹1000 and parents notification" },
    { title: "3rd Violation", text: "Suspension from hostel for 15 days" },
    { title: "Serious Acts", text: "Immediate expulsion from hostel" }
  ]
};

export default function RulesManagement() {
  const [rules, setRules] = useState(DEFAULT_RULES);
  const [loading, setLoading] = useState(true);
  const [editorTab, setEditorTab] = useState("general"); // "general", "timings", "prohibited", "consequences"
  const [dbError, setDbError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showSqlHelp, setShowSqlHelp] = useState(false);

  // General Rules helpers
  const [newGeneralRule, setNewGeneralRule] = useState("");
  const [editingGeneralIndex, setEditingGeneralIndex] = useState(-1);
  const [editingGeneralText, setEditingGeneralText] = useState("");

  // Prohibited Items helper
  const [newProhibitedItem, setNewProhibitedItem] = useState({ category: "electrical", name: "" });

  const fetchRules = async () => {
    setLoading(true);
    setDbError(null);
    try {
      const { data, error } = await supabase
        .from("hostel_rules")
        .select("*")
        .eq("id", 1)
        .single();

      if (error && error.code !== "PGRST116") { // PGRST116 is code for "no rows returned"
        throw error;
      }

      if (!data) {
        // Table exists but has no rows. Let's pre-populate row 1
        const { error: insertError } = await supabase
          .from("hostel_rules")
          .insert({ id: 1, rules_data: DEFAULT_RULES });

        if (insertError) {
          throw insertError;
        }
        setRules(DEFAULT_RULES);
      } else {
        setRules(data.rules_data || DEFAULT_RULES);
      }
    } catch (err) {
      console.warn("Rules query failed, standard fallback active:", err.message);
      if (err.code === "42P01") {
        setDbError("Table 'hostel_rules' not found. Falling back to local offline rules configuration.");
      } else if (err.message && err.message.includes("row-level security")) {
        setDbError("Database permissions blocked by Row-Level Security (RLS) policies.");
      } else {
        setDbError(err.message || "Failed to load rules from Supabase.");
      }
      setRules(DEFAULT_RULES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleSave = async (updatedRules) => {
    setSaving(true);
    try {
      if (dbError && dbError.includes("42P01")) {
        setRules(updatedRules);
        alert("Saved temporarily in-memory! To save permanently, create the 'hostel_rules' table in Supabase.");
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("hostel_rules")
        .upsert({
          id: 1,
          rules_data: updatedRules,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;
      setRules(updatedRules);
      alert("Successfully synchronized rules config to Supabase!");
    } catch (err) {
      console.error("Save rules failed:", err);
      setRules(updatedRules);
      alert(`Saved in-memory only. Supabase write failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // --- 1. General Rules Logic ---
  const addGeneralRule = () => {
    if (!newGeneralRule.trim()) return;
    const updated = {
      ...rules,
      general: [...(rules.general || []), newGeneralRule.trim()]
    };
    handleSave(updated);
    setNewGeneralRule("");
  };

  const startEditGeneral = (index) => {
    setEditingGeneralIndex(index);
    setEditingGeneralText(rules.general[index]);
  };

  const saveEditGeneral = (index) => {
    if (!editingGeneralText.trim()) return;
    const list = [...rules.general];
    list[index] = editingGeneralText.trim();
    const updated = { ...rules, general: list };
    handleSave(updated);
    setEditingGeneralIndex(-1);
  };

  const deleteGeneralRule = (index) => {
    if (!window.confirm("Are you sure you want to delete this rule?")) return;
    const list = (rules.general || []).filter((_, i) => i !== index);
    const updated = { ...rules, general: list };
    handleSave(updated);
  };

  // --- 2. Timings Logic ---
  const handleTimingChange = (section, index, field, value) => {
    const list = [...(rules[section] || [])];
    list[index] = { ...list[index], [field]: value };
    setRules(prev => ({
      ...prev,
      [section]: list
    }));
  };

  const handleNoteChange = (field, value) => {
    setRules(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const saveTimings = () => {
    handleSave(rules);
  };

  // --- 3. Prohibited Items Logic ---
  const addProhibitedItem = () => {
    const { category, name } = newProhibitedItem;
    if (!name.trim()) return;

    const categoryList = [...(rules.prohibited_items?.[category] || [])];
    categoryList.push(name.trim());

    const updated = {
      ...rules,
      prohibited_items: {
        ...(rules.prohibited_items || {}),
        [category]: categoryList
      }
    };
    handleSave(updated);
    setNewProhibitedItem(prev => ({ ...prev, name: "" }));
  };

  const deleteProhibitedItem = (category, index) => {
    const categoryList = (rules.prohibited_items?.[category] || []).filter((_, i) => i !== index);
    const updated = {
      ...rules,
      prohibited_items: {
        ...(rules.prohibited_items || {}),
        [category]: categoryList
      }
    };
    handleSave(updated);
  };

  // --- 4. Consequences Logic ---
  const handleConsequenceTextChange = (index, value) => {
    const list = [...(rules.consequences || [])];
    list[index] = { ...list[index], text: value };
    setRules(prev => ({
      ...prev,
      consequences: list
    }));
  };

  const saveConsequences = () => {
    handleSave(rules);
  };

  const SQL_SCRIPT = `CREATE TABLE hostel_rules (
  id INT PRIMARY KEY DEFAULT 1,
  rules_data JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT single_row CHECK (id = 1)
);

INSERT INTO hostel_rules (id, rules_data)
VALUES (
  1,
  '${JSON.stringify(DEFAULT_RULES).replace(/'/g, "''")}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- Policies for RLS
ALTER TABLE hostel_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read rules" ON hostel_rules FOR SELECT USING (true);
CREATE POLICY "Allow authenticated rules write" ON hostel_rules FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- OR simply bypass RLS:
-- ALTER TABLE hostel_rules DISABLE ROW LEVEL SECURITY;`;

  if (loading) {
    return (
      <div className="component-loading">
        <div className="loading-spinner"></div>
        <p>Loading rules configuration...</p>
      </div>
    );
  }

  return (
    <div className="rules-management-layout">
      <div className="component-header">
        <div>
          <h2 className="component-header-title">Rules & Regulations Management</h2>
          <p className="component-subtitle">Update gate curfews, mess open hours, forbidden list, and violation fine structures.</p>
        </div>
      </div>

      {dbError && (
        <div className="db-notice-warning">
          <span className="warning-icon">⚠️</span>
          <div className="warning-text">
            <strong>Database Synced Fallback Mode Active:</strong> {dbError}
            <button
              className="sql-help-btn"
              onClick={() => setShowSqlHelp(!showSqlHelp)}
            >
              {showSqlHelp ? "Hide Table Setup Instructions" : "How to Setup database table?"}
            </button>
          </div>
        </div>
      )}

      {showSqlHelp && (
        <div className="sql-instruction-card">
          <h4>Supabase Rules Table Setup</h4>
          <p>Please run the following SQL command in your Supabase SQL Editor to save rules configuration:</p>
          <pre className="sql-box">{SQL_SCRIPT}</pre>
          <button
            className="copy-sql-btn"
            onClick={() => {
              navigator.clipboard.writeText(SQL_SCRIPT);
              alert("SQL Script copied to clipboard!");
            }}
          >
            Copy SQL Script
          </button>
        </div>
      )}

      {/* Editor Tabs Navigation */}
      <div className="rules-editor-tabs">
        <button
          className={`tab-item-btn ${editorTab === "general" ? "active" : ""}`}
          onClick={() => setEditorTab("general")}
        >
          📝 General Rules
        </button>
        <button
          className={`tab-item-btn ${editorTab === "timings" ? "active" : ""}`}
          onClick={() => setEditorTab("timings")}
        >
          🕒 Timings
        </button>
        <button
          className={`tab-item-btn ${editorTab === "prohibited" ? "active" : ""}`}
          onClick={() => setEditorTab("prohibited")}
        >
          🚫 Prohibited Items
        </button>
        <button
          className={`tab-item-btn ${editorTab === "consequences" ? "active" : ""}`}
          onClick={() => setEditorTab("consequences")}
        >
          ⚠️ Consequences
        </button>
      </div>

      <div className="rules-editor-content">
        {/* Tab 1: General Rules */}
        {editorTab === "general" && (
          <div className="editor-tab-section">
            <h3>General Guidelines List</h3>
            <p className="section-desc">Manage the primary list of guidelines that students must follow inside the campus.</p>

            <div className="rules-list-mgr">
              {(rules.general || []).map((rule, idx) => (
                <div key={idx} className="rule-list-item-edit">
                  <div className="rule-badge-index">{idx + 1}</div>
                  {editingGeneralIndex === idx ? (
                    <div className="rule-inline-edit-box">
                      <input
                        type="text"
                        value={editingGeneralText}
                        onChange={(e) => setEditingGeneralText(e.target.value)}
                        className="rule-inline-input"
                      />
                      <button className="confirm-row-btn approved" onClick={() => saveEditGeneral(idx)}>Save</button>
                      <button className="cancel-row-btn rejected" onClick={() => setEditingGeneralIndex(-1)}>Cancel</button>
                    </div>
                  ) : (
                    <div className="rule-content-box">
                      <p className="rule-desc-txt">{rule}</p>
                      <div className="rule-row-actions">
                        <button className="row-action-btn edit" onClick={() => startEditGeneral(idx)}>✏️ Edit</button>
                        <button className="row-action-btn delete rejected" onClick={() => deleteGeneralRule(idx)}>🗑️ Delete</button>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="add-rule-action-strip">
              <h4>Add New Guideline</h4>
              <div className="inline-add-form">
                <input
                  type="text"
                  placeholder="Enter a new hostel rule..."
                  value={newGeneralRule}
                  onChange={(e) => setNewGeneralRule(e.target.value)}
                />
                <button className="save-btn confirmed" onClick={addGeneralRule} disabled={saving}>
                  Add Rule
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Timings */}
        {editorTab === "timings" && (
          <div className="editor-tab-section">
            <div className="grid-2-col-mgr">
              {/* Mess Hours */}
              <div className="timing-manager-card">
                <h3>Mess Hours Configuration</h3>
                <div className="timing-inputs">
                  {(rules.mess_timings || []).map((t, idx) => (
                    <div key={idx} className="timing-input-group">
                      <label>{t.meal}</label>
                      <input
                        type="text"
                        value={t.time}
                        onChange={(e) => handleTimingChange("mess_timings", idx, "time", e.target.value)}
                      />
                    </div>
                  ))}
                  <div className="timing-input-group full">
                    <label>Mess Footnote / Closing Details</label>
                    <textarea
                      value={rules.mess_note || ""}
                      onChange={(e) => handleNoteChange("mess_note", e.target.value)}
                      placeholder="e.g. Mess remains closed on holidays..."
                    />
                  </div>
                </div>
              </div>

              {/* Gate Hours */}
              <div className="timing-manager-card">
                <h3>Gate Curfews & Entry Timings</h3>
                <div className="timing-inputs">
                  {(rules.gate_timings || []).map((g, idx) => (
                    <div key={idx} className="timing-input-group">
                      <label>{g.label}</label>
                      <input
                        type="text"
                        value={g.time}
                        onChange={(e) => handleTimingChange("gate_timings", idx, "time", e.target.value)}
                      />
                    </div>
                  ))}
                  <div className="timing-input-group full">
                    <label>Gate Entry Notes / Warnings</label>
                    <textarea
                      value={rules.gate_note || ""}
                      onChange={(e) => handleNoteChange("gate_note", e.target.value)}
                      placeholder="e.g. Late entry requires warden permission..."
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="timing-save-strip">
              <button className="save-btn confirmed" onClick={saveTimings} disabled={saving}>
                {saving ? "Saving timings..." : "Save Timings Configuration"}
              </button>
            </div>
          </div>
        )}

        {/* Tab 3: Prohibited Items */}
        {editorTab === "prohibited" && (
          <div className="editor-tab-section">
            <h3>Prohibited Items Registry</h3>
            <p className="section-desc">Manage materials that are unauthorized to be kept inside hostel rooms.</p>

            <div className="prohibited-mgr-grid">
              {/* Category list */}
              {Object.keys(rules.prohibited_items || {}).map((categoryName) => {
                const list = rules.prohibited_items[categoryName] || [];
                const prettyName = categoryName === "electrical" ? "Electrical Appliances" :
                  categoryName === "entertainment" ? "Entertainment Items" : "Restricted Items";
                return (
                  <div key={categoryName} className="prohibited-category-card">
                    <h4>{prettyName}</h4>
                    <div className="category-items-list">
                      {list.length === 0 ? <p className="no-items-placeholder">No items listed</p> :
                        list.map((item, idx) => (
                          <div key={idx} className="prohibited-item-pill">
                            <span>{item}</span>
                            <button
                              className="item-delete-cross"
                              onClick={() => deleteProhibitedItem(categoryName, idx)}
                            >
                              ✕
                            </button>
                          </div>
                        ))
                      }
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="add-prohibited-strip">
              <h4>Add Forbidden Item</h4>
              <div className="inline-add-row-form">
                <select
                  value={newProhibitedItem.category}
                  onChange={(e) => setNewProhibitedItem(prev => ({ ...prev, category: e.target.value }))}
                >
                  <option value="electrical">Electrical Appliances</option>
                  <option value="entertainment">Entertainment Items</option>
                  <option value="restricted">Restricted Items</option>
                </select>
                <input
                  type="text"
                  placeholder="e.g. Microwave, Large Speakers, Firecrackers"
                  value={newProhibitedItem.name}
                  onChange={(e) => setNewProhibitedItem(prev => ({ ...prev, name: e.target.value }))}
                />
                <button className="save-btn confirmed" onClick={addProhibitedItem} disabled={saving}>
                  Add Item
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Consequences */}
        {editorTab === "consequences" && (
          <div className="editor-tab-section">
            <h3>Disciplinary Actions & Violation Levels</h3>
            <p className="section-desc">Fines, parent updates, or expulsions for code of conduct breaches.</p>

            <div className="consequences-inputs">
              {(rules.consequences || []).map((con, idx) => (
                <div key={idx} className="consequence-field-group">
                  <span className="violation-severity-badge">Level {idx + 1}: {con.title}</span>
                  <input
                    type="text"
                    value={con.text}
                    onChange={(e) => handleConsequenceTextChange(idx, e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="consequences-save-strip">
              <button className="save-btn confirmed" onClick={saveConsequences} disabled={saving}>
                {saving ? "Saving disciplinary levels..." : "Save Consequences Config"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
