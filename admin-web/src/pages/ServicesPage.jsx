import { useEffect, useState } from 'react';
import { servicesApi } from '../api/adminApi';
import DataTable from '../components/DataTable.jsx';

export default function ServicesPage() {
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ name: '', price: '', duration: '' });
  const [loading, setLoading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await servicesApi.list();
      setServices(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    await servicesApi.create({ ...form, price: Number(form.price), duration: Number(form.duration) });
    setForm({ name: '', price: '', duration: '' });
    load();
  };

  return (
    <div>
      <div className="page-title"><h1>Services</h1><p>Create, update and delete services.</p></div>
      <form className="inline-form panel" onSubmit={create}>
        <input placeholder="Service name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <input placeholder="Price" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <input placeholder="Duration" type="number" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
        <button className="btn">Create Service</button>
      </form>
      <DataTable loading={loading} rows={services} columns={[
        { key: 'name', label: 'Name' },
        { key: 'price', label: 'Price', render: (r) => Number(r.price || 0).toLocaleString('vi-VN') },
        { key: 'duration', label: 'Duration' },
        { key: 'isActive', label: 'Active', render: (r) => r.isActive ? 'Yes' : 'No' },
        { key: 'actions', label: 'Actions', render: (r) => <button className="btn small danger" onClick={() => servicesApi.remove(r.id).then(load)}>Delete</button> }
      ]} />
    </div>
  );
}
