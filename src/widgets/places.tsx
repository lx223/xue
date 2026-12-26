// Where a photo or a clip was taken: a picture 200 wide and 100 high, for things to stand in.
import type { Place } from "../core/making/video";
import { iconUrl } from "../visuals/more";

export function Backdrop({ place }: { place: Place }) {
  if (place === "room")
    return (
      <>
        <rect width="200" height="100" fill="#fde68a" />
        <rect y="68" width="200" height="32" fill="#c08457" />
        <rect x="82" y="12" width="36" height="30" fill="#bae6fd" stroke="#fff" strokeWidth="4" />
      </>
    );
  if (place === "pool")
    return (
      <>
        <rect width="200" height="100" fill="#e2e8f0" />
        <path d="M0 14 H200 M0 28 H200 M25 0 V36 M75 0 V36 M125 0 V36 M175 0 V36" stroke="#cbd5e1" strokeWidth="1.5" />
        <rect y="36" width="200" height="64" fill="#38bdf8" />
        <path d="M0 52 q12 -6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 M0 76 q12 -6 25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0 t25 0" fill="none" stroke="#bae6fd" strokeWidth="2.5" />
      </>
    );
  if (place === "beach")
    return (
      <>
        <rect width="200" height="100" fill="#bae6fd" />
        <rect y="38" width="200" height="22" fill="#0ea5e9" />
        <path d="M0 58 Q50 50 100 58 T200 56 V100 H0Z" fill="#fde68a" />
        <image href={iconUrl("sun")} x="92" y="6" width="20" height="20" />
      </>
    );
  const night = place === "night";
  return (
    <>
      <rect width="200" height="100" fill={night ? "#1e3a8a" : "#bae6fd"} />
      <path d="M0 58 Q44 40 100 54 T200 50 V100 H0Z" fill={night ? "#166534" : "#86efac"} />
      <path d="M0 74 Q80 62 200 72 V100 H0Z" fill={night ? "#14532d" : "#4ade80"} />
      <image href={iconUrl(night ? "crescent-moon" : "sun")} x="92" y="5" width="18" height="18" />
    </>
  );
}
