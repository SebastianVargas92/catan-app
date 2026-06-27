import { useLocation, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Trophy, Gamepad2, User, LogOut } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

export function TabNavigation() {
  const location = useLocation();
  const navigate = useNavigate();
  const logout = useAuthStore((s) => s.logout);
  const session = useAuthStore((s) => s.session);

  // Hide tab bar on auth pages
  const authPaths = ["/login", "/signup", "/forgot-password", "/reset-password"];
  if (authPaths.includes(location.pathname)) return null;

  const tabs = [
    {
      id: "tournaments",
      label: "Tournaments",
      icon: Trophy,
      path: "/",
    },
    {
      id: "games",
      label: "Games",
      icon: Gamepad2,
      path: "/games",
    },
    {
      id: "profile",
      label: "Profile",
      icon: User,
      path: "/profile",
    },
  ];

  const isActive = (path: string) => {
    if (path === "/") {
      return location.pathname === "/";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-2">
      <div className="max-w-2xl mx-auto">
        <div className="flex justify-around">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = isActive(tab.path);

            return (
              <Button
                key={tab.id}
                variant="ghost"
                className={`flex flex-col items-center gap-1 h-auto py-2 px-3 ${
                  active
                    ? "text-blue-600 bg-blue-50"
                    : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                }`}
                onClick={() => navigate(tab.path)}
              >
                <Icon className="w-5 h-5" />
                <span className="text-xs font-medium">{tab.label}</span>
              </Button>
            );
          })}

          {session && (
            <Button
              variant="ghost"
              className="flex flex-col items-center gap-1 h-auto py-2 px-3 text-gray-600 hover:text-red-600 hover:bg-red-50"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
            >
              <LogOut className="w-5 h-5" />
              <span className="text-xs font-medium">Logout</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}