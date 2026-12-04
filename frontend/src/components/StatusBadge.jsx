const STATUS_CLASS = {
  PENDING: 'badge-pending',
  APPROVED: 'badge-approved',
  REJECTED: 'badge-rejected',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASS[status] || 'badge-pending';
  return <span className={`badge ${cls}`}>{status}</span>;
}
