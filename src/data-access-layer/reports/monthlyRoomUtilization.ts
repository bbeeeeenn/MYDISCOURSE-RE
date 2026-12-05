import "server-only";
import prisma from "@/lib/prisma";

export type RoomUtilization = {
   roomId: string;
   roomName: string;
   timeIns: number;
   participants: number;
   visitors: number;
   participantsByCollege: Record<string, number>;
};

export type MonthlyRoomUtilizationReport = {
   rooms: RoomUtilization[];
   colleges: string[];
   totalTimeIns: number;
   totalParticipants: number;
   totalVisitors: number;
};

const unknownCollege = "Unknown college";

export async function getMonthlyRoomUtilization(
   year: number,
   month: number,
): Promise<MonthlyRoomUtilizationReport> {
   const monthStart = new Date(Date.UTC(year, month - 1, 1, -8));
   const monthEnd = new Date(Date.UTC(year, month, 1, -8));

   const rooms = await prisma.room.findMany({
      orderBy: { room_name: "asc" },
      select: {
         id: true,
         room_name: true,
         reservations: {
            where: {
               checkedInAt: { gte: monthStart, lt: monthEnd },
            },
            select: { occupants: true, visitors: true },
         },
      },
   });

   const occupantIds = Array.from(
      new Set(
         rooms.flatMap((room) =>
            room.reservations.flatMap((reservation) => reservation.occupants),
         ),
      ),
   );
   const studentRecords =
      occupantIds.length > 0
         ? await prisma.studentRecord.findMany({
              where: { id_number: { in: occupantIds } },
              select: { id_number: true, college: true },
           })
         : [];
   const collegeByOccupantId = new Map(
      studentRecords.map((record) => [
         record.id_number,
         record.college.trim() || unknownCollege,
      ]),
   );

   const roomUsage = rooms.map((room) => {
      const participantsByCollege = new Map<string, number>();
      let participants = 0;
      let visitors = 0;

      for (const reservation of room.reservations) {
         for (const occupantId of reservation.occupants) {
            const college =
               collegeByOccupantId.get(occupantId) ?? unknownCollege;
            participantsByCollege.set(
               college,
               (participantsByCollege.get(college) ?? 0) + 1,
            );
            participants += 1;
         }
         visitors += reservation.visitors;
         participants += reservation.visitors;
      }

      return {
         roomId: room.id,
         roomName: room.room_name,
         timeIns: room.reservations.length,
         participants,
         visitors,
         participantsByCollege: Object.fromEntries(participantsByCollege),
      };
   });

   const colleges = Array.from(
      new Set(
         roomUsage.flatMap((room) => Object.keys(room.participantsByCollege)),
      ),
   ).sort((first, second) => first.localeCompare(second));
   const totalTimeIns = roomUsage.reduce(
      (total, room) => total + room.timeIns,
      0,
   );
   const totalParticipants = roomUsage.reduce(
      (total, room) => total + room.participants,
      0,
   );
   const totalVisitors = roomUsage.reduce(
      (total, room) => total + room.visitors,
      0,
   );

   return {
      rooms: roomUsage,
      colleges,
      totalTimeIns,
      totalParticipants,
      totalVisitors,
   };
}
