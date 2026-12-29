"use client";

import { useState } from "react";

const BUILD_TIME = process.env.NEXT_PUBLIC_BUILD_TIME || "";

export function VersionFooter() {
  const [updating, setUpdating] = useState(false);

  const handleForceReload = async () => {
    if (updating) return;
    setUpdating(true);
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }
      if ("caches" in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
    } catch (err) {
      console.warn("清除快取失敗:", err);
    } finally {
      const url = new URL(window.location.href);
      url.searchParams.set("_t", String(Date.now()));
      window.location.replace(url.toString());
    }
  };

  return (
    <footer
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        justifyContent: "center",
        gap: "8px 12px",
        padding: "12px 16px",
        fontSize: "12px",
        opacity: 0.72,
      }}
    >
      {BUILD_TIME ? <span>最後更新：{BUILD_TIME}</span> : null}
      <button
        type="button"
        onClick={handleForceReload}
        disabled={updating}
        style={{
          cursor: updating ? "wait" : "pointer",
          padding: "3px 10px",
          borderRadius: "9999px",
          border: "1px solid rgba(128, 128, 128, 0.35)",
          background: "rgba(128, 128, 128, 0.12)",
          color: "inherit",
          fontSize: "12px",
          lineHeight: 1.4,
        }}
      >
        {updating ? "更新中..." : "重新載入 / 更新版本"}
      </button>
    </footer>
  );
}
