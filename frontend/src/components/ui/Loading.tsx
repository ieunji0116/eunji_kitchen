interface LoadingProps {
  text?: string;
}

export function Loading({ text = "로딩 중..." }: LoadingProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      <div className="animate-spin rounded-full h-10 w-10 border-3 border-gray-300 border-t-gray-900" />
      <p className="mt-4 text-gray-500">{text}</p>
    </div>
  );
}
