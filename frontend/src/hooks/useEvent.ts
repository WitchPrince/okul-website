import { useEffect, useState } from "react";
import { getEventById } from "../api/event-service";
import { getErrorMessage } from "../api/client";
import { useEvents } from "../context/EventsContext";
import type { CampusEvent } from "../types/campus-event";

export function useEvent(id: string | undefined) {
  const [event, setEvent] = useState<CampusEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const { revision } = useEvents();

  useEffect(() => {
    const controller = new AbortController();
    setEvent(null);
    setError("");
    setLoading(true);
    if (!id) {
      setError("Kayıt bulunamadı.");
      setLoading(false);
      return;
    }
    getEventById(id, controller.signal).then((result) => {
      if (!controller.signal.aborted) setEvent(result);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(getErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [id, revision]);

  return { event, loading, error };
}
