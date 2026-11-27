"use client";

import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import LinkExtension from "@tiptap/extension-link";
import ImageExtension from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import {
  Bold,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Redo,
  Undo,
} from "lucide-react";

export function TiptapEditor({
  value,
  onChange,
  placeholder = "Tulis isi artikel atau deskripsi lengkap di sini...",
}: {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      LinkExtension.configure({ openOnClick: false }),
      ImageExtension,
      Placeholder.configure({ placeholder }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "genbi-prose min-h-[240px] max-h-[480px] overflow-y-auto px-4 py-3 outline-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      onChange(ed.getHTML());
    },
  });

  useEffect(() => {
    if (editor && value !== editor.getHTML()) {
      editor.commands.setContent(value || "");
    }
  }, [value, editor]);

  if (!editor) {
    return (
      <div className="min-h-[260px] rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-400">
        Memuat editor teks kaya...
      </div>
    );
  }

  const addLink = () => {
    const url = window.prompt("Masukkan URL tautan (https://...):");
    if (!url) return;
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const addImage = () => {
    const url = window.prompt("Masukkan URL gambar (misal /images/covers/genbi-mengajar.svg):");
    if (!url) return;
    editor.chain().focus().setImage({ src: url }).run();
  };

  const buttons = [
    {
      label: "Bold",
      icon: Bold,
      active: editor.isActive("bold"),
      action: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: "Italic",
      icon: Italic,
      active: editor.isActive("italic"),
      action: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: "Heading 2",
      icon: Heading2,
      active: editor.isActive("heading", { level: 2 }),
      action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: "Heading 3",
      icon: Heading3,
      active: editor.isActive("heading", { level: 3 }),
      action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(),
    },
    {
      label: "Bullet List",
      icon: List,
      active: editor.isActive("bulletList"),
      action: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Ordered List",
      icon: ListOrdered,
      active: editor.isActive("orderedList"),
      action: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Quote",
      icon: Quote,
      active: editor.isActive("blockquote"),
      action: () => editor.chain().focus().toggleBlockquote().run(),
    },
    { label: "Link", icon: Link2, active: editor.isActive("link"), action: addLink },
    { label: "Image", icon: ImagePlus, active: false, action: addImage },
  ];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#3B82F6]/20">
      <div className="flex flex-wrap items-center gap-1 border-b border-slate-200 bg-[#F1F5FB] p-2">
        {buttons.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.label}
              type="button"
              onClick={btn.action}
              title={btn.label}
              className={`rounded-lg p-1.5 text-xs transition-colors ${
                btn.active
                  ? "bg-[#0B4FA3] text-white"
                  : "text-slate-700 hover:bg-white"
              }`}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            onClick={() => editor.chain().focus().undo().run()}
            title="Undo"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-white"
          >
            <Undo className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => editor.chain().focus().redo().run()}
            title="Redo"
            className="rounded-lg p-1.5 text-slate-600 hover:bg-white"
          >
            <Redo className="h-4 w-4" />
          </button>
        </div>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}

