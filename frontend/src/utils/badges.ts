export function statusBadgeClass(status?: string): string {
  switch (status) {
    case 'COMPLETED':
    case 'PUBLISHED':
    case 'CONFIRMED':
    case 'ON_TRACK':
    case 'ACHIEVED':
      return 'bg-green-100 text-green-800';
    case 'DRAFT':
    case 'IN_PROGRESS':
    case 'NEEDS_ATTENTION':
    case 'PARTIALLY_ACHIEVED':
    case 'EXTENDED':
      return 'bg-yellow-100 text-yellow-800';
    case 'OVERDUE':
    case 'AT_RISK':
    case 'NOT_ACHIEVED':
    case 'NOT_CONFIRMED':
    case 'EXITED':
      return 'bg-red-100 text-red-800';
    case 'PENDING':
    case 'ACTIVE':
    case 'NOT_STARTED':
    default:
      return 'bg-gray-100 text-gray-700';
  }
}

export function formatLabel(val?: string): string {
  if (!val) return '—';
  return val.replace(/_/g, ' ');
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}
