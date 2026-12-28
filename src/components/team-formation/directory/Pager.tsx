import AppButton from '@/components/common/AppButton';

type PagerProps = {
  page: number;
  count: number;
  pageSize: number;
  onChange: (page: number) => void;
};

/** Previous / next controls for a paginated list. Hidden when everything fits on one page. */
export default function Pager({ page, count, pageSize, onChange }: PagerProps) {
  const pages = Math.max(1, Math.ceil(count / pageSize));
  if (pages <= 1) return null;

  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-3 pt-2">
      <AppButton
        size="xs"
        variant="secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </AppButton>
      <span className="text-sm text-gray-600">
        Page {page} of {pages}
      </span>
      <AppButton
        size="xs"
        variant="secondary"
        disabled={page >= pages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </AppButton>
    </nav>
  );
}
