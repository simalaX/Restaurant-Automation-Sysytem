"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, type ItemInput } from "@/lib/api";
import type { Category, Menu, MenuItem } from "@/lib/data";
import { Button, Field, Notice, PageHeader, inputClass } from "@/components/ui";

const RESTAURANT_SLUG = "lakeside-kitchen";
const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

// Categories a Kenyan restaurant commonly uses. Same names as the backend's recommended list.
const kenyanCategories = [
  "Breakfast & Brunch",
  "Starters & Soups",
  "Salads",
  "Kenyan Favourites",
  "Swahili & Coastal",
  "Grills & Nyama Choma",
  "Mains",
  "Burgers & Sandwiches",
  "Pizza & Pasta",
  "Sides",
  "Kids Menu",
  "Desserts & Bakery",
  "Coffee & Tea",
  "Fresh Juices & Soft Drinks",
  "Cocktails & Bar",
  "Offers & Sharing Platters",
];

function blankItem(categoryId: string): ItemInput {
  return {
    categoryId,
    kind: "dish",
    serves: null,
    name: "",
    description: "",
    priceKes: 0,
    available: true,
    dietary: [],
    allergens: [],
  };
}

export default function MenuPage() {
  const [menu, setMenu] = useState<Menu | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ItemInput | null>(null);
  const [newCategory, setNewCategory] = useState("");

  const load = useCallback(
    () => api.getMenu(RESTAURANT_SLUG).then(setMenu).catch((e: Error) => setError(e.message)),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  const toggleAvailable = (item: MenuItem) => {
    api
      .saveItem({ ...item, available: !item.available })
      .then(load)
      .catch((e: Error) => setError(e.message));
  };

  const addCategory = (e: FormEvent) => {
    e.preventDefault();
    const name = newCategory.trim();
    if (!name) return;
    api
      .createCategory(name)
      .then(() => {
        setNewCategory("");
        return load();
      })
      .catch((e: Error) => setError(e.message));
  };

  const deleteItem = async (id: string) => {
    await api.deleteItem(id);
    setEditing(null);
    await load();
  };

  if (!menu) return <p className="text-muted">Loading the menu...</p>;

  return (
    <div className="space-y-12">
      <PageHeader
        title="Menu"
        description="Changes appear on the guest menu straight away."
        action={
          <Button onClick={() => setEditing(blankItem(menu.categories[0]?.id ?? ""))}>Add dish</Button>
        }
      />

      {error && <Notice>{error}</Notice>}

      <section className="space-y-10">
        {menu.categories.map((cat) => {
          const list = menu.items.filter((i) => i.categoryId === cat.id);
          return (
            <div key={cat.id}>
              <h2 className="font-serif text-2xl">{cat.name}</h2>
              <ul className="mt-4 divide-y divide-line rounded-2xl border border-line bg-paper">
                {list.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{item.name}</p>
                      <p className="truncate text-sm text-muted">{item.description}</p>
                    </div>
                    <span className="w-28 text-sm">{kes(item.priceKes)}</span>
                    <button
                      type="button"
                      aria-pressed={item.available}
                      onClick={() => toggleAvailable(item)}
                      className={`w-28 rounded-full px-4 py-1.5 text-sm ${
                        item.available ? "bg-forest text-paper" : "border border-line text-muted"
                      }`}
                    >
                      {item.available ? "Available" : "Sold out"}
                    </button>
                    <Button variant="ghost" onClick={() => setEditing(item)}>
                      Edit
                    </Button>
                  </li>
                ))}
                {list.length === 0 && (
                  <li className="px-5 py-4 text-sm text-muted">No dishes in this category yet.</li>
                )}
              </ul>
            </div>
          );
        })}
      </section>

      <section aria-labelledby="categories-title" className="max-w-md">
        <h2 id="categories-title" className="font-serif text-2xl">
          Categories
        </h2>
        <ul className="mt-3 flex flex-wrap gap-2 text-sm text-muted">
          {menu.categories.map((c: Category) => (
            <li key={c.id} className="rounded-full border border-line px-3 py-1">
              {c.name}
            </li>
          ))}
        </ul>
        <form onSubmit={addCategory} className="mt-5 flex gap-2">
          <input
            aria-label="New category name"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="For example, Brunch"
            className={inputClass}
          />
          <Button type="submit" variant="ghost">
            Add category
          </Button>
        </form>
      </section>

      {editing && (
        <ItemDialog
          key={editing.id ?? "new"}
          initial={editing}
          categories={menu.categories}
          onCancel={() => setEditing(null)}
          onSave={async (input) => {
            await api.saveItem(input);
            setEditing(null);
            await load();
          }}
          onDelete={editing.id ? () => deleteItem(editing.id as string) : undefined}
        />
      )}
    </div>
  );
}

function ItemDialog({
  initial,
  categories,
  onCancel,
  onSave,
  onDelete,
}: {
  initial: ItemInput;
  categories: Category[];
  onCancel: () => void;
  onSave: (input: ItemInput) => Promise<void>;
  onDelete?: () => Promise<void>;
}) {
  const currentName = categories.find((c) => c.id === initial.categoryId)?.name;

  // The Kenyan list first, then any category the restaurant already has that is not on that list.
  const categoryOptions = [
    ...kenyanCategories,
    ...categories
      .map((c) => c.name)
      .filter((name) => !kenyanCategories.some((k) => k.toLowerCase() === name.toLowerCase())),
  ];

  const [name, setName] = useState(initial.name);
  const [categoryName, setCategoryName] = useState(currentName ?? kenyanCategories[0]);
  const [price, setPrice] = useState(initial.priceKes ? String(initial.priceKes) : "");
  const [description, setDescription] = useState(initial.description);
  const [dietary, setDietary] = useState(initial.dietary.join(", "));
  const [allergens, setAllergens] = useState(initial.allergens.join(", "));
  const [available, setAvailable] = useState(initial.available);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toList = (s: string) =>
    s
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);

  // Returns the id of the chosen category. If it is not on the menu yet, it is added first.
  const resolveCategoryId = async (chosen: string): Promise<string> => {
    const matches = (c: Category) => c.name.toLowerCase() === chosen.toLowerCase();
    const existing = categories.find(matches);
    if (existing) return existing.id;

    await api.addCategories([chosen]);
    const latest = await api.getMenu(RESTAURANT_SLUG);
    const created = latest.categories.find(matches);
    if (!created) throw new Error("Could not add that category. Please try again.");
    return created.id;
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const priceKes = Number(price);
    if (!name.trim()) return setError("Give the dish a name.");
    if (!Number.isInteger(priceKes) || priceKes <= 0) return setError("Enter a price in whole shillings.");
    return run(async () => {
      const categoryId = await resolveCategoryId(categoryName);
      await onSave({
        id: initial.id,
        categoryId,
        kind: initial.kind,
        serves: initial.serves,
        name: name.trim(),
        description: description.trim(),
        priceKes,
        dietary: toList(dietary),
        allergens: toList(allergens),
        available,
      });
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dish-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 sm:items-center sm:p-6"
    >
      <form
        onSubmit={submit}
        className="max-h-[92vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-t-3xl bg-paper p-7 sm:rounded-3xl"
      >
        <h2 id="dish-title" className="font-serif text-2xl">
          {initial.id ? "Edit dish" : "New dish"}
        </h2>

        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} />

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Category</span>
          <select value={categoryName} onChange={(e) => setCategoryName(e.target.value)} className={inputClass}>
            {categoryOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <span className="mt-1.5 block text-xs text-muted">
            A section that is not on the menu yet is added when you save.
          </span>
        </label>

        <Field
          label="Price (KES)"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Description</span>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={inputClass}
          />
        </label>

        <Field
          label="Dietary labels"
          hint="Separate with commas, for example vegan, gluten-free. Only add labels the kitchen has verified."
          value={dietary}
          onChange={(e) => setDietary(e.target.value)}
        />
        <Field
          label="Allergens"
          hint="Separate with commas, for example gluten, dairy, egg."
          value={allergens}
          onChange={(e) => setAllergens(e.target.value)}
        />

        <label className="flex items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={available}
            onChange={(e) => setAvailable(e.target.checked)}
            className="h-4 w-4 accent-forest"
          />
          Available to order
        </label>

        {error && <Notice>{error}</Notice>}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          {onDelete ? (
            <Button
              variant="danger"
              disabled={busy}
              onClick={() => {
                if (window.confirm("Delete this dish? It will disappear from the guest menu.")) {
                  void run(onDelete);
                }
              }}
            >
              Delete dish
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "Saving..." : "Save dish"}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}