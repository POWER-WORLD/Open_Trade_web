const MARKETPLACE_API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.VITE_API_BASE_URL ||
  ""
).replace(/\/+$/, "");

if (!MARKETPLACE_API_BASE_URL) {
  throw new Error("Marketplace API base URL is not configured.");
}

type ApiEnvelope<TData> = {
  success: boolean;
  message: string;
  data: TData | null;
  error: unknown;
};

export async function fetchMarketplaceCollection<TItem>(path: string): Promise<TItem[]> {
  try {
    const response = await fetch(`${MARKETPLACE_API_BASE_URL}${path}`, {
      next: { revalidate: 60 },
    });

    const payload = (await response.json()) as ApiEnvelope<{
      items?: TItem[];
    }>;

    if (!response.ok || !payload.success) {
      throw new Error(payload.message || `Marketplace request failed (${response.status})`);
    }

    return Array.isArray(payload.data?.items) ? payload.data.items : [];
  } catch (error) {
    console.error("Failed to fetch marketplace collection", { path, error });
    return [];
  }
}

export async function fetchMarketplaceSingle<TItem>(path: string, key: string): Promise<TItem | undefined> {
  try {
    const response = await fetch(`${MARKETPLACE_API_BASE_URL}${path}`, {
      next: { revalidate: 60 },
    });

    const payload = (await response.json()) as ApiEnvelope<Record<string, TItem>>;

    if (!response.ok || !payload.success) {
      if (response.status === 404) {
        return undefined;
      }

      throw new Error(payload.message || `Marketplace request failed (${response.status})`);
    }

    const item = payload.data?.[key];
    return item;
  } catch (error) {
    console.error("Failed to fetch marketplace item", { path, key, error });
    return undefined;
  }
}
