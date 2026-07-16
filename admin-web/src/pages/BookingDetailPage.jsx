import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { bookingsApi } from '../api/adminApi';
import StatusBadge from '../components/StatusBadge.jsx';

export default function BookingDetailPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    bookingsApi.detail(id).then((res) => setBooking(res.data.data)).catch((err) => setError(err.message));
  }, [id]);

  if (error) return <div className="alert error">{error}</div>;
  if (!booking) return <div className="panel">Loading...</div>;

  return (
    <div>
      <div className="page-title"><h1>Booking #{booking.id}</h1><p>Booking detail and cashier overview.</p></div>
      <div className="detail-grid panel">
        <div><span>Customer</span><strong>{booking.customer_name}</strong></div>
        <div><span>Phone</span><strong>{booking.customer_phone}</strong></div>
        <div><span>Barber</span><strong>{booking.barber_name}</strong></div>
        <div><span>Service</span><strong>{booking.service_name}</strong></div>
        <div><span>Date</span><strong>{String(booking.booking_date || booking.booking_date || '').slice(0, 10)}</strong></div>
        <div><span>Status</span><StatusBadge value={booking.status} /></div>
        <div><span>Payment</span><StatusBadge value={booking.payment_status} /></div>
        <div><span>Price</span><strong>{Number(booking.price || 0).toLocaleString('vi-VN')} VND</strong></div>
      </div>
    </div>
  );
}
