import useSWR from "swr";
import { fetcher } from "@/lib/fetcher";

export function useProjects() {
    const { data, error, isLoading, mutate } = useSWR("/api/projects", fetcher, {
        revalidateOnFocus: false,
    });

    return {
        projects: Array.isArray(data) ? data : [],
        isLoading,
        isError: !!error,
        mutate,
    };
}
