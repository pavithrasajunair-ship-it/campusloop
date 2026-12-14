// Small inline icon set (stroke icons, 24px grid) — keeps bundle lean and on-brand.
type P = { className?: string };
const base = (d: React.ReactNode, className = "h-5 w-5") => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{d}</svg>
);
export const SearchIcon = ({ className }: P) => base(<><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>, className);
export const HeartIcon = ({ className, filled }: P & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" className={className ?? "h-5 w-5"} aria-hidden>
    <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
  </svg>
);
export const ChatIcon = ({ className }: P) => base(<path d="M4 5h16v11H9l-5 4V5Z" />, className);
export const BellIcon = ({ className }: P) => base(<><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 21h4" /></>, className);
export const PlusIcon = ({ className }: P) => base(<path d="M12 5v14M5 12h14" />, className);
export const HomeIcon = ({ className }: P) => base(<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4v-9Z" />, className);
export const UserIcon = ({ className }: P) => base(<><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>, className);
export const FlagIcon = ({ className }: P) => base(<path d="M5 21V4h11l-2 4 2 4H5" />, className);
export const ShieldIcon = ({ className }: P) => base(<><path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" /><path d="m9 12 2 2 4-4" /></>, className);
export const PinIcon = ({ className }: P) => base(<><path d="M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12Z" /><circle cx="12" cy="9" r="2.5" /></>, className);
export const ArrowIcon = ({ className }: P) => base(<path d="M5 12h14m-5-5 5 5-5 5" />, className);
export const BackIcon = ({ className }: P) => base(<path d="M19 12H5m5-5-5 5 5 5" />, className);
export const XIcon = ({ className }: P) => base(<path d="M6 6l12 12M18 6 6 18" />, className);
export const CameraIcon = ({ className }: P) => base(<><path d="M4 8h3l2-3h6l2 3h3v11H4V8Z" /><circle cx="12" cy="13" r="3.5" /></>, className);
export const EyeIcon = ({ className }: P) => base(<><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>, className);
export const StarIcon = ({ className, filled }: P & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className={className ?? "h-4 w-4"} aria-hidden>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3Z" />
  </svg>
);
export const SlidersIcon = ({ className }: P) => base(<><path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2" /><circle cx="10" cy="17" r="2" /></>, className);
export const BookIcon = ({ className }: P) => base(<><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z" /><path d="M4 19a2 2 0 0 1 2-2h13" /></>, className);
export const ChevronIcon = ({ className }: P) => base(<path d="m9 6 6 6-6 6" />, className);
export const MoreIcon = ({ className }: P) => base(<><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></>, className);
