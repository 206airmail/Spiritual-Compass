import { useEffect, useCallback, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { invokeSerial } from "./ipc";
import { LibraryView } from "./components/Library/LibraryView";
import { ReaderView } from "./components/Reader/ReaderView";
import type { BookWithProgress } from "./types";

// Remember which book was last opened so the library can offer a
// "Continue reading" card. Persisted via the settings KV.
function rememberLastRead(book: BookWithProgress) {
  invokeSerial("set_setting", { key: "lastBookId", value: String(book.id) }).catch(() => {});
}

export default function App() {
  const [openBook, setOpenBook] = useState<BookWithProgress | null>(null);
  // When set, the reader opens at this chapter instead of the saved position.
  const [initialChapter, setInitialChapter] = useState<number | null>(null);
  // Lifted books state — persists across unmount/remount when navigating to/from reader.
  const [books, setBooks] = useState<BookWithProgress[]>([]);

  const loadBooks = useCallback(async () => {
    try {
      const rows: BookWithProgress[] = await invoke("list_books", { category: undefined, search: null });
      setBooks(rows);
    } catch (e) {
      console.error("failed to list books", e);
    }
  }, []);

  // Load books once on first mount.
  useEffect(() => { void loadBooks(); }, [loadBooks]);

  return openBook ? (
    <ReaderView
      book={openBook}
      initialChapter={initialChapter}
      onBack={() => { loadBooks(); setOpenBook(null); setInitialChapter(null); }}
    />
  ) : (
    <LibraryView
      books={books}
      onBookChanged={loadBooks}
      onOpenBook={(b) => { setInitialChapter(null); setOpenBook(b); rememberLastRead(b); }}
      onOpenAt={(b, ch) => { setInitialChapter(ch); setOpenBook(b); rememberLastRead(b); }}
    />
  );
}
