interface EmptyProps {
  title: string;
  description?: string;
  icon?: string;
}

export function Empty({ title, description, icon = "📭" }: EmptyProps) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <span className="text-6xl mb-4">{icon}</span>
      <h3 className="text-lg font-medium text-gray-700">{title}</h3>
      {description && <p className="mt-2 text-gray-500">{description}</p>}
    </div>
  );
}
