"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, ImagePlus, Link2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { api, errorMessage } from "@/lib/api";
import type { ApiResponse } from "@/types";

/** Ordered image list. Upload files or paste a URL; the first image is the cover. */
export function ImageManager({ value, onChange }: { value: string[]; onChange: (urls: string[]) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [url, setUrl] = useState("");

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    const form = new FormData();
    Array.from(files).forEach((f) => form.append("images", f));
    setUploading(true);
    try {
      const res = await api.post<ApiResponse<{ urls: string[] }>>("/admin/uploads", form);
      onChange([...value, ...res.data.data.urls].slice(0, 12));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function move(i: number, dir: -1 | 1) {
    const next = [...value];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    onChange(next);
  }

  return (
    <div className="grid gap-3">
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {value.map((src, i) => (
          <div key={src + i} className="group relative aspect-square overflow-hidden rounded-lg border bg-muted">
            <img src={src} alt="" className="size-full object-cover" />
            {i === 0 && (
              <span className="absolute top-1 left-1 rounded bg-foreground/80 px-1.5 py-0.5 text-[10px] font-bold text-background">
                COVER
              </span>
            )}
            <div className="absolute inset-x-1 bottom-1 flex justify-between opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <div className="flex gap-1">
                {i > 0 && (
                  <button type="button" className="rounded bg-card/90 p-1" onClick={() => move(i, -1)} aria-label="Move left">
                    <ArrowLeft className="size-3.5" />
                  </button>
                )}
                {i < value.length - 1 && (
                  <button type="button" className="rounded bg-card/90 p-1" onClick={() => move(i, 1)} aria-label="Move right">
                    <ArrowRight className="size-3.5" />
                  </button>
                )}
              </div>
              <button
                type="button"
                className="rounded bg-card/90 p-1 text-destructive"
                onClick={() => onChange(value.filter((_, j) => j !== i))}
                aria-label="Remove image"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
        {value.length < 12 && (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="grid aspect-square place-items-center rounded-lg border-2 border-dashed text-muted-foreground transition hover:border-primary hover:text-primary"
          >
            <span className="grid place-items-center gap-1 text-xs font-semibold">
              <ImagePlus className="size-6" />
              {uploading ? "Uploading…" : "Upload"}
            </span>
          </button>
        )}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="…or paste an image URL"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          disabled={!/^https?:\/\//.test(url.trim())}
          onClick={() => {
            onChange([...value, url.trim()]);
            setUrl("");
          }}
        >
          Add
        </Button>
      </div>
    </div>
  );
}
