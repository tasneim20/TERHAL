import { terhalAssets } from "@/assets/terhalAssets";
import { usePageNavigation } from "@/hooks/usePageNavigation";

export function Logo({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  const changePage = usePageNavigation();
  return (
    <button
      className={`logo ${light ? "logo-light" : ""}`}
      onClick={() => changePage("home")}
      aria-label="TERHAL home"
    >
      <span className="logo-mark" aria-hidden="true">
        <img src={terhalAssets.logo} alt="" />
      </span>
      {!compact && (
        <span className="logo-type">
          <strong>TERHAL</strong>
          <span lang="ar" dir="rtl">
            تِرْحال
          </span>
        </span>
      )}
    </button>
  );
}
