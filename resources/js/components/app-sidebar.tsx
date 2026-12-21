import { Link, router, usePage } from '@inertiajs/react';
import {
    Boxes,
    Building2,
    LayoutGrid,
    LogOut,
    Settings,
    Users,
    Wrench,
} from 'lucide-react';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import type { NavItem } from '@/types';
import AppLogo from './app-logo';

const footerNavItems: NavItem[] = [];

export function AppSidebar() {
    const { auth } = usePage<{
        auth?: { user?: { name?: string; email?: string; role?: string } };
    }>().props;

    const user = auth?.user;
    const role = (user?.role ?? '').toLowerCase().trim();
    const canManageUsers = ['admin', 'spv', 'supervisor', 'owner'].includes(role);

    const initials = (user?.name ?? 'U')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    const mainNavItems: NavItem[] = [
        {
            title: 'Dashboard',
            href: '/dashboard',
            icon: LayoutGrid,
        },
        ...(canManageUsers
            ? [
                  {
                      title: 'User Management',
                      href: '/users',
                      icon: Users,
                  },
              ]
            : []),
        {
            title: 'Manajemen Unit',
            href: '/units',
            icon: Building2,
        },
        {
            title: 'Maintenance',
            href: '/maintenances',
            icon: Wrench,
        },
        {
            title: 'Inventaris',
            href: '/inventaris',
            icon: Boxes,
        },
    ];

    const handleLogout = () => {
        router.post('/logout');
    };

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href="/dashboard" prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} />
            </SidebarContent>

            <SidebarFooter className="gap-2">
                <NavFooter items={footerNavItems} className="mt-auto" />

                {/* Info Profil User */}
                <div className="flex items-center gap-2.5 rounded-lg border bg-sidebar-accent/40 px-2.5 py-2 transition-all group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:border-0 group-data-[collapsible=icon]:bg-transparent group-data-[collapsible=icon]:p-0">
                    <Link
                        href="/settings/profile"
                        title={`${user?.name ?? 'User'} - Pengaturan Akun`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22396F] text-xs font-semibold text-white"
                    >
                        {initials}
                    </Link>
                    <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                        <span className="truncate font-semibold">
                            {user?.name ?? 'User'}
                        </span>
                        <span className="text-muted-foreground truncate text-[11px] uppercase">
                            {role || 'staff'}
                        </span>
                    </div>
                    <Link
                        href="/settings/profile"
                        title="Pengaturan Akun"
                        className="text-muted-foreground hover:bg-sidebar-accent hover:text-foreground rounded-md p-1.5 transition group-data-[collapsible=icon]:hidden"
                    >
                        <Settings className="h-4 w-4" />
                    </Link>
                </div>

                {/* Tombol Logout Langsung */}
                <button
                    type="button"
                    onClick={handleLogout}
                    title="Logout"
                    aria-label="Logout"
                    className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-red-600 px-3 text-xs font-semibold text-white shadow-xs transition hover:bg-red-700 group-data-[collapsible=icon]:mx-auto group-data-[collapsible=icon]:size-8 group-data-[collapsible=icon]:gap-0 group-data-[collapsible=icon]:px-0"
                >
                    <LogOut className="h-4 w-4 shrink-0" />
                    <span className="group-data-[collapsible=icon]:hidden">
                        Logout
                    </span>
                </button>
            </SidebarFooter>
        </Sidebar>
    );
}