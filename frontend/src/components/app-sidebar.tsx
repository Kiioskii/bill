import * as React from "react";
import {
  IconChartBar,
  IconDashboard,
  IconDatabase,
  IconFileWord,
  IconHelp,
  IconReport,
  IconSettings,
  IconUsers,
} from "@tabler/icons-react";

import { NavDocuments } from "@/components/nav-documents";
import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useParams } from "react-router-dom";

const baseData = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [
    { title: "Dashboard", url: "/", icon: IconDashboard },
    { title: "Analytics", url: "/analytics", icon: IconChartBar },
    { title: "Team", url: "/team", icon: IconUsers },
  ],
  navSecondary: [
    { title: "Settings", url: "/settings", icon: IconSettings },
    { title: "Get Help", url: "/help", icon: IconHelp },
  ],
  documents: [
    { name: "Data Library", url: "/data-library", icon: IconDatabase },
    { name: "Quizzes", url: "/quizzes", icon: IconReport },
    { name: "Documents", url: "/documents", icon: IconFileWord },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { lng } = useParams();

  type NavItem = { url: string; items?: NavItem[]; [key: string]: unknown };

  const withLang = <T extends NavItem>(items: T[]): T[] =>
    items.map((item) => ({
      ...item,
      url: item.url.startsWith("/")
        ? `/${lng}${item.url}`
        : `/${lng}/${item.url}`,
      items: item.items ? withLang(item.items) : undefined,
    }) as T);

  const data = {
    ...baseData,
    navMain: withLang(baseData.navMain),
    navSecondary: withLang(baseData.navSecondary),
    documents: withLang(baseData.documents),
  };

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              {/* <IconInnerShadowTop className="!size-5" />
                <span className="text-base font-semibold">Bill Checker</span> */}
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavDocuments items={data.documents} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  );
}
