import { CHAT_ENABLED } from "@/lib/chat-flag";
import {
  Activity,
  Banknote,
  Bot,
  CalendarDays,
  GitCompareArrows,
  FileText,
  Home,
  LayoutGrid,
  LifeBuoy,
  type LucideIcon,
  Map as MapIcon,
  Plane,
  PlusCircle,
  Table2,
  Vote,
  Globe2,
} from "lucide-react";

export interface NavItem {
  wide?: boolean;
  to: string;
  label: string;
  icon: LucideIcon;
}

/** Grouped by theme so the drawer reads as five short lists rather than one long one. */
export const NAV_GROUPS: { name: string; items: NavItem[] }[] = [
  {
    name: "UK statistics",
    items: [
      { to: "/", label: "Home — live statistics & globe", icon: Home },
      { to: "/register", label: "All UK statistics", icon: Table2 },
      { to: "/live/energy", label: "LIVE — electricity demand & generation", icon: Activity },
      { to: "/live/energy/prices", label: "Energy prices & bills history", icon: Activity },
      { to: "/small-boats", label: "Small boats since 2018", icon: Table2 },
      { to: "/safest-places", label: "City crime rankings", icon: MapIcon },
      { to: "/education", label: "Education — schools, Ofsted & universities", icon: FileText },
      { to: "/spending", label: "Public spending & FOI", icon: Banknote },
      { to: "/happiest-places", label: "Happiest & saddest places", icon: MapIcon },
      { to: "/move-compare", label: "Thinking of moving? (unofficial)", icon: MapIcon },
      { to: "/maps", label: "Maps", icon: MapIcon },
      { to: "/daily", label: "Daily statement", icon: CalendarDays },
      { to: "/preparedness", label: "Emergency preparedness", icon: LifeBuoy },
    ],
  },
  {
    name: "World",
    items: [
      { to: "/globe", label: "World globe — unrest warnings", icon: Globe2 },
      { to: "/world", label: "World rankings (200+ countries)", icon: Globe2 },
      { to: "/countries", label: "Country registers", icon: MapIcon },
      { to: "/compare-countries", label: "Compare countries", icon: GitCompareArrows },
      { to: "/global", label: "Rest of the world", icon: MapIcon },
      { to: "/gold", label: "Gold reserves", icon: Banknote },
    ],
  },
  {
    name: "Investigations",
    items: [
      { to: "/scandals", label: "Scandals — official records", icon: FileText },
      { to: "/grooming-gangs-inquiry", label: "Grooming gangs inquiry", icon: FileText },
      {
        to: "/sexual-offence-convictions-by-nationality",
        label: "Sexual offence convictions by nationality",
        icon: FileText,
      },
      { to: "/not-published", label: "Figures not published — who to ask", icon: FileText },
      { to: "/citizen-journalists", label: "Citizen journalists", icon: FileText },
    ],
  },
  {
    name: "Learn",
    items: [
      { to: "/games", label: "Games — Daily 5 & stats challenges", icon: Activity },
      { to: "/politics-explained", label: "Politics explained — terms A–Z", icon: FileText },
      { to: "/founding-documents", label: "Founding documents — history", icon: FileText },
      { to: "/tax-vs-welfare", label: "Tax vs welfare", icon: Banknote },
      { to: "/foreign-aid", label: "Foreign aid", icon: Plane },
      { to: "/polling", label: "Polling", icon: Vote },
      { to: "/parties", label: "Political party comparison", icon: Vote },
      { to: "/governments", label: "Governments", icon: LayoutGrid },
      { to: "/compare", label: "Compare figures", icon: GitCompareArrows },
      { to: "/sources", label: "Official sources", icon: Table2 },
      { to: "/calendar", label: "Release calendar", icon: CalendarDays },
      { to: "/status", label: "Source availability", icon: Activity },
    ],
  },
  {
    name: "Services",
    items: [
      { to: "/reports", label: "Daily PDF reports", icon: FileText },
      { to: "/widget", label: "Widgets — embed figures", icon: LayoutGrid },
      { to: "/rent", label: "Rent UKStats (your brand)", icon: PlusCircle },
      { to: "/sponsors", label: "Our sponsors", icon: LifeBuoy },
      { to: "/business-directory", label: "Business directory", icon: LifeBuoy },
      ...(CHAT_ENABLED ? [{ to: "/chat", label: "Live chat", icon: Bot } as const] : []),
      { to: "/support", label: "Support", icon: LifeBuoy },
    ],
  },
];
