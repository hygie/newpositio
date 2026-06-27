"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";

type State = "idle" | "submitting" | "success" | "error";

const PROFILES = [
  "Trader indépendant",
  "Analyste / recherche",
  "Investisseur actif",
  "Gérant / desk",
  "Autre",
];

export function WaitlistForm() {
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("submitting");
    setError(null);
    const form = new FormData(e.currentTarget);
    const payload = {
      email: String(form.get("email") ?? ""),
      profile: String(form.get("profile") ?? ""),
      markets: String(form.get("markets") ?? ""),
      message: String(form.get("message") ?? ""),
    };
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Une erreur est survenue.");
      }
      setState("success");
    } catch (err) {
      setState("error");
      setError(err instanceof Error ? err.message : "Une erreur est survenue.");
    }
  }

  if (state === "success") {
    return (
      <div className="flex items-start gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
        <div>
          <p className="font-medium text-emerald-900">Inscription enregistrée.</p>
          <p className="text-sm text-emerald-800">
            Merci. Nous vous écrirons avant l&apos;ouverture de la version Pro. Pas de spam.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Email</span>
          <Input type="email" name="email" required placeholder="vous@exemple.com" />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Profil</span>
          <Select name="profile" defaultValue={PROFILES[0]} className="h-10">
            {PROFILES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </label>
      </div>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Marchés suivis (optionnel)</span>
        <Input name="markets" placeholder="EUR/USD, Or, S&P 500…" />
      </label>
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Message (optionnel)</span>
        <Textarea name="message" placeholder="Ce que vous attendez de Positio." />
      </label>
      {error && <p className="text-sm text-rose-700">{error}</p>}
      <Button type="submit" disabled={state === "submitting"} className="w-full sm:w-auto">
        {state === "submitting" && <Loader2 className="h-4 w-4 animate-spin" />}
        Rejoindre la waitlist
      </Button>
      <p className="text-xs text-muted-foreground">
        En vous inscrivant, vous acceptez d&apos;être contacté au sujet de Positio. Aucune
        donnée n&apos;est revendue.
      </p>
    </form>
  );
}
