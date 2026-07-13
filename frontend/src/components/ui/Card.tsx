import { HTMLAttributes } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  hover?: boolean;
}

export function Card({ hover = false, className = "", children, ...props }: CardProps) {
  return (
    <div
      className={`
        bg-white border border-neutral-200 shadow-soft overflow-hidden
        ${hover ? "hover:shadow-soft-lg hover:border-neutral-300 transition-all duration-150 cursor-pointer" : ""}
        ${className}
      `}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardImage({ src, alt, fallback }: { src?: string | null; alt: string; fallback?: string }) {
  return (
    <div className="h-48 bg-neutral-100 flex items-center justify-center overflow-hidden">
      {src ? (
        <img src={src} alt={alt} className="w-full h-full object-cover" />
      ) : (
        <span className="text-5xl opacity-50">{fallback || "🍳"}</span>
      )}
    </div>
  );
}

export function CardContent({ className = "", children }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`p-5 ${className}`}>{children}</div>;
}
