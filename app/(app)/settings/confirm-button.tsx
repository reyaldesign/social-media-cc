"use client";

export default function ConfirmButton({ message, children }: { message: string; children: React.ReactNode }) {
  return (
    <button
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
      className="px-2 py-1 text-sm text-red-700 underline"
    >
      {children}
    </button>
  );
}
