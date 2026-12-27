import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";

export const getPetitionCount = createServerFn({ method: "POST" }).handler(async () => {
  const { loadPetitionCount } = await import("./petition.server");
  try {
    return await loadPetitionCount();
  } catch {
    return null;
  }
});

export const petitionCountQuery = () =>
  queryOptions({
    queryKey: ["petition-count"],
    queryFn: () => getPetitionCount(),
    staleTime: 5 * 60_000,
    refetchInterval: 10 * 60_000,
  });
