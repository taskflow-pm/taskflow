import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";

export function useProject(slug: string | string[] | undefined) {
    const { data, error, isLoading, mutate } = useSWR(
        slug ? `/api/projects/${slug}` : null,
        fetcher,
        { revalidateOnFocus: false }
    );

    return {
        project: data ?? null,
        isLoading,
        isError: !!error,
        mutate,
    };
}
