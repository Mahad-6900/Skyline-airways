"use client";

export default function PrintButton({
  label = "Print",
  className = "btn btn-ghost",
}: {
  label?: string;
  className?: string;
}) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      {label}
    </button>
  );
}
