"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Edit3, Trash2, Check, X } from "lucide-react";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState("");

  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: "", description: "", order: 1 });

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/categories", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setError("");

    const res = await fetch("/api/admin/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description })
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Unable to create category.");
      return;
    }

    setName("");
    setDescription("");
    await loadCategories();
    window.dispatchEvent(new Event("categoriesUpdated"));
  };

  const startEdit = (cat) => {
    setEditingId(cat.id);
    setEditForm({
      name: cat.name,
      description: cat.description || "",
      order: cat.order || 1
    });
  };

  const saveEdit = async (id) => {
    const res = await fetch(`/api/admin/categories/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm)
    });

    if (res.ok) {
      setEditingId(null);
      await loadCategories();
      window.dispatchEvent(new Event("categoriesUpdated"));
    }
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    const res = await fetch(`/api/admin/categories/${cat.id}`, {
      method: "DELETE"
    });
    if (res.ok) {
      await loadCategories();
      window.dispatchEvent(new Event("categoriesUpdated"));
    }
  };

  return (
    <div>
      <div className="admin-page-head">
        <div>
          <span className="eyebrow">Magazine Sections</span>
          <h1>Categories &amp; Sections</h1>
          <p>
            Manage the editorial sections shown on the Homepage, Explore filter,
            and Story Composer.
          </p>
        </div>
      </div>

      <div className="admin-grid-2">
        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Add New Category</h2>
          </div>

          {error && <div className="admin-alert error">{error}</div>}

          <form onSubmit={handleCreate}>
            <div className="form-group">
              <label htmlFor="cat-name">Category Name *</label>
              <input
                id="cat-name"
                className="form-control"
                placeholder="e.g. Creative Lab"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="cat-desc">Short Description</label>
              <textarea
                id="cat-desc"
                className="form-control"
                style={{ minHeight: 96 }}
                placeholder="One-line summary shown in the category directory..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <button type="submit" className="btn btn-sm">
              <Plus size={14} /> Add Category
            </button>
          </form>
        </div>

        <div className="admin-panel" style={{ marginBottom: 0 }}>
          <div className="admin-panel-head">
            <h2>Active Categories ({categories.length})</h2>
          </div>

          {loading ? (
            <p>Loading categories…</p>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Section</th>
                    <th>Stories</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((cat) => {
                    const isEditing = editingId === cat.id;
                    return (
                      <tr key={cat.id}>
                        <td style={{ width: 70 }}>
                          {isEditing ? (
                            <input
                              type="number"
                              className="form-control"
                              style={{ minHeight: 34, padding: "4px 8px" }}
                              value={editForm.order}
                              onChange={(e) =>
                                setEditForm({
                                  ...editForm,
                                  order: Number(e.target.value)
                                })
                              }
                            />
                          ) : (
                            String(cat.order || 1).padStart(2, "0")
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <div style={{ display: "grid", gap: 6 }}>
                              <input
                                className="form-control"
                                style={{ minHeight: 34, padding: "4px 8px" }}
                                value={editForm.name}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    name: e.target.value
                                  })
                                }
                              />
                              <input
                                className="form-control"
                                style={{ minHeight: 34, padding: "4px 8px" }}
                                value={editForm.description}
                                onChange={(e) =>
                                  setEditForm({
                                    ...editForm,
                                    description: e.target.value
                                  })
                                }
                              />
                            </div>
                          ) : (
                            <div>
                              <div className="admin-story-title">{cat.name}</div>
                              <div className="admin-story-sub">
                                {cat.description}
                              </div>
                            </div>
                          )}
                        </td>
                        <td>{cat.articleCount || 0}</td>
                        <td>
                          <div className="admin-actions">
                            {isEditing ? (
                              <>
                                <button
                                  type="button"
                                  className="admin-icon-btn primary"
                                  onClick={() => saveEdit(cat.id)}
                                >
                                  <Check size={13} /> Save
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  onClick={() => setEditingId(null)}
                                >
                                  <X size={13} />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  onClick={() => startEdit(cat)}
                                >
                                  <Edit3 size={13} /> Edit
                                </button>
                                <button
                                  type="button"
                                  className="admin-icon-btn danger"
                                  onClick={() => handleDelete(cat)}
                                >
                                  <Trash2 size={13} />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
