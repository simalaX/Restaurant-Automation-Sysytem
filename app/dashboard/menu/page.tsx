"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, type ItemInput } from "@/lib/api";
import {
  menuCategoryLibrary,
  menuCategoryPresets,
  type Category,
  type Menu,
  type MenuCategoryPreset,
  type MenuItem,
} from "@/lib/data";
import { Button, Field, Notice, PageHeader, inputClass } from "@/components/ui";

const RESTAURANT_SLUG = "lakeside-kitchen";
const kes = (n: number) => `KES ${n.toLocaleString("en-KE")}`;

function blankItem(categoryId: string): ItemInput {
  return {
    categoryId,
    kind: "dish",
    serves: null,
    name: "",
    description: "",
    priceKes: 0,
    imageUrl: "",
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
  const [categorySearch, setCategorySearch] = useState("");
  const [selectedCategoryNames, setSelectedCategoryNames] = useState<string[]>([]);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [savingCategory, setSavingCategory] = useState(false);
  const [addingSuggested, setAddingSuggested] = useState(false);
  const [addingSelected, setAddingSelected] = useState(false);
  const [categoryMessage, setCategoryMessage] = useState<string | null>(null);
  const [categoryPreset, setCategoryPreset] = useState<MenuCategoryPreset>("full-service");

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

  const saveCategory = async (event: FormEvent, id: string) => {
    event.preventDefault();
    const name = editingCategoryName.trim();
    if (!name) {
      setError("Give the category a name.");
      return;
    }
    setSavingCategory(true);
    setError(null);
    try {
      await api.updateCategory(id, name);
      setEditingCategoryId(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update this category.");
    } finally {
      setSavingCategory(false);
    }
  };

  const addSuggestedCategories = async () => {
    setAddingSuggested(true);
    setError(null);
    setCategoryMessage(null);
    try {
      const result = await api.addRecommendedCategories(categoryPreset);
      await load();
      setCategoryMessage(
        result.added > 0
          ? `Added ${result.added} categories for ${menuCategoryPresets[categoryPreset].label}. You can add custom categories below.`
          : `The ${menuCategoryPresets[categoryPreset].label} categories are already on your menu.`,
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add the recommended categories.");
    } finally {
      setAddingSuggested(false);
    }
  };

  const addSelectedCategories = async () => {
    if (selectedCategoryNames.length === 0) return;
    setAddingSelected(true);
    setError(null);
    setCategoryMessage(null);
    try {
      const result = await api.addCategories(selectedCategoryNames);
      setSelectedCategoryNames([]);
      await load();
      setCategoryMessage(
        result.added > 0
          ? `Added ${result.added} selected categories.`
          : "Those categories are already on your menu.",
      );
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add the selected categories.");
    } finally {
      setAddingSelected(false);
    }
  };

  const deleteItem = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}"? It will disappear from the guest menu.`)) return;
    try {
      await api.deleteItem(id);
      setEditing((current) => (current?.id === id ? null : current));
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this menu item.");
    }
  };

  if (!menu) return <p className="text-muted">Loading the menu...</p>;

  const existingCategoryNames = new Set(menu.categories.map((category) => category.name.trim().toLocaleLowerCase()));
  const searchTerm = categorySearch.trim().toLocaleLowerCase();
  const visibleCategoryGroups = menuCategoryLibrary
    .map((group) => ({
      ...group,
      categories: group.categories.filter((name) => name.toLocaleLowerCase().includes(searchTerm)),
    }))
    .filter((group) => group.categories.length > 0);

  return (
    <div className="space-y-12">
      <PageHeader
        title="Menu"
        description="Add dishes with photos and prices, or create table offers for 2, 3 or 4+ people."
        action={
          <Button
            onClick={() => setEditing(blankItem(menu.categories[0]?.id ?? ""))}
          >
            Add dish or offer
          </Button>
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
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt=""
                        className="h-16 w-16 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl border border-dashed border-line text-xs text-muted">
                        No photo
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {item.name}
                        {item.kind === "offer" && item.serves && (
                          <span className="ml-2 rounded-full bg-gold/15 px-2 py-1 text-xs font-normal text-ink">
                            Table for {item.serves}
                          </span>
                        )}
                      </p>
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
                    <Button variant="danger" onClick={() => void deleteItem(item.id, item.name)}>
                      Delete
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
        <p className="mt-2 text-sm text-muted">
          Pick a starter set that best fits your restaurant. It only creates categories; add your own dishes and prices
          afterward. Empty categories stay hidden from guests.
        </p>
        <form
          className="mt-4 flex flex-col gap-3 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            void addSuggestedCategories();
          }}
        >
          <label className="min-w-0 flex-1 text-sm">
            <span className="sr-only">Restaurant category starter set</span>
            <select
              value={categoryPreset}
              onChange={(event) => setCategoryPreset(event.target.value as MenuCategoryPreset)}
              className={inputClass}
            >
              {Object.entries(menuCategoryPresets).map(([key, preset]) => (
                <option key={key} value={key}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
          <Button type="submit" variant="ghost" disabled={addingSuggested}>
            {addingSuggested ? "Adding..." : "Add starter categories"}
          </Button>
        </form>
        {categoryMessage && (
          <p role="status" className="mt-3 text-sm text-muted">
            {categoryMessage}
          </p>
        )}
        <details className="mt-4 rounded-2xl border border-line bg-paper p-4">
          <summary className="cursor-pointer font-medium text-ink">
            Browse and choose individual categories
          </summary>
          <div className="mt-4 space-y-4">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium">Search category choices</span>
              <input
                type="search"
                value={categorySearch}
                onChange={(event) => setCategorySearch(event.target.value)}
                placeholder="For example, pilau, nyama choma, coffee"
                className={inputClass}
              />
            </label>
            <div className="max-h-96 space-y-4 overflow-y-auto">
              {visibleCategoryGroups.map((group) => (
                <fieldset key={group.label}>
                  <legend className="mb-2 text-sm font-semibold text-ink">{group.label}</legend>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {group.categories.map((name) => {
                      const alreadyAdded = existingCategoryNames.has(name.trim().toLocaleLowerCase());
                      return (
                        <label key={name} className="flex items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            checked={alreadyAdded || selectedCategoryNames.includes(name)}
                            disabled={alreadyAdded || addingSelected}
                            onChange={() =>
                              setSelectedCategoryNames((current) =>
                                current.includes(name)
                                  ? current.filter((selected) => selected !== name)
                                  : [...current, name],
                              )
                            }
                          />
                          <span>{name}</span>
                          {alreadyAdded && <span className="text-xs text-muted">Added</span>}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              ))}
              {visibleCategoryGroups.length === 0 && (
                <p className="text-sm text-muted">No matching suggestions. You can type your own category below.</p>
              )}
            </div>
            <Button
              disabled={addingSelected || selectedCategoryNames.length === 0}
              onClick={() => void addSelectedCategories()}
            >
              {addingSelected ? "Adding..." : `Add ${selectedCategoryNames.length} selected`}
            </Button>
          </div>
        </details>
        {menu.categories.length === 0 && (
          <p className="mt-2 text-sm text-muted">
            Choose a starter set, add a category below, or type a new category while adding a menu item.
          </p>
        )}
        <ul className="mt-3 space-y-2 text-sm text-muted">
          {menu.categories.map((category: Category) => (
            <li key={category.id} className="flex items-center gap-2 rounded-xl border border-line px-3 py-2">
              {editingCategoryId === category.id ? (
                <form onSubmit={(event) => void saveCategory(event, category.id)} className="flex min-w-0 flex-1 gap-2">
                  <input
                    aria-label="Edit category name"
                    value={editingCategoryName}
                    onChange={(event) => setEditingCategoryName(event.target.value)}
                    className={inputClass}
                    autoFocus
                  />
                  <Button type="submit" disabled={savingCategory}>
                    Save
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    disabled={savingCategory}
                    onClick={() => setEditingCategoryId(null)}
                  >
                    Cancel
                  </Button>
                </form>
              ) : (
                <>
                  <span className="min-w-0 flex-1">{category.name}</span>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setEditingCategoryId(category.id);
                      setEditingCategoryName(category.name);
                    }}
                  >
                    Edit
                  </Button>
                </>
              )}
            </li>
          ))}
        </ul>
        <form onSubmit={addCategory} className="mt-5 flex gap-2">
          <input
            aria-label="New category name"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            placeholder="For example, Swahili & Coastal"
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
          onDelete={editing.id ? () => deleteItem(editing.id as string, editing.name) : undefined}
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
  const [name, setName] = useState(initial.name);
  const [categoryId, setCategoryId] = useState(initial.categoryId);
  const [categoryName, setCategoryName] = useState(
    categories.find((category) => category.id === initial.categoryId)?.name ?? "",
  );
  const [kind, setKind] = useState(initial.kind);
  const [serves, setServes] = useState(initial.serves ?? "2");
  const [price, setPrice] = useState(initial.priceKes ? String(initial.priceKes) : "");
  const [description, setDescription] = useState(initial.description);
  const [dietary, setDietary] = useState(initial.dietary.join(", "));
  const [allergens, setAllergens] = useState(initial.allergens.join(", "));
  const [imageUrl, setImageUrl] = useState(initial.imageUrl ?? "");
  const [available, setAvailable] = useState(initial.available);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toList = (s: string) =>
    s
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);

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

  const uploadImage = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Choose an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("The image must be smaller than 5 MB.");
      return;
    }

    setError(null);
    const reader = new FileReader();
    reader.onload = () => setImageUrl(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => setError("Could not read that image.");
    reader.readAsDataURL(file);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const priceKes = Number(price);
    if (!name.trim()) return setError("Enter a menu item name.");
    if (!categoryName.trim()) return setError("Choose or type a category.");
    if (!Number.isInteger(priceKes) || priceKes <= 0) return setError("Enter a price in whole shillings.");
    return run(async () => {
      let resolvedCategoryId = categoryId;
      if (!resolvedCategoryId) {
        const existingCategory = categories.find(
          (category) => category.name.trim().toLocaleLowerCase() === categoryName.trim().toLocaleLowerCase(),
        );
        const category = existingCategory ?? (await api.createCategory(categoryName.trim()));
        resolvedCategoryId = category.id;
        setCategoryId(category.id);
      }
      await onSave({
        id: initial.id,
        categoryId: resolvedCategoryId,
        kind,
        serves: kind === "offer" ? serves : null,
        name: name.trim(),
        description: description.trim(),
        priceKes,
        imageUrl: imageUrl.trim(),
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
          {initial.id ? "Edit menu item" : "New dish or offer"}
        </h2>

        <Field
          label="Menu item name"
          placeholder="Type a dish, drink, combo or offer"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Menu entry type</span>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as "dish" | "offer")}
            className={inputClass}
          >
            <option value="dish">Dish</option>
            <option value="offer">Table offer</option>
          </select>
        </label>

        {kind === "offer" && (
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium">Offer serves</span>
            <select
              value={serves}
              onChange={(e) => setServes(e.target.value as "2" | "3" | "4+")}
              className={inputClass}
            >
              <option value="2">Table for 2</option>
              <option value="3">Table for 3</option>
              <option value="4+">Table for 4+</option>
            </select>
          </label>
        )}

        <label className="block text-sm">
          <span className="mb-1.5 block font-medium">Category (choose or type a new one)</span>
          <input
            list="menu-item-categories"
            value={categoryName}
            onChange={(e) => {
              const nextName = e.target.value;
              const existingCategory = categories.find(
                (category) => category.name.trim().toLocaleLowerCase() === nextName.trim().toLocaleLowerCase(),
              );
              setCategoryName(nextName);
              setCategoryId(existingCategory?.id ?? "");
            }}
            placeholder="For example, Kenyan Favourites"
            className={inputClass}
          />
          <datalist id="menu-item-categories">
            {categories.map((category) => (
              <option key={category.id} value={category.name} />
            ))}
          </datalist>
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

        <div className="space-y-3">
          <span className="block text-sm font-medium">Dish photo</span>
          {imageUrl && (
            <img
              src={imageUrl}
              alt="Dish preview"
              className="h-40 w-full rounded-2xl border border-line object-cover"
            />
          )}
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => uploadImage(e.target.files?.[0])}
            className="block w-full text-sm file:mr-3 file:rounded-full file:border-0 file:bg-emerald file:px-4 file:py-2 file:text-champagne"
          />
          <Field
            label="Or photo URL"
            hint="Use an uploaded image address if you already host the photo."
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
          />
        </div>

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
