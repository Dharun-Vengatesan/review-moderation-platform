const classByStatus = {
  DRAFT: "status-draft",
  PENDING: "status-pending",
  APPROVED: "status-approved",
  REJECTED: "status-rejected",
  CANCELLED: "status-cancelled"
};
export default function StatusBadge({ status }) {
  return <span className={"status-badge " + (classByStatus[status] || "")}>{status}</span>;
}
