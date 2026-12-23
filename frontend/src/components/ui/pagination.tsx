import * as React from 'react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

function Pagination({ className, ...props }: React.ComponentProps<'nav'>) {
  return (
    <nav
      role="navigation"
      aria-label="pagination"
      data-slot="pagination"
      className={cn('mx-auto flex w-full justify-center', className)}
      {...props}
    />
  );
}

function PaginationContent({
  className,
  ...props
}: React.ComponentProps<'ul'>) {
  return (
    <ul
      data-slot="pagination-content"
      className={cn('flex flex-row items-center gap-1', className)}
      {...props}
    />
  );
}

function PaginationItem({ ...props }: React.ComponentProps<'li'>) {
  return <li data-slot="pagination-item" {...props} />;
}

export interface PaginationLinkProps extends React.ComponentProps<'button'> {
  isActive?: boolean;
  href?: string;
  size?: 'default' | 'sm' | 'lg' | 'icon';
}

function PaginationLink({
  className,
  isActive,
  size = 'icon',
  href,
  children,
  disabled,
  ...props
}: PaginationLinkProps) {
  const sizeClasses =
    size === 'icon'
      ? 'h-9 w-9 p-0 text-xs sm:text-sm'
      : size === 'sm'
      ? 'h-8 px-2.5 text-xs'
      : size === 'lg'
      ? 'h-10 px-4 text-sm'
      : 'h-9 px-3 text-xs sm:text-sm';

  const baseClasses = cn(
    'inline-flex items-center justify-center whitespace-nowrap rounded-lg font-medium transition-colors outline-none select-none cursor-pointer',
    'focus-visible:ring-2 focus-visible:ring-[#18181b]/20',
    sizeClasses,
    isActive
      ? 'border border-[#18181b] bg-[#18181b] text-white shadow-xs hover:bg-[#27272a]'
      : 'border border-transparent bg-transparent text-[#52525b] hover:bg-[#f4f4f5] hover:text-[#09090b]',
    disabled && 'pointer-events-none opacity-40 cursor-not-allowed',
    className
  );

  if (href && !disabled) {
    return (
      <Link
        href={href}
        data-slot="pagination-link"
        data-active={isActive}
        aria-current={isActive ? 'page' : undefined}
        className={baseClasses}
      >
        {children}
      </Link>
    );
  }

  return (
    <button
      type="button"
      data-slot="pagination-link"
      data-active={isActive}
      aria-current={isActive ? 'page' : undefined}
      disabled={disabled}
      className={baseClasses}
      {...props}
    >
      {children}
    </button>
  );
}

function PaginationPrevious({
  className,
  text = 'Trước',
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Trang trước"
      size="default"
      className={cn('gap-1 px-2.5 sm:pl-2.5', className)}
      {...props}
    >
      <ChevronLeft className="size-4" />
      <span className="hidden sm:inline">{text}</span>
    </PaginationLink>
  );
}

function PaginationNext({
  className,
  text = 'Sau',
  ...props
}: React.ComponentProps<typeof PaginationLink> & { text?: string }) {
  return (
    <PaginationLink
      aria-label="Trang tiếp theo"
      size="default"
      className={cn('gap-1 px-2.5 sm:pr-2.5', className)}
      {...props}
    >
      <span className="hidden sm:inline">{text}</span>
      <ChevronRight className="size-4" />
    </PaginationLink>
  );
}

function PaginationEllipsis({
  className,
  ...props
}: React.ComponentProps<'span'>) {
  return (
    <span
      aria-hidden
      data-slot="pagination-ellipsis"
      className={cn('flex size-9 items-center justify-center text-[#71717a]', className)}
      {...props}
    >
      <MoreHorizontal className="size-4" />
      <span className="sr-only">Nhiều trang hơn</span>
    </span>
  );
}

export {
  Pagination,
  PaginationContent,
  PaginationLink,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
};
