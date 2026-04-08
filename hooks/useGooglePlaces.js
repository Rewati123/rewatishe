import { useState, useCallback, useRef } from "react";
import { debounce } from "@/lib/utils/google-places-utils";

/**
 * Custom hook for Google Places API integration
 */
export function useGooglePlaces() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const abortControllerRef = useRef(null);

  /**
   * Fetch autocomplete suggestions
   */
  const fetchAutocompleteSuggestions = useCallback(
    async (input, locationBias = null) => {
      if (!input || input.length < 3) {
        return [];
      }

      // Cancel previous request
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      abortControllerRef.current = new AbortController();

      try {
        setLoading(true);
        setError(null);

        const response = await fetch("/api/places", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            type: "autocomplete",
            input,
            locationBias,
          }),
          signal: abortControllerRef.current.signal,
        });
        if (!response.ok) {
          // attempt to read error details from the API route
          const details = await response.json().catch(() => null);
          const message =
            details?.error ||
            details?.message ||
            response.statusText ||
            "Failed to fetch suggestions";
          console.warn("Autocomplete API returned error", {
            status: response.status,
            message,
            details,
          });
          // set a friendly error for UI debugging but don't throw — return empty suggestions
          setError(message);
          return [];
        }

        const data = await response.json();
        // prefer `predictions` or `suggestions` depending on proxied shape
        return data.suggestions || data.predictions || [];
      } catch (err) {
        if (err.name === "AbortError") {
          return [];
        }
        setError(err.message);
        console.error("Autocomplete error:", err);
        return [];
      } finally {
        setLoading(false);
      }
    },
    []
  );

  /**
   * Fetch place details by place ID
   */
  const fetchPlaceDetails = useCallback(async (placeId) => {
    if (!placeId) {
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch(
        `/api/places?type=details&placeId=${placeId}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        const details = await response.json().catch(() => null);
        const message =
          details?.error ||
          details?.message ||
          response.statusText ||
          "Failed to fetch place details";
        setError(message);
        console.warn("Place details API returned error", {
          status: response.status,
          message,
          details,
        });
        return null;
      }

      const data = await response.json();
      return data;
    } catch (err) {
      setError(err.message);
      console.error("Place details error:", err);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Search by postal code
   */
  const searchByPostalCode = useCallback(async (postalCode) => {
    if (!postalCode || postalCode.length < 3) {
      return null;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await fetch("/api/places", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "searchText",
          textQuery: postalCode,
        }),
      });

      if (!response.ok) {
        const details = await response.json().catch(() => null);
        const message =
          details?.error ||
          details?.message ||
          response.statusText ||
          "Postal code search failed";
        console.warn("Postal code search returned non-OK", {
          status: response.status,
          message,
          details,
        });
        setError(message);
        return null;
      }

      const data = await response.json();
      return data.places?.[0] || null;
    } catch (err) {
      // Silently fail - postal code lookup is optional
      console.warn("Postal code search error (non-critical):", err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Debounced autocomplete
   */
  const debouncedAutocomplete = useCallback(
    debounce((input, locationBias, callback) => {
      fetchAutocompleteSuggestions(input, locationBias).then(callback);
    }, 300),
    [fetchAutocompleteSuggestions]
  );

  /**
   * Debounced postal code search
   */
  const debouncedPostalCodeSearch = useCallback(
    debounce((postalCode, callback) => {
      searchByPostalCode(postalCode).then(callback);
    }, 500),
    [searchByPostalCode]
  );

  return {
    loading,
    error,
    fetchAutocompleteSuggestions,
    fetchPlaceDetails,
    searchByPostalCode,
    debouncedAutocomplete,
    debouncedPostalCodeSearch,
  };
}
