"use server";

import {
   myReservationsPage,
   reservationsPage,
   roomsPage,
} from "@/constants";
import { auth } from "@/lib/auth";
import { getPhilippineDateTimeInputs, parsePhilippineDateTime } from "@/lib/date";
import prisma from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export default async function extendReservation(
   reservationId: string,
   newEndTime: string,
): ActionResult<{ message: string }> {
   const session = await auth();
   if (
      !session?.user ||
      (session.user.role !== "ADMIN" && session.user.role !== "STAFF")
   ) {
      return { ok: false, error: "AUTH", message: "Not authorized" };
   }

   const id = reservationId.trim();
   if (!id || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(newEndTime)) {
      return {
         ok: false,
         error: "VALIDATION",
         message: "Choose a valid new end time",
      };
   }

   try {
      const reservation = await prisma.reservation.findUnique({
         where: { id },
         select: {
            roomId: true,
            startTime: true,
            endTime: true,
            checkedInAt: true,
            checkedOutAt: true,
         },
      });

      if (!reservation) {
         return {
            ok: false,
            error: "NOT_FOUND",
            message: "Reservation not found",
         };
      }

      if (!reservation.checkedInAt || reservation.checkedOutAt) {
         return {
            ok: false,
            error: "VALIDATION",
            message: "Only a checked-in reservation can be extended",
         };
      }

      const reservationDate = getPhilippineDateTimeInputs(
         reservation.startTime,
      ).date;
      const requestedEnd = parsePhilippineDateTime(
         reservationDate,
         newEndTime,
      );
      const closingTime = parsePhilippineDateTime(reservationDate, "18:00");
      const now = new Date();

      if (
         requestedEnd <= reservation.endTime ||
         requestedEnd <= now ||
         requestedEnd > closingTime
      ) {
         return {
            ok: false,
            error: "VALIDATION",
            message:
               "The new end time must be later than the current end and now, and no later than 6:00 PM",
         };
      }

      const extensionStartsAt = new Date(
         Math.max(reservation.endTime.getTime(), now.getTime()),
      );
      const overlap = await prisma.reservation.findFirst({
         where: {
            roomId: reservation.roomId,
            id: { not: id },
            startTime: { lt: requestedEnd },
            OR: [
               {
                  checkedOutAt: null,
                  endTime: { gt: extensionStartsAt },
               },
               {
                  checkedOutAt: { gt: extensionStartsAt },
               },
            ],
         },
         select: { id: true },
      });

      if (overlap) {
         return {
            ok: false,
            error: "CONFLICT",
            message: "The room has another reservation during that extension",
         };
      }

      const updated = await prisma.reservation.updateMany({
         where: {
            id,
            roomId: reservation.roomId,
            endTime: reservation.endTime,
            checkedInAt: { not: null },
            checkedOutAt: null,
         },
         data: { endTime: requestedEnd },
      });

      if (updated.count !== 1) {
         return {
            ok: false,
            error: "CONFLICT",
            message: "The reservation changed. Refresh and try again.",
         };
      }

      revalidatePath(reservationsPage);
      revalidatePath(roomsPage);
      revalidatePath(myReservationsPage);
      revalidatePath(`${reservationsPage}/${id}`);

      return {
         ok: true,
         data: { message: "Reservation end time extended successfully" },
      };
   } catch (error) {
      console.error(error);
      return {
         ok: false,
         error: "DATABASE",
         message: "Unable to extend reservation",
      };
   }
}
