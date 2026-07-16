import { useState } from "react";
import { usersApi } from "../api/adminApi";

export default function CreateUserPage() {
  const [form, setForm] = useState({
    name: "",
    phone: "",
    password: "",
    role: "CUSTOMER",
  });

  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await usersApi.create(form);
      alert("User created successfully");

      setForm({
        name: "",
        phone: "",
        password: "",
        role: "CUSTOMER",
      });
    } catch (err) {
      alert(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Create User</h1>

      <input
        placeholder="Name"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
      />

      <input
        placeholder="Phone"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
      />

      <input
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
      />

      <select
        value={form.role}
        onChange={(e) => setForm({ ...form, role: e.target.value })}
      >
        <option value="CUSTOMER">CUSTOMER</option>
        <option value="ADMIN">ADMIN</option>
      </select>

      <button className="btn" onClick={handleSubmit}>
        {loading ? "Creating..." : "Create User"}
      </button>
    </div>
  );
}
