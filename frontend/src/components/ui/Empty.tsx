import Link from "next/link";

interface EmptyProps {
  title: string;
  description?: string;
  icon?: string;
  action?: {
    label: string;
    href?: string;
    onClick?: () => void;
  };
}

export function Empty({ title, description, icon = "📭", action }: EmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-20 h-20 bg-neutral-100 flex items-center justify-center mb-4">
        <span className="text-4xl">{icon}</span>
      </div>
      <h3 className="text-lg font-semibold text-neutral-700">{title}</h3>
      {description && <p className="mt-2 text-neutral-500 max-w-sm">{description}</p>}
      {action && (
        action.href ? (
          <Link href={action.href} className="mt-6 px-5 py-2.5 bg-neutral-900 text-white font-medium hover:bg-neutral-800 transition-colors">
            {action.label}
          </Link>
        ) : (
          <button onClick={action.onClick} className="mt-6 px-5 py-2.5 bg-neutral-900 text-white font-medium hover:bg-neutral-800 transition-colors">
            {action.label}
          </button>
        )
      )}
    </div>
  );
}