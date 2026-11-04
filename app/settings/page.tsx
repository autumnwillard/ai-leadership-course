import type { Metadata } from "next";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-h1">Settings</h1>
      <p className="mt-2 text-fg-secondary">Coming soon: Theme, motion and progress export/import (build phase 9).</p>
    </div>
  );
}
