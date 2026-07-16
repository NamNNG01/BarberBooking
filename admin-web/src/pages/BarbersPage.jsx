import { useEffect, useState } from "react";
import { barbersApi } from "../api/adminApi";
import DataTable from "../components/DataTable.jsx";
import StatusBadge from "../components/StatusBadge.jsx";

export default function BarbersPage() {
  const [barbers, setBarbers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    experience: 0,
    tier: "NORMAL",
  });

  const [filters, setFilters] = useState({
    searchText: "",
    tier: "",
    is_active: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await barbersApi.list(filters);
      setBarbers(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();

    if (!form.name.trim()) {
      alert("Name is required");
      return;
    }

    await barbersApi.create(form);

    setForm({
      name: "",
      experience: 0,
      tier: "NORMAL",
    });

    load();
  };

  const removeBarber = async (id) => {
    if (!confirm("Are you sure to delete this barber?")) return;
    await barbersApi.remove(id);
    load();
  };

  const toggleStatus = async (row) => {
    if (row.is_active) {
      await barbersApi.deactivate(row.id, { reason: "Admin action" });
    } else {
      await barbersApi.activate(row.id);
    }
    load();
  };

  return (
    <div className="space-y-6">
      {/* TITLE */}
      <div className="page-title">
        <h1>Barber Management</h1>
        <p>Create and manage barbers</p>
      </div>

      {/* FILTER */}
      <div className="panel flex gap-3">
        <input
          placeholder="Search name..."
          value={filters.searchText}
          onChange={(e) =>
            setFilters({ ...filters, searchText: e.target.value })
          }
        />

        <select
          value={filters.tier}
          onChange={(e) => setFilters({ ...filters, tier: e.target.value })}
        >
          <option value="">All Tier</option>
          <option value="NORMAL">NORMAL</option>
          <option value="TOP_TIER">TOP_TIER</option>
        </select>

        <select
          value={filters.is_active}
          onChange={(e) =>
            setFilters({ ...filters, is_active: e.target.value })
          }
        >
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>

        <button className="btn" onClick={load}>
          Apply
        </button>
      </div>

      {/* CREATE FORM */}
      <form className="panel grid grid-cols-3 gap-3" onSubmit={create}>
        {/* Barber Name */}
        <div className="flex flex-col gap-1">
          <label className="font-semibold">Barber Name</label>

          <input
            placeholder="Enter barber full name"
            value={form.name}
            onChange={(e) =>
              setForm({
                ...form,
                name: e.target.value,
              })
            }
          />

          <small className="text-gray-500">
            Name displayed to customers when booking
          </small>
        </div>

        {/* Experience */}
        <div className="flex flex-col gap-1">
          <label className="font-semibold">Experience (Years)</label>

          <input
            type="number"
            min="0"
            placeholder="Example: 3"
            value={form.experience}
            onChange={(e) =>
              setForm({
                ...form,
                experience: Number(e.target.value),
              })
            }
          />

          <small className="text-gray-500">
            Number of years the barber has worked
          </small>
        </div>

        {/* Tier */}
        <div className="flex flex-col gap-1">
          <label className="font-semibold">Barber Level</label>

          <select
            value={form.tier}
            onChange={(e) =>
              setForm({
                ...form,
                tier: e.target.value,
              })
            }
          >
            <option value="NORMAL">NORMAL - New / Regular barber</option>

            <option value="TOP_TIER">TOP TIER - Experienced barber</option>
          </select>

          <small className="text-gray-500">
            Classification used for customer selection
          </small>
        </div>

        {/* Submit */}
        <button className="btn col-span-3">Create Barber</button>
      </form>

      {/* TABLE */}
      <DataTable
        loading={loading}
        rows={barbers}
        columns={[
          {
            key: "name",
            label: "Name",
          },
          {
            key: "tier",
            label: "Tier",
            render: (r) => <StatusBadge value={r.tier || "NORMAL"} />,
          },
          {
            key: "experience",
            label: "Experience",
          },
          {
            key: "total_bookings",
            label: "Bookings",
          },
          {
            key: "is_active",
            label: "Status",
            render: (r) =>
              r.is_active ? (
                <StatusBadge value="ACTIVE" />
              ) : (
                <StatusBadge value="INACTIVE" />
              ),
          },
          {
            key: "actions",
            label: "Actions",
            render: (r) => (
              <div className="flex gap-2">
                <button className="btn small" onClick={() => toggleStatus(r)}>
                  {r.is_active ? "Deactivate" : "Activate"}
                </button>

                <button
                  className="btn small danger"
                  onClick={() => removeBarber(r.id)}
                >
                  Delete
                </button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}
