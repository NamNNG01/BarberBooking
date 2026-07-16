import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const colors = ['#111827', '#d97706', '#16a34a', '#dc2626', '#2563eb'];

export function RevenueChart({ data = [], dataKey = 'revenue', xKey = 'period' }) {
  return (
    <div className="chart-card">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey={xKey} />
          <YAxis />
          <Tooltip />
          <Legend />
          <Bar dataKey={dataKey} fill="#d97706" />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function StatusPieChart({ data = [] }) {
  const normalized = data.map((item) => ({ name: item.status, value: item.count }));
  return (
    <div className="chart-card">
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={normalized} dataKey="value" nameKey="name" outerRadius={95} label>
            {normalized.map((_, index) => <Cell key={index} fill={colors[index % colors.length]} />)}
          </Pie>
          <Tooltip />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
