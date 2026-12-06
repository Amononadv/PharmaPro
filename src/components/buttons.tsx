import type React from "react";

interface btn {
  onClick?: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function Button({ onClick, children, className }: btn) {
  return (
    <button
      onClick={onClick}
      className={`button px-4 py-2 rounded-[15px] bg-[#FC8238] hover:scale-105 cursor-pointer transition-all duration-300 ${
        className || ""
      }`}
    >
      {children}
    </button>
  );
}
