import { StatusBadge } from './StatusBadge.tsx';

interface StatusTextProps {
  status: string;
}

export function StatusText({ status }: StatusTextProps) {
  return <StatusBadge status={status} />;
}
