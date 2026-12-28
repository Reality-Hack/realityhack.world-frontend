import { useMemo } from 'react';

type AppButtonProps = {
  children: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  className?: string;
  size?: 'xs' | 'small' | 'medium' | 'large';
  /** primary: filled purple (default). secondary: outlined, for cancel/discard-style actions. */
  variant?: 'primary' | 'secondary';
}

const VARIANT_CLASSES = {
  primary: 'text-white bg-[#40337F] hover:opacity-90',
  secondary: 'text-[#40337F] bg-white border border-[#40337F] hover:bg-gray-50',
};

export default function AppButton({ children, onClick, disabled, className, size = 'medium', variant = 'primary' }: AppButtonProps) {
  const width = useMemo(() => {
    if (size === 'xs') {
      return 'w-24 md:w-32';
    }
    if (size === 'small') {
      return 'w-32 md:w-40';
    }
    if (size === 'medium') {
      return 'w-40 md:w-48';
    }
    return 'w-48 md:w-64';
  }, [size]);

  const height = useMemo(() => {
    if (size === 'xs') {
      return 'h-8';
    }
    if (size === 'small') {
      return 'h-10';
    } else if (size === 'medium') {
      return 'h-12';
    } else {
      return 'h-14';
    }
  }, [size]);

  return (
    <button type="button" className={`flex flex-row px-3 text-sm font-medium rounded justify-center items-center disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${height} ${width} ${className ?? ''}`} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}