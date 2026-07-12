// src/components/admin/BookingManagement.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../utils/supabase";
import "../../styles/BookingManagement-new.css";

const DEFAULT_SETTINGS = {
  id: "00000000-0000-0000-0000-000000000001",
  academic_year: "2026-2027",
  booking_open: false,
  start_date: "2026-07-10",
  end_date: "2026-07-20"
};

export default function BookingManagement() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [showSqlHelp, setShowSqlHelp] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states
  const [academicYear, setAcademicYear] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const fetchSettings = async () => {
    setLoading(true);
    setDbError(null);
    try {
      const { data, error } = await supabase
        .from("booking_settings")
        .select("*")
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setSettings(data);
        setAcademicYear(data.academic_year);
        setStartDate(data.start_date);
        setEndDate(data.end_date);
      } else {
        // Table exists but no rows, let's insert the default
        const { data: newRow, error: insertError } = await supabase
          .from("booking_settings")
          .insert([
            {
              academic_year: "2026-2027",
              booking_open: false,
              start_date: "2026-07-10",
              end_date: "2026-07-20"
            }
          ])
          .select()
          .single();

        if (insertError) throw insertError;
        setSettings(newRow);
        setAcademicYear(newRow.academic_year);
        setStartDate(newRow.start_date);
        setEndDate(newRow.end_date);
      }
    } catch (err) {
      console.warn("Booking settings fetch failed, using fallback:", err.message);
      if (err.code === "42P01") {
        setDbError("Table 'booking_settings' not found. Active fallback mode enabled.");
      } else if (err.message && err.message.includes("row-level security")) {
        setDbError("Database permissions blocked by Row-Level Security (RLS) policies.");
      } else {
        setDbError(err.message || "Failed to load booking window parameters.");
      }
      // Populate form from default settings
      setAcademicYear(DEFAULT_SETTINGS.academic_year);
      setStartDate(DEFAULT_SETTINGS.start_date);
      setEndDate(DEFAULT_SETTINGS.end_date);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleUpdateStatus = async (isOpen) => {
    if (!isOpen) {
      const confirmClose = window.confirm(
        "Are you sure you want to CLOSE the booking window? Students will immediately lose room booking access."
      );
      if (!confirmClose) return;
    }

    setSaving(true);
    try {
      if (dbError && dbError.includes("42P01")) {
        setSettings(prev => ({ ...prev, booking_open: isOpen }));
        alert(`Status updated locally to ${isOpen ? "Open" : "Closed"}!`);
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("booking_settings")
        .update({ booking_open: isOpen })
        .eq("id", settings.id);

      if (error) throw error;
      alert(`Booking window successfully ${isOpen ? "Opened" : "Closed"}!`);
      fetchSettings();
    } catch (err) {
      alert(`Operation failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    if (!academicYear.trim()) {
      alert("Academic Year cannot be empty!");
      return;
    }

    if (new Date(endDate) < new Date(startDate)) {
      alert("End Date cannot be before the Start Date!");
      return;
    }

    setSaving(true);
    try {
      if (dbError && dbError.includes("42P01")) {
        setSettings(prev => ({
          ...prev,
          academic_year: academicYear.trim(),
          start_date: startDate,
          end_date: endDate
        }));
        alert("Changes saved locally! Run the SQL script to save persistently.");
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("booking_settings")
        .update({
          academic_year: academicYear.trim(),
          start_date: startDate,
          end_date: endDate
        })
        .eq("id", settings.id);

      if (error) throw error;
      alert("Booking dates updated successfully!");
      fetchSettings();
    } catch (err) {
      alert(`Save failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  // Determine current effective status badge details
  const getStatusDetails = () => {
    const today = new Date();
    // Normalize to date outline
    today.setHours(0, 0, 0, 0);
    const start = new Date(settings.start_date);
    const end = new Date(settings.end_date);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);

    if (today < start) {
      return { label: "Booking Starts Soon", badgeClass: "status-badge start-soon", dotClass: "dot-soon" };
    } else if (today >= start && today <= end && settings.booking_open) {
      return { label: "Open", badgeClass: "status-badge open", dotClass: "dot-open" };
    } else {
      return { label: "Closed", badgeClass: "status-badge closed", dotClass: "dot-closed" };
    }
  };

  const statusInfo = getStatusDetails();

  const SQL_SCRIPT = `CREATE TABLE booking_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  academic_year TEXT NOT NULL,
  booking_open BOOLEAN NOT NULL DEFAULT false,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO booking_settings (academic_year, booking_open, start_date, end_date)
VALUES ('2027-2028', false, '2027-07-10', '2027-07-20')
ON CONFLICT DO NOTHING;

-- Row Level Security (RLS) policies
ALTER TABLE booking_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read booking settings" ON booking_settings FOR SELECT USING (true);
CREATE POLICY "Allow authenticated booking settings write" ON booking_settings FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- OR simply bypass RLS:
-- ALTER TABLE booking_settings DISABLE ROW LEVEL SECURITY;`;

  return (
    <div className="booking-management-container">
      <div className="component-header">
        <div>
          <h2 className="component-header-title">Room Booking Window Management</h2>
          <p className="component-subtitle">Control the active booking period, dates, and live access gates for students.</p>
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
          <h4>Supabase Booking Settings Table Setup</h4>
          <p>Please run the following SQL command in your Supabase SQL Editor to enable persistent booking windows:</p>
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

      <div className="booking-mgr-grid">
        {/* Left Side: Preview Card & Open/Close Toggles */}
        <div className="booking-preview-card">
          <div className="preview-header">
            <h3>Booking Window State</h3>
            <span className={statusInfo.badgeClass}>
              <span className={`status-dot ${statusInfo.dotClass}`}></span> {statusInfo.label}
            </span>
          </div>

          <div className="preview-item-row">
            <span className="item-label">Academic Year</span>
            <span className="item-value">{settings.academic_year}</span>
          </div>

          <div className="preview-item-row">
            <span className="item-label">Manual Enable Status</span>
            <span className="item-value">{settings.booking_open ? "🟢 Open Gate" : "🔴 Closed Gate"}</span>
          </div>

          <div className="preview-item-row">
            <span className="item-label">Booking Starts</span>
            <span className="item-value">{settings.start_date}</span>
          </div>

          <div className="preview-item-row">
            <span className="item-label">Booking Ends</span>
            <span className="item-value">{settings.end_date}</span>
          </div>

          <div className="toggle-actions-box">
            <button
              className="action-toggle-btn open-btn"
              onClick={() => handleUpdateStatus(true)}
              disabled={loading || saving || settings.booking_open}
            >
              🟢 Open Booking Gate
            </button>
            <button
              className="action-toggle-btn close-btn"
              onClick={() => handleUpdateStatus(false)}
              disabled={loading || saving || !settings.booking_open}
            >
              🔴 Close Booking Gate
            </button>
          </div>
        </div>

        {/* Right Side: Edit Form parameters */}
        <div className="booking-settings-editor">
          <h3>Modify Window Settings</h3>
          <form onSubmit={handleSaveChanges} className="window-editor-form">
            <div className="form-group-item">
              <label>Academic Year</label>
              <input
                type="text"
                placeholder="e.g. 2027-2028"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                required
                disabled={loading || saving}
              />
            </div>

            <div className="form-dates-row">
              <div className="form-group-item">
                <label>Start Date</label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                  disabled={loading || saving}
                />
              </div>
              <div className="form-group-item">
                <label>End Date</label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                  disabled={loading || saving}
                />
              </div>
            </div>

            <button
              type="submit"
              className="save-btn confirmed"
              disabled={loading || saving}
            >
              {saving ? "Saving Changes..." : "Save Window Config"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
