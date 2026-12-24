import React from "react";
import { EmojiPicker } from "frimousse";

/**
 * Todos os emojis (frimousse, com nomes e busca em português). Os dados do
 * emojibase ficam no próprio site (public/emojibase/pt), sem depender de CDN.
 * Carregado sob demanda pelo MoodPicker.
 */
export default function EmojiGrid({ onPick }) {
  return (
    <EmojiPicker.Root locale="pt" emojibaseUrl="/emojibase" columns={8} onEmojiSelect={(e) => onPick(e.emoji, e.label)} className="isolate flex h-64 w-full flex-col">
      <EmojiPicker.Search placeholder="Buscar emoji (ex.: raiva, coração)" className="z-10 mb-1 h-8 w-full rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      <EmojiPicker.Viewport className="relative flex-1 outline-none">
        <EmojiPicker.Loading className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Carregando emojis…</EmojiPicker.Loading>
        <EmojiPicker.Empty className="absolute inset-0 grid place-items-center text-xs text-muted-foreground">Nenhum emoji encontrado.</EmojiPicker.Empty>
        <EmojiPicker.List
          className="select-none pb-1"
          components={{
            CategoryHeader: ({ category, ...props }) => (
              <div className="bg-popover px-1 pb-1 pt-2 text-[0.625rem] font-semibold uppercase tracking-wide text-muted-foreground" {...props}>
                {category.label}
              </div>
            ),
            Row: ({ children, ...props }) => (
              <div className="scroll-my-1 px-0.5" {...props}>
                {children}
              </div>
            ),
            Emoji: ({ emoji, ...props }) => (
              <button type="button" className="grid size-8 place-items-center rounded-md text-lg data-[active]:bg-muted" {...props}>
                {emoji.emoji}
              </button>
            ),
          }}
        />
      </EmojiPicker.Viewport>
    </EmojiPicker.Root>
  );
}
