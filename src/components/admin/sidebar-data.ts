import {
  BarChart3,
  Bell,
  BookOpen,
  Command,
  CreditCard,
  FileText,
  FolderTree,
  Gift,
  Home,
  Image,
  LayoutDashboard,
  LifeBuoy,
  MessageSquare,
  Quote,
  Receipt,
  RefreshCcw,
  Settings,
  Sparkles,
  Users,
} from "lucide-react";

export type NavSubItem = {
  title: string;
  url: string;
  badge?: string;
};

export type NavLink = {
  title: string;
  url: string;
  icon?: React.ElementType;
  badge?: string;
  items?: never;
};

export type NavCollapsible = {
  title: string;
  icon?: React.ElementType;
  badge?: string;
  url?: never;
  items: NavSubItem[];
};

export type NavItem = NavLink | NavCollapsible;

export type NavGroup = {
  title: string;
  items: NavItem[];
};

export const adminBrand = {
  name: "শিক্ষাপথ অ্যাডমিন",
  plan: "Control Center",
  logo: Command,
};

export const adminNavGroups: NavGroup[] = [
  {
    title: "ওভারভিউ",
    items: [
      { title: "ড্যাশবোর্ড", url: "/admin", icon: LayoutDashboard },
      { title: "অ্যানালিটিক্স", url: "/admin/analytics", icon: BarChart3 },
      { title: "স্ট্যাটস", url: "/admin/stats", icon: Sparkles },
    ],
  },
  {
    title: "কন্টেন্ট",
    items: [
      {
        title: "কোর্স",
        icon: BookOpen,
        items: [
          { title: "সব কোর্স", url: "/admin/courses" },
          { title: "অনুমোদনযোগ্য", url: "/admin/courses/pending" },
          { title: "ক্যাটেগরি", url: "/admin/categories" },
        ],
      },
      {
        title: "ব্লগ",
        icon: FileText,
        items: [
          { title: "পোস্ট", url: "/admin/blog" },
          { title: "ব্লগ ক্যাটেগরি", url: "/admin/blog/categories" },
        ],
      },
      { title: "পেজ", url: "/admin/pages", icon: FileText },
      { title: "কমেন্ট", url: "/admin/comments", icon: MessageSquare },
    ],
  },
  {
    title: "বাণিজ্য",
    items: [
      { title: "অর্ডার", url: "/admin/orders", icon: Receipt },
      { title: "কুপন", url: "/admin/coupons", icon: Gift },
      { title: "রিফান্ড", url: "/admin/refunds", icon: RefreshCcw },
    ],
  },
  {
    title: "ইউজার",
    items: [
      { title: "ইউজার", url: "/admin/users", icon: Users },
      { title: "সাপোর্ট", url: "/admin/support", icon: LifeBuoy },
    ],
  },
  {
    title: "মার্কেটিং",
    items: [
      { title: "হোমপেজ", url: "/admin/homepage", icon: Home },
      { title: "ঘোষণা", url: "/admin/announcements", icon: Bell },
      { title: "টেস্টিমোনিয়াল", url: "/admin/testimonials", icon: Quote },
      { title: "USP", url: "/admin/usps", icon: Sparkles },
    ],
  },
  {
    title: "সেটিংস",
    items: [
      {
        title: "কনফিগারেশন",
        icon: Settings,
        items: [
          { title: "সাধারণ", url: "/admin/settings/general" },
          { title: "পেমেন্ট", url: "/admin/settings/payments" },
          { title: "ইমেইল", url: "/admin/settings/email" },
          { title: "ইন্টিগ্রেশন", url: "/admin/settings/integrations" },
          { title: "পিক্সেল", url: "/admin/settings/pixels" },
        ],
      },
      { title: "পেমেন্ট", url: "/admin/settings/payments", icon: CreditCard },
      { title: "মিডিয়া", url: "/admin/settings/pixels", icon: Image },
    ],
  },
];
