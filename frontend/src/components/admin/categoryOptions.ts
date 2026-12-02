import type { SelectOption } from "@/components/ui/select";
import type { Category } from "@/types";

/** Flattens the category tree into dropdown options, indented by depth. */
export function categoryOptions(tree: Category[], depth = 0, skipId?: string): SelectOption[] {
  return tree
    .filter((c) => c.id !== skipId)
    .flatMap((c) => [
      { value: c.id, label: c.name, depth, note: c.isActive ? undefined : "hidden" },
      ...categoryOptions(c.children, depth + 1, skipId),
    ]);
}
