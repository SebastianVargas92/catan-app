import type { HTMLAttributes, ReactNode } from "react";

type ContentCardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  interactive?: boolean;
};

export function ContentCard({
  children,
  className = "",
  interactive = false,
  ...props
}: ContentCardProps) {
  return (
    <div
      {...props}
      className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-200 ${interactive ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-md" : ""} ${className}`.trim()}
    >
      {children}
    </div>
  );
}
