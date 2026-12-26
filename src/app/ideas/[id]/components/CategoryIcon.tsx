import {
  Banknote,
  LayoutGrid,
  Megaphone,
  TrendingUp,
  Users,
} from "lucide-react";

interface CategoryIconProps {
  name: string;
  size?: number;
}

export default function CategoryIcon({ name, size = 16 }: CategoryIconProps) {
  const normalized = name.trim().toLowerCase();

  if (normalized.includes("social")) {
    return <Megaphone size={size} strokeWidth={2} />;
  }

  if (
    normalized.includes("financ") ||
    normalized.includes("money") ||
    normalized.includes("budget")
  ) {
    return <Banknote size={size} strokeWidth={2} />;
  }

  if (normalized.includes("collab") || normalized.includes("team")) {
    return <Users size={size} strokeWidth={2} />;
  }

  if (normalized.includes("improv") || normalized.includes("future")) {
    return <TrendingUp size={size} strokeWidth={2} />;
  }

  return <LayoutGrid size={size} strokeWidth={2} />;
}
