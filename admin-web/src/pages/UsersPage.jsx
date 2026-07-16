import { useEffect, useState } from 'react';
import { usersApi } from '../api/adminApi';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import Modal from '../components/Modal.jsx';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [filters, setFilters] = useState({
    role: '',
    status: '',
    searchText: ''
  });

  const [loading, setLoading] = useState(false);

  const [confirm, setConfirm] = useState(null);

  // 🔥 CREATE USER MODAL
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: '',
    phone: '',
    password: '',
    role: 'CUSTOMER'
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await usersApi.list(filters);
      setUsers(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleLock = async (user) => {
    if (user.status === 'LOCKED') {
      await usersApi.unlock(user.id);
    } else {
      await usersApi.lock(user.id, 'Admin action');
    }
    setConfirm(null);
    load();
  };

  // 🔥 CREATE USER HANDLER
  const handleCreateUser = async () => {
    try {
      await usersApi.create(createForm);

      setCreateForm({
        name: '',
        phone: '',
        password: '',
        role: 'CUSTOMER'
      });

      setCreateOpen(false);
      load();
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    }
  };

  return (
    <div>
      {/* HEADER */}
      <div className="page-title">
        <h1>Users</h1>
        <p>Search, filter, lock and unlock accounts.</p>
      </div>

      {/* FILTERS + CREATE BUTTON */}
      <div className="filters" style={{ display: 'flex', gap: 10 }}>
        <input
          placeholder="Search name or phone"
          value={filters.searchText}
          onChange={(e) =>
            setFilters({ ...filters, searchText: e.target.value })
          }
        />

        <select
          value={filters.role}
          onChange={(e) =>
            setFilters({ ...filters, role: e.target.value })
          }
        >
          <option value="">All roles</option>
          <option>CUSTOMER</option>
          <option>ADMIN</option>
        </select>

        <select
          value={filters.status}
          onChange={(e) =>
            setFilters({ ...filters, status: e.target.value })
          }
        >
          <option value="">All status</option>
          <option>ACTIVE</option>
          <option>LOCKED</option>
        </select>

        <button className="btn" onClick={load}>
          Apply
        </button>

        {/* 🔥 CREATE BUTTON */}
        <button
          className="btn primary"
          onClick={() => setCreateOpen(true)}
        >
          + Create User
        </button>
      </div>

      {/* TABLE */}
      <DataTable
        loading={loading}
        rows={users}
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'phone', label: 'Phone' },
          { key: 'role', label: 'Role' },
          {
            key: 'status',
            label: 'Status',
            render: (r) => <StatusBadge value={r.status} />
          },
          {
            key: 'createdAt',
            label: 'Created',
            render: (r) =>
              String(r.createdAt || '').slice(0, 10)
          },
          {
            key: 'actions',
            label: 'Actions',
            render: (r) => (
              <button
                className="btn small secondary"
                onClick={() => setConfirm(r)}
              >
                {r.status === 'LOCKED' ? 'Unlock' : 'Lock'}
              </button>
            )
          }
        ]}
      />

      {/* LOCK/UNLOCK MODAL */}
      <Modal
        open={!!confirm}
        title="Confirm account action"
        onCancel={() => setConfirm(null)}
        onConfirm={() => toggleLock(confirm)}
        confirmText={
          confirm?.status === 'LOCKED' ? 'Unlock' : 'Lock'
        }
      >
        Are you sure you want to{' '}
        {confirm?.status === 'LOCKED' ? 'unlock' : 'lock'}{' '}
        {confirm?.name}?
      </Modal>

      {/* 🔥 CREATE USER MODAL */}
      <Modal
        open={createOpen}
        title="Create User"
        onCancel={() => setCreateOpen(false)}
        onConfirm={handleCreateUser}
        confirmText="Create"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            placeholder="Name"
            value={createForm.name}
            onChange={(e) =>
              setCreateForm({ ...createForm, name: e.target.value })
            }
          />

          <input
            placeholder="Phone"
            value={createForm.phone}
            onChange={(e) =>
              setCreateForm({ ...createForm, phone: e.target.value })
            }
          />

          <input
            type="password"
            placeholder="Password"
            value={createForm.password}
            onChange={(e) =>
              setCreateForm({
                ...createForm,
                password: e.target.value
              })
            }
          />

          <select
            value={createForm.role}
            onChange={(e) =>
              setCreateForm({ ...createForm, role: e.target.value })
            }
          >
            <option value="CUSTOMER">CUSTOMER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>
      </Modal>
    </div>
  );
}