import type { ReactNode } from "react";
import { Icon, type IconName } from "./Icon";

export function Button({
  children,
  variant = "primary",
  onClick,
  icon,
  type = "button",
}: {
  children: ReactNode;
  variant?: "primary" | "secondary" | "quiet" | "light";
  onClick?: () => void;
  icon?: IconName;
  type?: "button" | "submit";
}) {
  return (
    <button className={`button button-${variant}`} onClick={onClick} type={type}>
      <span>{children}</span>
      {icon && <Icon name={icon} size={17} />}
    </button>
  );
}
