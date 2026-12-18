import { createServerFn } from "@tanstack/react-start";
import { archivedFigure } from "./explainer-archive.server";

export const getArchivedFigure = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => {
    if (typeof d?.id !== "string" || !/^[a-z0-9-]{3,120}$/.test(d.id))
      throw new Error("Invalid id");
    return { id: d.id };
  })
  .handler(async ({ data }) => archivedFigure(data.id));
