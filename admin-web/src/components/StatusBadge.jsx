const toneMap = {
  ACTIVE: 'success',
  PAID: 'success',
  COMPLETED: 'success',
  CONFIRMED: 'info',
  PENDING_PAYMENT: 'warning',
  UNPAID: 'warning',
  LOCKED: 'danger',
  CANCELLED: 'danger'
};

export default function StatusBadge({ value }) {
  return <span className={`badge ${toneMap[value] || 'neutral'}`}>{value || '-'}</span>;
}
