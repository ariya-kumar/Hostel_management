// src/components/admin/AnnouncementManagement.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "../../utils/supabase";
import "../../styles/AnnouncementManagement-new.css";

const DEFAULT_NOTICES = [
  {
    id: 1,
    title: "Hostel Fees Due",
    content: "Last date for payment is extended to 5th Jan.",
    created_at: "2026-12-27T10:00:00Z"
  },
  {
    id: 2,
    title: "Wi-Fi Maintenance",
    content: "Server downtime expected between 2 PM - 4 PM today.",
    created_at: "2026-12-26T10:00:00Z"
  }
];

export default function AnnouncementManagement() {
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dbError, setDbError] = useState(null);
  const [showSqlHelp, setShowSqlHelp] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form states
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");

  // Edit states
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");

  const fetchAnnouncements = async () => {
    setLoading(true);
    setDbError(null);
    try {
      const { data, error } = await supabase
        .from("announcements")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setAnnouncements(data || []);
    } catch (err) {
      console.warn("Announcements fetch failed, fallback active:", err.message);
      if (err.code === "42P01") {
        setDbError("Table 'announcements' not found. Falling back to default static notices.");
      } else if (err.message && err.message.includes("row-level security")) {
        setDbError("Database permissions blocked by Row-Level Security (RLS) policies.");
      } else {
        setDbError(err.message || "Failed to load announcements from database.");
      }
      setAnnouncements(DEFAULT_NOTICES);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const handlePublish = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSaving(true);

    try {
      if (dbError && dbError.includes("42P01")) {
        // Local state simulate
        const mockNew = {
          id: Date.now(),
          title: title.trim(),
          content: content.trim(),
          created_at: new Date().toISOString()
        };
        setAnnouncements(prev => [mockNew, ...prev]);
        alert("Published locally! Setup the database table to make it persistent.");
        setTitle("");
        setContent("");
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("announcements")
        .insert([{ title: title.trim(), content: content.trim() }]);

      if (error) throw error;

      alert("Announcement published successfully!");
      setTitle("");
      setContent("");
      fetchAnnouncements();
    } catch (err) {
      console.error("Publish announcement failed:", err);
      alert(`Publish failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleStartEdit = (item) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditContent(item.content);
  };

  const handleSaveEdit = async (id) => {
    if (!editTitle.trim() || !editContent.trim()) return;
    setSaving(true);

    try {
      if (dbError && dbError.includes("42P01")) {
        setAnnouncements(prev =>
          prev.map(item =>
            item.id === id ? { ...item, title: editTitle.trim(), content: editContent.trim() } : item
          )
        );
        alert("Edited locally!");
        setEditingId(null);
        setSaving(false);
        return;
      }

      const { error } = await supabase
        .from("announcements")
        .update({ title: editTitle.trim(), content: editContent.trim() })
        .eq("id", id);

      if (error) throw error;

      alert("Announcement updated successfully!");
      setEditingId(null);
      fetchAnnouncements();
    } catch (err) {
      console.error("Edit announcement failed:", err);
      alert(`Update failed: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this announcement?")) return;

    try {
      if (dbError && dbError.includes("42P01")) {
        setAnnouncements(prev => prev.filter(item => item.id !== id));
        alert("Removed locally!");
        return;
      }

      const { error } = await supabase
        .from("announcements")
        .delete()
        .eq("id", id);

      if (error) throw error;

      alert("Announcement deleted successfully!");
      fetchAnnouncements();
    } catch (err) {
      console.error("Delete announcement failed:", err);
      alert(`Delete failed: ${err.message}`);
    }
  };

  const SQL_SCRIPT = `CREATE TABLE announcements (
  id BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO announcements (title, content, created_at)
VALUES 
  ('Hostel Fees Due', 'Last date for payment is extended to 5th Jan.', '2026-12-27T10:00:00Z'),
  ('Wi-Fi Maintenance', 'Server downtime expected between 2 PM - 4 PM today.', '2026-12-26T10:00:00Z')
ON CONFLICT (id) DO NOTHING;

-- Row Level Security (RLS) policies
ALTER TABLE announcements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read announcements" ON announcements FOR SELECT USING (true);
CREATE POLICY "Allow authenticated announcements write" ON announcements FOR ALL TO authenticated USING (true) WITH CHECK (true);

-- OR simply bypass RLS:
-- ALTER TABLE announcements DISABLE ROW LEVEL SECURITY;`;

  return (
    <div className="announcements-manager-container">
      <div className="component-header">
        <div>
          <h2 className="component-header-title">Latest Announcements Management</h2>
          <p className="component-subtitle">Publish warnings, fee alerts, or general maintenance updates to students.</p>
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
          <h4>Supabase Announcements Table Setup</h4>
          <p>Please run the following SQL command in your Supabase SQL Editor to enable persistent announcements storage:</p>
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

      <div className="announcements-mgr-flow-grid">
        {/* Editor Form Left */}
        <div className="announcement-composer-card">
          <h3>📢 Publish New Announcement</h3>
          <form onSubmit={handlePublish} className="composer-form">
            <div className="form-group-item">
              <label>Notice Headline / Title</label>
              <input
                type="text"
                placeholder="e.g. Wi-Fi Maintenance, Fees Due..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div className="form-group-item">
              <label>Notice Content Details</label>
              <textarea
                placeholder="Explain the notice in relative detail..."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="save-btn confirmed" disabled={saving}>
              {saving ? "Publishing..." : "Publish Announcement"}
            </button>
          </form>
        </div>

        {/* Notices list Right */}
        <div className="announcements-list-display">
          <h3>Published Notices</h3>
          {loading ? (
            <p className="loading-notices">Loading notice logs...</p>
          ) : announcements.length === 0 ? (
            <p className="no-notices-alert">No announcements published yet.</p>
          ) : (
            <div className="notice-items-editor-container">
              {announcements.map((item) => {
                const isEditing = editingId === item.id;
                // Parse date label
                const dateVal = new Date(item.created_at);
                const day = dateVal.getDate();
                const months = ["DEC", "JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV"];
                // Dynamic formatter fallback
                const month = isNaN(day) ? "DEC" : months[dateVal.getMonth()];
                const dateLabel = isNaN(day) ? "27 DEC" : `${day} ${month}`;

                return (
                  <div key={item.id} className={`announcement-notice-item ${isEditing ? "editing" : ""}`}>
                    <div className="item-left-stamp">{dateLabel}</div>

                    {isEditing ? (
                      <div className="notice-inline-editor-form">
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                        />
                        <textarea
                          value={editContent}
                          onChange={(e) => setEditContent(e.target.value)}
                        />
                        <div className="inline-button-box">
                          <button className="confirm-row-btn approved" onClick={() => handleSaveEdit(item.id)} disabled={saving}>
                            Save
                          </button>
                          <button className="cancel-row-btn rejected" onClick={() => setEditingId(null)} disabled={saving}>
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="notice-details-display">
                        <div className="notice-card-text">
                          <strong>{item.title}</strong>
                          <p>{item.content}</p>
                        </div>
                        <div className="notice-row-actions">
                          <button className="row-action-btn edit" onClick={() => handleStartEdit(item)}>✏️ Edit</button>
                          <button className="row-action-btn delete rejected" onClick={() => handleDelete(item.id)}>🗑️ Delete</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
