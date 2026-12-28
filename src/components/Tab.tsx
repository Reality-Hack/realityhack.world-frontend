import { AppLink as Link } from '@/routing';

type TabProps = {
  href: string;
  isSelected: boolean;
  title: string;
  /** Marks a tab the user still needs to visit (e.g. an unset choice) with a dot. */
  highlight?: boolean;
};

export function Tab({ href, isSelected, title, highlight = false }: TabProps) {
  const label = highlight ? (
    <span className="inline-flex items-center gap-1.5">
      {title}
      <span
        className="attention-dot"
        style={{ background: '#3c3371' }}
        aria-label="Needs your attention"
      />
    </span>
  ) : (
    title
  );

  return (
    <Link href={href}>
      {isSelected && (
        <span className="relative w-full mr-8">
          <span className="text-xs sm:text-lg lg:text-lg  cursor-pointer text-themePrimary before:content-[''] before:w-full before:absolute before:border-b-[2px] before:bottom-[-12px] before:bg-themePrimary before:border-themePrimary ">
            {label}
          </span>
        </span>
      )}
      {!isSelected && (
        <span className="pr-8 text-xs sm:text-lg lg:text-lg transition-all cursor-pointer hover:text-themeDisabled">
          {label}
        </span>
      )}
    </Link>
  );
}
