import prisma from "@/lib/prisma";
import { cacheLife, cacheTag, updateTag } from "next/cache";

export default async function getRoom(roomName: string) {
   "use cache";
   cacheLife("days");
   cacheTag(`room:${roomName}`);

   return await prisma.room.findUnique({ where: { room_name: roomName } });
}

export function updateRoomCache(roomName: string) {
   updateTag(`room:${roomName}`);
}
