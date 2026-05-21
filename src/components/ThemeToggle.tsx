import { Moon, Sun } from "lucide-react";
import { resolveTheme, useThemeStore } from "@/store/themeStore";

/** Light/dark toggle. Preference persists and respects system default. */
export function ThemeToggle() {
  const { preference, toggle } = useThemeStore();
  const isDark = resolveTheme(preference) === "dark";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label="Toggle theme"
      className="flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
    >
      {isDark ? <Sun className="h-[18px] w-[18px]" /> : <Moon className="h-[18px] w-[18px]" />}
    </button>
  );
}
