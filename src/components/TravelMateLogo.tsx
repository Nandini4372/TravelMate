export function TravelMateLogo({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="9" fill="url(#tm_grad)" />
      <path
        d="M18 7.5C13.858 7.5 10.5 10.858 10.5 15C10.5 20.625 18 28.5 18 28.5C18 28.5 25.5 20.625 25.5 15C25.5 10.858 22.142 7.5 18 7.5Z"
        fill="#FFFFFF"
      />
      <circle cx="18" cy="14.75" r="3.4" fill="url(#tm_dot)" />
      <path
        d="M9.5 28.5C12.5 26.8 23.5 26.8 26.5 28.5"
        stroke="#FCD34D"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <defs>
        <linearGradient id="tm_grad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="#0F766E" />
          <stop offset="1" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="tm_dot" x1="14.6" y1="11.35" x2="21.4" y2="18.15" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F59E0B" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
    </svg>
  );
}
