"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useAuth } from "@/lib/AuthContext";

const HIDDEN_EXACT_PATHS = new Set(["/", "/login", "/register", "/admin/login"]);

function shouldHideLauncher(pathname: string): boolean {
  return HIDDEN_EXACT_PATHS.has(pathname);
}

interface HelpDeckUser {
  name?: string;
  email?: string;
  userId: string;
  role: string;
  groupId?: string;
  batchId?: string;
  userHash?: string;
}

declare global {
  interface Window {
    HELPDECK_WEBSITE_ID?: string;
    HELPDECK_OWNER_ID?: string;
    HELPDECK_SETTINGS?: {
      draggable?: boolean;
      hideLauncher?: boolean;
      buttonSelector?: string;
      position?: { bottom?: string; right?: string; top?: string; left?: string };
    };
    HELPDECK_USER?: HelpDeckUser;
    $HelpDeck?: {
      open?: () => void;
      close?: () => void;
      toggle?: () => void;
      setUser?: (user: HelpDeckUser | null) => void;
      identify?: (user: HelpDeckUser | null) => void;
    };
  }
}

export function HelpDeckWidget() {
  const pathname = usePathname();
  const { user, studentData, isAdmin, loading } = useAuth();
  const hideLauncher = shouldHideLauncher(pathname);

  // Keep HELPDECK_SETTINGS synced on route changes while keeping analytics active everywhere
  useEffect(() => {
    window.HELPDECK_SETTINGS = {
      draggable: true,
      hideLauncher,
      position: { bottom: "16px", right: "16px" },
    };
    if (hideLauncher) {
      window.$HelpDeck?.close?.();
    }
  }, [hideLauncher]);

  // Sync Firebase auth user + server-generated HMAC userHash
  useEffect(() => {
    if (loading) return;
    let cancelled = false;

    async function syncHelpDeckUser() {
      if (!user) {
        delete window.HELPDECK_USER;
        window.$HelpDeck?.setUser?.(null);
        return;
      }

      const helpDeckUser: HelpDeckUser = {
        userId: user.uid,
        role: isAdmin ? "admin" : "student",
      };

      const name =
        studentData?.name || user.displayName || (isAdmin ? "Admin" : undefined);
      if (name) helpDeckUser.name = name;
      if (user.email) helpDeckUser.email = user.email;
      if (studentData?.groupId) helpDeckUser.groupId = studentData.groupId;
      if (studentData?.batchId) helpDeckUser.batchId = studentData.batchId;

      try {
        const token = await user.getIdToken();
        const res = await fetch("/api/helpdeck/identity", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            userId: user.uid,
            email: user.email || undefined,
          }),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.userHash) {
            helpDeckUser.userHash = data.userHash;
          }
        }
      } catch (err) {
        console.error("Failed to fetch HelpDeck userHash:", err);
      }

      if (cancelled) return;
      window.HELPDECK_USER = helpDeckUser;
      if (window.$HelpDeck?.setUser) {
        window.$HelpDeck.setUser(helpDeckUser);
      } else {
        window.$HelpDeck?.identify?.(helpDeckUser);
      }
    }

    syncHelpDeckUser();
    return () => {
      cancelled = true;
    };
  }, [user, studentData, isAdmin, loading]);

  return (
    <>
      {hideLauncher && (
        <style>{`
          #helpdeck-widget-iframe,
          #helpdeck-widget-backdrop {
            display: none !important;
          }
        `}</style>
      )}
      <Script id="helpdeck-widget" strategy="afterInteractive">{`
        window.HELPDECK_WEBSITE_ID = "ws_1778827360039_2e19q7ezf";
        window.HELPDECK_OWNER_ID = "c77uN9hZnAd7NUCxmcspVJxPapm1";
        window.HELPDECK_SETTINGS = {
          draggable: true,
          hideLauncher: ${hideLauncher},
          position: { bottom: "16px", right: "16px" }
        };
        (function() {
          var s = document.createElement("script");
          s.src = "https://help-deck-gamma.vercel.app/widget-loader.js";
          s.async = 1;
          document.head.appendChild(s);
        })();
      `}</Script>
    </>
  );
}

export default HelpDeckWidget;
