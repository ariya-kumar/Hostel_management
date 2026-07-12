// src/components/admin/MenuManagement.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../utils/supabase";
import "../../styles/MenuManagement-new.css";

const DEFAULT_MENU = {
  Monday: {
    morning: "Coffee, Milk",
    breakfast: "Idli, Sambar, Coconut Chutney",
    lunch: "Sambar Rice, Rasam, Poriyal, Kootu, Papad, Curd",
    evening: "Tea, Milk",
    dinner: "Puliyodarai, Vadai, Rice, Poriyal, Mor Kuzhambu"
  },
  Tuesday: {
    morning: "Coffee, Milk",
    breakfast: "Puri, Masala Kuzhambu",
    lunch: "Jeera Rice, Dal, Poriyal, Rasam, Papad, Curd",
    evening: "Tea, Milk",
    dinner: "Aviyal, Onion Sambar, Rice, Poriyal"
  },
  Wednesday: {
    morning: "Coffee, Milk",
    breakfast: "Rava Upma, Coconut Chutney",
    lunch: "Curd Rice, Okra Poriyal, Dal, Papad, Pickle",
    evening: "Tea, Milk",
    dinner: "Kootu, Mor Kuzhambu, Rice, Poriyal, Papad"
  },
  Thursday: {
    morning: "Coffee, Milk",
    breakfast: "Paniyaram, Coconut Chutney",
    lunch: "Lemon Rice, Dal, Poriyal, Papad, Curd",
    evening: "Tea, Milk",
    dinner: "Vathal Kuzhambu, Rice, Poriyal, Mor Kuzhambu"
  },
  Friday: {
    morning: "Coffee, Milk",
    breakfast: "Puttu, Kara Chutney",
    lunch: "Tomato Rice, Dal, Poriyal, Papad, Curd",
    evening: "Tea, Milk",
    dinner: "Paruppu Kuzhambu, Rice, Poriyal, Rasam"
  },
  Saturday: {
    morning: "Coffee, Milk",
    breakfast: "Masala Dosa, Sambar, Chutney",
    lunch: "Tamarind Rice, Dal, Poriyal, Papad, Curd",
    evening: "Tea, Milk",
    dinner: "Butter Paneer, Rice, Poriyal, Mor Kuzhambu"
  },
  Sunday: {
    morning: "Coffee, Milk",
    breakfast: "Pongal, Ven Pongal, Sweet Pongal",
    lunch: "Special Meal: Dal, Sambar, Rasam, Three Poriyal, Papad, Vadai, Payasam",
    evening: "Tea, Milk",
    dinner: "Green Gram Kuzhambu, Rice, Poriyal, Mor Kuzhambu"
  }
};

const DAYS_OF_WEEK = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function MenuManagement() {
  const [menu, setMenu] = useState({});
  const [loading, setLoading] = useState(true);
  const [editingDay, setEditingDay] = useState(null);
  const [editForm, setEditForm] = useState({
    morning: "",
    breakfast: "",
    lunch: "",
    evening: "",
    dinner: ""
  });
  const [dbError, setDbError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [showSqlHelp, setShowSqlHelp] = useState(false);

  const fetchMenu = async () => {
    setLoading(true);
    setDbError(null);
    try {
      const { data, error } = await supabase
        .from("weekly_menu")
        .select("*");

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        // Table exists but is empty, let's pre-populate it
        const seedRows = DAYS_OF_WEEK.map(day => ({
          day,
          morning: DEFAULT_MENU[day].morning,
          breakfast: DEFAULT_MENU[day].breakfast,
          lunch: DEFAULT_MENU[day].lunch,
          evening: DEFAULT_MENU[day].evening,
          dinner: DEFAULT_MENU[day].dinner
        }));

        const { error: insertError } = await supabase
          .from("weekly_menu")
          .insert(seedRows);

        if (insertError) {
          throw insertError;
        }
        setMenu(DEFAULT_MENU);
      } else {
        // Build menu object from DB data
        const menuObj = {};
        data.forEach(item => {
          menuObj[item.day] = {
            morning: item.morning,
            breakfast: item.breakfast,
            lunch: item.lunch,
            evening: item.evening,
            dinner: item.dinner
          };
        });
        // Ensure all days are represented
        DAYS_OF_WEEK.forEach(day => {
          if (!menuObj[day]) {
            menuObj[day] = DEFAULT_MENU[day];
          }
        });
        setMenu(menuObj);
      }
    } catch (err) {
      console.warn("Supabase fetch failed, falling back to local menu state:", err.message);
      // Code 42P01 is "relation does not exist" in Postgres
      if (err.code === "42P01") {
        setDbError("Table 'weekly_menu' not found in Supabase. Falling back to local/default menu.");
      } else {
        setDbError(err.message || "Failed to fetch menu from database.");
      }
      setMenu(DEFAULT_MENU);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleEditClick = (day) => {
    setEditingDay(day);
    setEditForm({
      morning: menu[day]?.morning || "",
      breakfast: menu[day]?.breakfast || "",
      lunch: menu[day]?.lunch || "",
      evening: menu[day]?.evening || "",
      dinner: menu[day]?.dinner || ""
    });
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSave = async (day) => {
    setSaving(true);
    try {
      if (dbError && dbError.includes("42P01")) {
        // If DB table is missing, just update state temporarily (local storage fallback or dummy updates)
        setMenu(prev => ({
          ...prev,
          [day]: { ...editForm }
        }));
        alert(`Saved locally for ${day}! Note: Create the Supabase table to make edits persistent.`);
        setEditingDay(null);
        return;
      }

      const { error } = await supabase
        .from("weekly_menu")
        .upsert({
          day,
          morning: editForm.morning,
          breakfast: editForm.breakfast,
          lunch: editForm.lunch,
          evening: editForm.evening,
          dinner: editForm.dinner,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      setMenu(prev => ({
        ...prev,
        [day]: { ...editForm }
      }));
      alert(`Successfully updated ${day}'s menu!`);
      setEditingDay(null);
    } catch (err) {
      console.error("Error saving menu item:", err);
      // Fallback update in state if client wants it
      setMenu(prev => ({
        ...prev,
        [day]: { ...editForm }
      }));
      alert(`Saved in-memory. Persistent save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const cancelEdit = () => {
    setEditingDay(null);
  };

  const SQL_SCRIPT = `CREATE TABLE weekly_menu (
  day VARCHAR(10) PRIMARY KEY,
  morning TEXT NOT NULL DEFAULT 'Coffee, Milk',
  breakfast TEXT NOT NULL,
  lunch TEXT NOT NULL,
  evening TEXT NOT NULL DEFAULT 'Tea, Milk',
  dinner TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO weekly_menu (day, morning, breakfast, lunch, evening, dinner)
VALUES 
  ('Monday', 'Coffee, Milk', 'Idli, Sambar, Coconut Chutney', 'Sambar Rice, Rasam, Poriyal, Kootu, Papad, Curd', 'Tea, Milk', 'Puliyodarai, Vadai, Rice, Poriyal, Mor Kuzhambu'),
  ('Tuesday', 'Coffee, Milk', 'Puri, Masala Kuzhambu', 'Jeera Rice, Dal, Poriyal, Rasam, Papad, Curd', 'Tea, Milk', 'Aviyal, Onion Sambar, Rice, Poriyal'),
  ('Wednesday', 'Coffee, Milk', 'Rava Upma, Coconut Chutney', 'Curd Rice, Okra Poriyal, Dal, Papad, Pickle', 'Tea, Milk', 'Kootu, Mor Kuzhambu, Rice, Poriyal, Papad'),
  ('Thursday', 'Coffee, Milk', 'Paniyaram, Coconut Chutney', 'Lemon Rice, Dal, Poriyal, Papad, Curd', 'Tea, Milk', 'Vathal Kuzhambu, Rice, Poriyal, Mor Kuzhambu'),
  ('Friday', 'Coffee, Milk', 'Puttu, Kara Chutney', 'Tomato Rice, Dal, Poriyal, Papad, Curd', 'Tea, Milk', 'Paruppu Kuzhambu, Rice, Poriyal, Rasam'),
  ('Saturday', 'Coffee, Milk', 'Masala Dosa, Sambar, Chutney', 'Tamarind Rice, Dal, Poriyal, Papad, Curd', 'Tea, Milk', 'Butter Paneer, Rice, Poriyal, Mor Kuzhambu'),
  ('Sunday', 'Coffee, Milk', 'Pongal, Ven Pongal, Sweet Pongal', 'Special Meal: Dal, Sambar, Rasam, Three Poriyal, Papad, Vadai, Payasam', 'Tea, Milk', 'Green Gram Kuzhambu, Rice, Poriyal, Mor Kuzhambu')
ON CONFLICT (day) DO NOTHING;

-- --- ROW LEVEL SECURITY (RLS) POLICIES ---

-- Option A: Enable RLS and setup permissive policies
ALTER TABLE weekly_menu ENABLE ROW LEVEL SECURITY;

-- 1. Allow everyone to view the food menu (needed for students)
CREATE POLICY "Allow public read access" ON weekly_menu
  FOR SELECT USING (true);

-- 2. Allow authenticated users (like admin) to read/insert/update/delete menu items
CREATE POLICY "Allow authenticated modification" ON weekly_menu
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- Option B: Alternatively, to disable RLS entirely for uncomplicated development:
-- ALTER TABLE weekly_menu DISABLE ROW LEVEL SECURITY;`;

  if (loading) {
    return (
      <div className="component-loading">
        <div className="loading-spinner"></div>
        <p>Loading weekly menu data...</p>
      </div>
    );
  }

  return (
    <div className="menu-management-layout">
      <div className="component-header">
        <div>
          <h2 className="component-header-title">Menu Management</h2>
          <p className="component-subtitle">View and update daily food menu items for students.</p>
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
          <h4>Supabase Database Table Setup</h4>
          <p>Please run the following SQL command in your Supabase SQL Editor to enable persistent menu storage:</p>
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

      <div className="menu-cards-grid">
        {DAYS_OF_WEEK.map(day => {
          const isEditing = editingDay === day;
          const dayMenu = menu[day] || DEFAULT_MENU[day];

          return (
            <div key={day} className={`menu-day-card ${isEditing ? "editing" : ""}`}>
              <div className="card-header">
                <h3>{day}</h3>
                {!isEditing && (
                  <button className="edit-btn secondary" onClick={() => handleEditClick(day)}>
                    <span>✏️</span> Edit Menu
                  </button>
                )}
              </div>

              {isEditing ? (
                <div className="edit-form-fields">
                  <div className="form-group">
                    <label>Morning Beverages</label>
                    <input
                      type="text"
                      name="morning"
                      value={editForm.morning}
                      onChange={handleInputChange}
                      placeholder="e.g., Coffee, Milk"
                    />
                  </div>
                  <div className="form-group">
                    <label>Breakfast</label>
                    <input
                      type="text"
                      name="breakfast"
                      value={editForm.breakfast}
                      onChange={handleInputChange}
                      placeholder="e.g., Idli, Sambar, Coconut Chutney"
                    />
                  </div>
                  <div className="form-group">
                    <label>Lunch</label>
                    <textarea
                      name="lunch"
                      value={editForm.lunch}
                      onChange={handleInputChange}
                      placeholder="e.g., Sambar Rice, Papad, Curd"
                    />
                  </div>
                  <div className="form-group">
                    <label>Evening Beverages</label>
                    <input
                      type="text"
                      name="evening"
                      value={editForm.evening}
                      onChange={handleInputChange}
                      placeholder="e.g., Tea, Milk"
                    />
                  </div>
                  <div className="form-group">
                    <label>Dinner</label>
                    <textarea
                      name="dinner"
                      value={editForm.dinner}
                      onChange={handleInputChange}
                      placeholder="e.g., Chappathi, Veg Kurma, Rice"
                    />
                  </div>
                  <div className="form-actions">
                    <button className="save-btn confirmed" onClick={() => handleSave(day)} disabled={saving}>
                      {saving ? "Saving..." : "Save Changes"}
                    </button>
                    <button className="cancel-btn rejected" onClick={cancelEdit} disabled={saving}>
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="menu-day-details">
                  <div className="detail-row">
                    <span className="meal-icon-tag">☕</span>
                    <div className="meal-content-info">
                      <h4>Morning</h4>
                      <p>{dayMenu.morning}</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <span className="meal-icon-tag">🍳</span>
                    <div className="meal-content-info">
                      <h4>Breakfast</h4>
                      <p>{dayMenu.breakfast}</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <span className="meal-icon-tag">🍱</span>
                    <div className="meal-content-info">
                      <h4>Lunch</h4>
                      <p>{dayMenu.lunch}</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <span className="meal-icon-tag">🍵</span>
                    <div className="meal-content-info">
                      <h4>Evening</h4>
                      <p>{dayMenu.evening}</p>
                    </div>
                  </div>
                  <div className="detail-row">
                    <span className="meal-icon-tag">🍽️</span>
                    <div className="meal-content-info">
                      <h4>Dinner</h4>
                      <p>{dayMenu.dinner}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
