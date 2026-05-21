"use client";

import * as React from "react";
import { ImagePlus, Loader2, Plus, X } from "lucide-react";
import { toast } from "sonner";

import { cn } from "../../lib/utils";
import { Button } from "./button";

export type UploadStatus = "pending" | "uploading" | "success" | "error";

export interface ImageUploadItem {
  id: string;
  name: string;
  url: string;
  status: UploadStatus;
  error?: string;
  uploadedUrl?: string;
}

export interface ImageUploadMultipleProps {
  defaultValue?: ImageUploadItem[];
  value?: ImageUploadItem[];
  onChange?: (items: ImageUploadItem[]) => void;
  onUpload?: (file: File) => Promise<string>;
  accept?: string;
  maxSizeMB?: number;
  maxFiles?: number;
  className?: string;
  disabled?: boolean;
  placeholder?: string;
  uploadingMessage?: string;
  successMessage?: string;
}

function randomId() {
  return `img_${Math.random().toString(36).slice(2, 10)}`;
}

export function ImageUploadMultiple({
  defaultValue = [],
  value,
  onChange,
  onUpload,
  accept = "image/*",
  maxSizeMB = 5,
  maxFiles,
  className,
  disabled = false,
  placeholder = "Click or drag images here",
  uploadingMessage = "Uploading image...",
  successMessage = "Image uploaded",
}: ImageUploadMultipleProps) {
  const isControlled = value !== undefined;
  const [internal, setInternal] = React.useState<ImageUploadItem[]>(defaultValue);
  const items = isControlled ? value : internal;

  const [dragOver, setDragOver] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const objectUrlsRef = React.useRef<Set<string>>(new Set());
  const itemsRef = React.useRef<ImageUploadItem[]>(items);
  React.useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  React.useEffect(() => {
    return () => {
      objectUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      objectUrlsRef.current.clear();
    };
  }, []);

  const commit = (next: ImageUploadItem[]) => {
    itemsRef.current = next;
    if (!isControlled) setInternal(next);
    onChange?.(next);
  };

  const patchItem = (id: string, patch: Partial<ImageUploadItem>) => {
    const next = itemsRef.current.map((it) => (it.id === id ? { ...it, ...patch } : it));
    commit(next);
  };

  const acceptFile = (file: File): boolean => {
    if (!file.type.startsWith("image/")) {
      toast.error("Not an image", { description: `${file.name}: ${file.type || "unknown"}` });
      return false;
    }
    if (file.size > maxSizeMB * 1024 * 1024) {
      toast.error("Image too large", {
        description: `${file.name}: ${(file.size / (1024 * 1024)).toFixed(1)}MB · max ${maxSizeMB}MB`,
      });
      return false;
    }
    return true;
  };

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList).filter(acceptFile);
    if (!files.length) return;

    const room = typeof maxFiles === "number" ? Math.max(0, maxFiles - itemsRef.current.length) : files.length;
    const accepted = files.slice(0, room);
    if (typeof maxFiles === "number" && files.length > room) {
      toast.error(`Max ${maxFiles} files`, {
        description: `${files.length - room} skipped`,
      });
    }
    if (!accepted.length) return;

    const newItems: ImageUploadItem[] = accepted.map((file) => {
      const url = URL.createObjectURL(file);
      objectUrlsRef.current.add(url);
      return {
        id: randomId(),
        name: file.name,
        url,
        status: onUpload ? ("uploading" as const) : ("success" as const),
      };
    });
    commit([...itemsRef.current, ...newItems]);

    if (!onUpload) return;

    await Promise.all(
      accepted.map(async (file, idx) => {
        const localItem = newItems[idx];
        if (!localItem) return;
        const toastId = toast.loading(uploadingMessage, { description: file.name });
        try {
          const finalUrl = await onUpload(file);
          toast.success(successMessage, { id: toastId, description: file.name });
          const patch: Partial<ImageUploadItem> = {
            status: "success",
            uploadedUrl: finalUrl || localItem.url,
          };
          if (finalUrl && finalUrl !== localItem.url) {
            URL.revokeObjectURL(localItem.url);
            objectUrlsRef.current.delete(localItem.url);
            patch.url = finalUrl;
          }
          patchItem(localItem.id, patch);
        } catch (err) {
          toast.error("Upload failed", {
            id: toastId,
            description: err instanceof Error ? err.message : file.name,
          });
          patchItem(localItem.id, {
            status: "error",
            error: err instanceof Error ? err.message : "Upload failed",
          });
        }
      }),
    );
  };

  const handleRemove = (id: string) => {
    const target = itemsRef.current.find((it) => it.id === id);
    if (target && objectUrlsRef.current.has(target.url)) {
      URL.revokeObjectURL(target.url);
      objectUrlsRef.current.delete(target.url);
    }
    commit(itemsRef.current.filter((it) => it.id !== id));
  };

  const openPicker = () => {
    if (disabled) return;
    if (typeof maxFiles === "number" && itemsRef.current.length >= maxFiles) {
      toast.error(`Max ${maxFiles} files reached`);
      return;
    }
    inputRef.current?.click();
  };

  const atCapacity = typeof maxFiles === "number" && items.length >= maxFiles;
  const showDropZone = items.length === 0;

  return (
    <div className={cn("space-y-2", className)}>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple
        className="hidden"
        disabled={disabled}
        onChange={(e) => {
          if (e.target.files?.length) void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {showDropZone ? (
        <button
          type="button"
          onClick={openPicker}
          disabled={disabled}
          onDragOver={(e) => {
            if (disabled) return;
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (disabled) return;
            if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "flex w-full flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed bg-muted/30 p-8 text-sm text-muted-foreground transition-colors",
            "hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            dragOver && "border-primary bg-primary/5 text-primary",
            disabled && "cursor-not-allowed opacity-50",
          )}
        >
          <ImagePlus className="size-6" />
          <span>{placeholder}</span>
          <span className="text-xs">
            PNG, JPG, WebP up to {maxSizeMB}MB
            {typeof maxFiles === "number" ? ` · max ${maxFiles} files` : ""}
          </span>
        </button>
      ) : (
        <div
          onDragOver={(e) => {
            if (disabled || atCapacity) return;
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (disabled || atCapacity) return;
            if (e.dataTransfer.files?.length) void handleFiles(e.dataTransfer.files);
          }}
          className={cn(
            "grid grid-cols-2 gap-2 rounded-md border border-dashed p-2 sm:grid-cols-3 md:grid-cols-4",
            dragOver && "border-primary bg-primary/5",
          )}
        >
          {items.map((item) => (
            <div
              key={item.id}
              className={cn(
                "group relative overflow-hidden rounded-md border bg-muted",
                item.status === "error" && "border-destructive",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={item.url}
                alt={item.name}
                className="block aspect-square w-full object-cover"
              />
              {item.status === "uploading" ? (
                <div className="absolute inset-0 flex items-center justify-center bg-background/60 backdrop-blur-sm">
                  <Loader2 className="size-5 animate-spin text-primary" />
                </div>
              ) : null}
              {item.status === "error" ? (
                <div className="absolute inset-x-0 bottom-0 bg-destructive/90 px-1.5 py-0.5 text-[10px] font-medium text-destructive-foreground">
                  {item.error ?? "Failed"}
                </div>
              ) : null}
              <Button
                type="button"
                size="icon"
                variant="destructive"
                className="absolute right-1 top-1 size-6 opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100"
                onClick={() => handleRemove(item.id)}
                disabled={disabled}
                aria-label={`Remove ${item.name}`}
              >
                <X className="size-3.5" />
              </Button>
            </div>
          ))}

          {!atCapacity ? (
            <button
              type="button"
              onClick={openPicker}
              disabled={disabled}
              className="flex aspect-square items-center justify-center rounded-md border-2 border-dashed bg-muted/30 text-muted-foreground transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label="Add more images"
            >
              <Plus className="size-5" />
            </button>
          ) : null}
        </div>
      )}

      {items.length ? (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {items.length} image{items.length === 1 ? "" : "s"}
            {typeof maxFiles === "number" ? ` / ${maxFiles}` : ""}
          </span>
        </div>
      ) : null}
    </div>
  );
}
