"use client";

import { useEffect, useState, type FormEvent } from "react";
import { crm, type CodeType, type QrCode } from "@/lib/crm";
import { Button, Field, Notice, PageHeader } from "@/components/ui";

const RESTAURANT_PATH = "/m/lakeside-kitchen";

const types: CodeType[] = ["restaurant", "table", "campaign"];

const typeLabel: Record<CodeType, string> = {
  restaurant: "Restaurant",
  table: "Table",
  campaign: "Campaign",
};

const typeDescription: Record<CodeType, string> = {
  restaurant: "One code for the entrance, window or menu stand.",
  table: "One code per table, so guests order from where they sit.",
  campaign: "For flyers, posters or social posts. Shows which campaign brought the guest.",
};

const qrImage = (url: string) =>
  `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=12&data=${encodeURIComponent(url)}`;

export default function QrCodesPage() {
  const [codes, setCodes] = useState<QrCode[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [origin, setOrigin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [type, setType] = useState<CodeType>("table");
  const [label, setLabel] = useState("");
  const [tableNumber, setTableNumber] = useState("");
  const [campaign, setCampaign] = useState("");
  const [busy, setBusy] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    setOrigin(process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || window.location.origin);
    crm
      .listQrCodes()
      .then(setCodes)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoaded(true));
  }, []);

  const isLocal = /localhost|127\.0\.0\.1/.test(origin);
  const urlFor = (c: QrCode) => `${origin}${c.path}`;

  const create = (e: FormEvent) => {
    e.preventDefault();
    const name = label.trim();
    if (!name) {
      setError("Give the code a name, for example Table 4 or Window poster.");
      return;
    }

    let path = RESTAURANT_PATH;
    if (type === "table") {
      const t = tableNumber.trim();
      if (!t) {
        setError("Enter the table number.");
        return;
      }
      path += `?table=${encodeURIComponent(t)}`;
    }
    if (type === "campaign") {
      const c = campaign.trim();
      if (!c) {
        setError("Enter a campaign name, for example winter-2026.");
        return;
      }
      path += `?campaign=${encodeURIComponent(c)}`;
    }

    setBusy(true);
    setError(null);
    crm
      .createQrCode({ label: name, type, path })
      .then((code) => {
        setCodes((prev) => [...prev, code]);
        setLabel("");
        setTableNumber("");
        setCampaign("");
      })
      .catch((err: Error) => setError(err.message))
      .finally(() => setBusy(false));
  };

  const remove = (id: string) => {
    crm
      .deleteQrCode(id)
      .then(() => setCodes((prev) => prev.filter((c) => c.id !== id)))
      .catch((err: Error) => setError(err.message));
  };

  const copy = async (c: QrCode) => {
    try {
      await navigator.clipboard.writeText(urlFor(c));
      setCopiedId(c.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setError("Could not copy automatically. Select the link and copy it by hand.");
    }
  };

  return (
    <div className="space-y-12">
      <PageHeader title="QR codes" description="Print these and place them where guests will see them." />

      {error && <Notice>{error}</Notice>}

      {isLocal && (
        <p className="rounded-xl bg-ivory px-4 py-3 text-sm text-muted">
          These codes point to localhost, so a phone cannot open them. Before printing, set NEXT_PUBLIC_SITE_URL in
          ..\backend\.env to an address the phone can reach, such as http://192.168.1.20:3000 on the same Wi-Fi, then
          restart the server.
        </p>
      )}

      <section aria-labelledby="new-code-title" className="rounded-2xl border border-line bg-paper p-6">
        <h2 id="new-code-title" className="font-serif text-2xl">
          New code
        </h2>
        <form onSubmit={create} className="mt-6 grid gap-5 md:grid-cols-2">
          <fieldset className="md:col-span-2">
            <legend className="mb-2 text-sm font-medium">Type</legend>
            <div className="flex flex-wrap gap-2">
              {types.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={type === t}
                  onClick={() => setType(t)}
                  className={`rounded-full px-4 py-2 text-sm ${
                    type === t ? "bg-forest text-paper" : "border border-line"
                  }`}
                >
                  {typeLabel[t]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-sm text-muted">{typeDescription[type]}</p>
          </fieldset>

          <Field
            label="Name"
            placeholder="For example, Table 4 or Window poster"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
          />

          {type === "table" && (
            <Field
              label="Table number"
              inputMode="numeric"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
            />
          )}

          {type === "campaign" && (
            <Field
              label="Campaign name"
              hint="Letters, numbers and dashes, for example winter-2026."
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
            />
          )}

          <div className="md:col-span-2">
            <Button type="submit" disabled={busy}>
              {busy ? "Creating..." : "Create code"}
            </Button>
          </div>
        </form>
      </section>

      <section aria-labelledby="codes-title" className="space-y-6">
        <h2 id="codes-title" className="font-serif text-2xl">
          Your codes
        </h2>

        {!loaded ? (
          <p className="text-muted">Loading codes...</p>
        ) : codes.length === 0 ? (
          <p className="text-muted">No codes yet. Create one above.</p>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {codes.map((c) => (
              <li key={c.id} className="flex flex-col rounded-2xl border border-line bg-paper p-6">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">{c.label}</p>
                    <p className="text-xs text-muted">{typeLabel[c.type]}</p>
                  </div>
                  <Button variant="danger" onClick={() => remove(c.id)}>
                    Delete
                  </Button>
                </div>

                <div className="mt-5 flex justify-center rounded-xl bg-ivory p-4">
                  {origin && (
                    <img
                      src={qrImage(urlFor(c))}
                      alt={`QR code for ${c.label}`}
                      width={200}
                      height={200}
                      className="h-[200px] w-[200px]"
                    />
                  )}
                </div>

                <p className="mt-4 break-all text-xs text-muted">{origin ? urlFor(c) : ""}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  <Button variant="ghost" onClick={() => copy(c)}>
                    {copiedId === c.id ? "Copied" : "Copy link"}
                  </Button>
                  <a
                    href={qrImage(urlFor(c))}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-line bg-paper px-5 py-2.5 text-sm"
                  >
                    Open to print
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}