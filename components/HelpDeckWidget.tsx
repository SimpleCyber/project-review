"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { useAuth } from "@/lib/AuthContext";

const EXCLUDED_PATHS = new Set(["/", "/login", "/register", "/admin/login"]);

interface HelpDeckUser {
  name?: string;
  email?: string;
  userId: string;
  role: string;
  groupId?: string;
  batchId?: string;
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
    };
  }
}

export function HelpDeckWidget() {
  const pathname = usePathname();
  const { user, studentData, isAdmin, loading } = useAuth();
  const isExcluded = EXCLUDED_PATHS.has(pathname);

  useEffect(() => {
    if (isExcluded) {
      window.$HelpDeck?.close?.();
    }
  }, [isExcluded]);

  useEffect(() => {
    if (loading) return;

    if (user) {
      const helpDeckUser: HelpDeckUser = {
        userId: user.uid,
        role: isAdmin ? "admin" : "student",
      };

      const name = studentData?.name || user.displayName || (isAdmin ? "Admin" : undefined);
      if (name) helpDeckUser.name = name;
      if (user.email) helpDeckUser.email = user.email;
      if (studentData?.groupId) helpDeckUser.groupId = studentData.groupId;
      if (studentData?.batchId) helpDeckUser.batchId = studentData.batchId;

      window.HELPDECK_USER = helpDeckUser;
    } else {
      delete window.HELPDECK_USER;
    }
  }, [user, studentData, isAdmin, loading]);

  if (isExcluded) {
    return (
      <style>{`
        #helpdeck-widget-iframe,
        #helpdeck-widget-backdrop {
          display: none !important;
        }
      `}</style>
    );
  }

  return (
    <Script id="helpdeck-widget" strategy="afterInteractive">{`
      window.HELPDECK_WEBSITE_ID = "ws_1778827360039_2e19q7ezf";
      window.HELPDECK_OWNER_ID = "c77uN9hZnAd7NUCxmcspVJxPapm1";
      window.HELPDECK_SETTINGS = {
        draggable: true,
        hideLauncher: false,
        position: { bottom: "16px", right: "16px" }
      };
      (function() {
        var s = document.createElement("script");
        s.src = "https://help-deck-gamma.vercel.app/widget-loader.js";
        s.async = 1;
        document.head.appendChild(s);
      })();
    `}</Script>
  );
}

export default HelpDeckWidget;
