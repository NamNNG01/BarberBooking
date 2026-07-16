import { useEffect, useState } from 'react';
import { statsApi } from '../api/adminApi';
import StatsCard from '../components/StatsCard.jsx';
import DataTable from '../components/DataTable.jsx';
import { RevenueChart, StatusPieChart } from '../components/RevenueChart.jsx';

const money = (value) => Number(value || 0).toLocaleString('vi-VN') + ' VND';

export default function DashboardPage() {
  const [overview, setOverview] = useState(null);
  const [revenue, setRevenue] = useState(null);
  const [topBarbers, setTopBarbers] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([statsApi.overview(), statsApi.revenue(), statsApi.topBarbers()])
      .then(([o, r, t]) => {
        setOverview(o.data.data);
        setRevenue(r.data.data);
        setTopBarbers(t.data.data || []);
      })
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="alert error">{error}</div>;

  return (
    <div>
      <div className="page-title"><h1>Dashboard Overview</h1><p>Real-time store statistics from SQL Server.</p></div>
      <div className="stats-grid">
        <StatsCard label="Total Users" value={overview?.totalUsers} />
        <StatsCard label="Customers" value={overview?.totalCustomers} />
        <StatsCard label="Barbers" value={overview?.totalBarbers} />
        <StatsCard label="Bookings" value={overview?.totalBookings} />
        <StatsCard label="Completed" value={overview?.completedBookings} />
        <StatsCard label="Cancelled" value={overview?.cancelledBookings} />
        <StatsCard label="Total Revenue" value={money(overview?.totalRevenue)} />
        <StatsCard label="Monthly Revenue" value={money(overview?.monthlyRevenue)} />
        <StatsCard label="Today Revenue" value={money(overview?.todayRevenue)} />
        <StatsCard label="Top Barber" value={overview?.topBookedBarber || '-'} />
      </div>

      <div className="grid-two">
        <div><h2>Revenue by day</h2><RevenueChart data={revenue?.byDay || []} /></div>
        <div><h2>Booking status</h2><StatusPieChart data={revenue?.statusDistribution || []} /></div>
      </div>

      <h2>Top booked barbers</h2>
      <DataTable
        rows={topBarbers}
        columns={[
          { key: 'name', label: 'Barber' },
          { key: 'bookingCount', label: 'Bookings' },
          { key: 'completedBookings', label: 'Completed' },
          { key: 'rating', label: 'Rating' },
          { key: 'revenue', label: 'Revenue', render: (r) => money(r.revenue) }
        ]}
      />
    </div>
  );
}
