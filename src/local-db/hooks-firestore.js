// Substituto local de "react-firebase-hooks/firestore".

import { useEffect, useRef, useState } from "react";
import { onSnapshot, getDocs, getDoc, targetKey } from "./firestore";

function useLatest(value) {
  const ref = useRef(value);
  ref.current = value;
  return ref;
}

function useSnapshot(target, live) {
  const key = targetKey(target);
  const targetRef = useLatest(target);
  const [state, setState] = useState({ key: null, snapshot: undefined, error: undefined });

  useEffect(() => {
    const current = targetRef.current;
    if (!current) {
      setState({ key, snapshot: undefined, error: undefined });
      return undefined;
    }
    if (live) {
      return onSnapshot(
        current,
        (snapshot) => setState({ key, snapshot, error: undefined }),
        (error) => setState({ key, snapshot: undefined, error })
      );
    }
    let active = true;
    const run = current.type === "document" ? getDoc : getDocs;
    run(current)
      .then((snapshot) => active && setState({ key, snapshot, error: undefined }))
      .catch((error) => active && setState({ key, snapshot: undefined, error }));
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, live]);

  const loading = !!target && state.key !== key;
  return [loading ? undefined : state.snapshot, loading, loading ? undefined : state.error];
}

function withId(snap, idField = "id") {
  const data = snap.data();
  return data === undefined ? undefined : { ...data, [idField]: snap.id };
}

function useDataFrom(snapshot, mapper) {
  const cache = useRef({ snapshot: undefined, value: undefined });
  if (cache.current.snapshot !== snapshot) {
    cache.current = { snapshot, value: snapshot ? mapper(snapshot) : undefined };
  }
  return cache.current.value;
}

export function useCollection(query) {
  return useSnapshot(query, true);
}
export function useCollectionOnce(query) {
  return useSnapshot(query, false);
}
export function useDocument(ref) {
  return useSnapshot(ref, true);
}
export function useDocumentOnce(ref) {
  return useSnapshot(ref, false);
}

export function useCollectionData(query, options = {}) {
  const [snapshot, loading, error] = useSnapshot(query, true);
  const values = useDataFrom(snapshot, (s) => s.docs.map((d) => withId(d, options.idField)));
  return [values ?? (loading ? options.initialValue : values), loading, error, snapshot];
}

export function useCollectionDataOnce(query, options = {}) {
  const [snapshot, loading, error] = useSnapshot(query, false);
  const values = useDataFrom(snapshot, (s) => s.docs.map((d) => withId(d, options.idField)));
  return [values, loading, error, snapshot];
}

export function useDocumentData(ref, options = {}) {
  const [snapshot, loading, error] = useSnapshot(ref, true);
  const value = useDataFrom(snapshot, (s) => withId(s, options.idField));
  return [value, loading, error, snapshot];
}

export function useDocumentDataOnce(ref, options = {}) {
  const [snapshot, loading, error] = useSnapshot(ref, false);
  const value = useDataFrom(snapshot, (s) => withId(s, options.idField));
  return [value, loading, error, snapshot];
}
