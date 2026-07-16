import { useEffect, useState } from 'react';
import { statsApi } from '../api/adminApi';
import { RevenueChart, StatusPieChart } from '../components/RevenueChart.jsx';
import DataTable from '../components/DataTable.jsx';

const money = (value) => Number(value || 0).toLocaleString('vi-VN') + ' VND';

export default function RevenueAnalyticsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    statsApi.revenue().then((res) => setData(res.data.data)).catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;
  if (!data) return <div className="panel">Loading...</div>;

  return (
    <div>
      <div className="page-title"><h1>Revenue Analytics</h1><p>Revenue is calculated from completed bookings and paid deposits only.</p></div>
      <div className="grid-two">
        <div><h2>Revenue by day</h2><RevenueChart data={data.byDay} /></div>
        <div><h2>Revenue by month</h2><RevenueChart data={data.byMonth} /></div>
      </div>
      <div className="grid-two">
        <div><h2>Status distribution</h2><StatusPieChart data={data.statusDistribution} /></div>
        <div>
          <h2>Daily details</h2>
          <DataTable rows={data.byDay} columns={[
            { key: 'period', label: 'Date', render: (r) => String(r.period).slice(0, 10) },
            { key: 'completedBookings', label: 'Completed' },
            { key: 'revenue', label: 'Revenue', render: (r) => money(r.revenue) }
          ]} />
        </div>
      </div>
    </div>
  );
}
