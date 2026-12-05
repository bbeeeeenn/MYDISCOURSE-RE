import { RoomSelect } from "@/generated/prisma/models";
import prisma from "@/lib/prisma";
import { cacheTag } from "next/cache";

export default async function getRooms(select?: RoomSelect) {
   "use cache: remote";
   cacheTag("rooms");
   return await prisma.room.findMany({ orderBy: { createdAt: "asc" }, select });
}
