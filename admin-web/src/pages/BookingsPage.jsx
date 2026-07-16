import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingsApi } from "../api/adminApi";
import DataTable from "../components/DataTable.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import Modal from "../components/Modal.jsx";

export default function BookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [filters, setFilters] = useState({
    status: "",
    booking_date: "",
    booking_time: "",
    barber_name: "",
    customer_name: "",
  });

  const [loading, setLoading] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);

  const isFinalStatus = (status) =>
    status === "COMPLETED" || status === "CANCELLED";

  const load = async () => {
    setLoading(true);

    try {
      const res = await bookingsApi.list();

      const data = res.data.data || [];

      console.log(data[0].booking_time);
      console.log(typeof data[0].booking_time);
      setAllBookings(data);
      setBookings(data);
    } finally {
      setLoading(false);
    }
  };
  const formatDate = (date) => {
    if (!date) return "";

    return String(date).slice(0, 10);
  };

  const formatTime = (time) => {
    if (!time) return "";

    return time.substring(0, 5);
  };
  const handleFilter = (newFilters) => {
    setFilters(newFilters);

    let result = [...allBookings];

    // status
    if (newFilters.status) {
      result = result.filter((item) => item.status === newFilters.status);
    }

    // customer name
    if (newFilters.customer_name) {
      result = result.filter((item) =>
        item.customer_name
          ?.toLowerCase()
          .includes(newFilters.customer_name.toLowerCase()),
      );
    }

    // barber name
    if (newFilters.barber_name) {
      result = result.filter((item) =>
        item.barber_name
          ?.toLowerCase()
          .includes(newFilters.barber_name.toLowerCase()),
      );
    }

    // date
    if (newFilters.booking_date) {
      result = result.filter(
        (item) =>
          String(item.booking_date).slice(0, 10) === newFilters.booking_date,
      );
    }

    // time
    if (newFilters.booking_time) {
      result = result.filter(
        (item) =>
          String(item.booking_time).slice(0, 5) === newFilters.booking_time,
      );
    }

    setBookings(result);
  };

  useEffect(() => {
    load();
  }, []);

  const setStatus = async (id, status) => {
    await bookingsApi.updateStatus(id, status);
    load();
  };

  const cancel = async () => {
    await bookingsApi.cancel(cancelTarget.id, "Admin cancellation");
    setCancelTarget(null);
    load();
  };

  return (
    <div>
      {/* TITLE */}
      <div className="page-title">
        <h1>Bookings</h1>
        <p>Manage all bookings in system</p>
      </div>

      {/* FILTERS */}
      <div className="filters">
        <select
          value={filters.status}
          onChange={(e) =>
            handleFilter({
              ...filters,
              status: e.target.value,
            })
          }
        >
          <option value="">ALL</option>
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <input
          placeholder="Customer name"
          value={filters.customer_name}
          onChange={(e) =>
            handleFilter({
              ...filters,
              customer_name: e.target.value,
            })
          }
        />
        <input
          placeholder="Barber name"
          value={filters.barber_name}
          onChange={(e) =>
            handleFilter({
              ...filters,
              barber_name: e.target.value,
            })
          }
        />
        <input
          type="date"
          value={filters.booking_date}
          onChange={(e) =>
            handleFilter({
              ...filters,
              booking_date: e.target.value,
            })
          }
        />
      </div>

      {/* TABLE */}
      <DataTable
        loading={loading}
        rows={bookings}
        columns={[
          { key: "id", label: "ID" },
          { key: "customer_name", label: "Customer" },
          { key: "barber_name", label: "Barber" },
          { key: "service_name", label: "Service" },
          {
            key: "booking_date",
            label: "Date & Time",
            render: (r) => (
              <>
                {formatDate(r.booking_date)} {formatTime(r.booking_time)}
              </>
            ),
          },
          {
            key: "status",
            label: "Status",
            render: (r) => <StatusBadge value={r.status} />,
          },

          // ACTIONS
          {
            key: "actions",
            label: "Actions",
            render: (r) => (
              <div className="action-row">
                <Link className="btn small secondary" to={`/bookings/${r.id}`}>
                  View
                </Link>

                {/* PENDING mới được Confirm */}
                {r.status !== "CONFIRMED" &&
                  r.status !== "COMPLETED" &&
                  r.status !== "CANCELLED" && (
                    <>
                      <button
                        className="btn small"
                        onClick={() => setStatus(r.id, "CONFIRMED")}
                      >
                        Confirm
                      </button>

                      <button
                        className="btn small danger"
                        onClick={() => setCancelTarget(r)}
                      >
                        Cancel
                      </button>
                    </>
                  )}

                {/* CONFIRMED mới được Complete */}
                {r.status === "CONFIRMED" && (
                  <button
                    className="btn small"
                    onClick={() => setStatus(r.id, "COMPLETED")}
                  >
                    Complete
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />

      {/* CANCEL MODAL */}
      <Modal
        open={!!cancelTarget}
        title="Cancel booking"
        onCancel={() => setCancelTarget(null)}
        onConfirm={cancel}
        confirmText="Cancel booking"
      >
        Cancel booking #{cancelTarget?.id}? This will set status to CANCELLED.
      </Modal>
    </div>
  );
}
