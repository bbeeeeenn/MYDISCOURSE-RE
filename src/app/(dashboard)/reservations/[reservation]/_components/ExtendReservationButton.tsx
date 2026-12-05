"use client";

import extendReservation from "@/actions/reservations/extend";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import { toast } from "react-toastify";

export default function ExtendReservationButton({
   reservationId,
   minimumEndTime,
}: {
   reservationId: string;
   minimumEndTime: string;
}) {
   const router = useRouter();
   const [state, formAction, isPending] = useActionState(
      async (_previousState: unknown, formData: FormData) => {
         const newEndTime = String(formData.get("endTime") ?? "");
         const result = await extendReservation(reservationId, newEndTime);
         toast(result.ok ? result.data.message : result.message, {
            type: result.ok ? "success" : "error",
            position: "bottom-right",
         });

         if (result.ok) router.refresh();
         return result;
      },
      undefined,
   );

   return (
      <form
         action={formAction}
         className="grid gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4"
      >
         <div>
            <p className="font-semibold text-gray-900">
               Extend checked-in reservation
            </p>
            <p className="mt-1 text-sm leading-5 text-gray-600">
               Choose a later end time. Extensions are allowed until 6:00 PM
               when the room has no conflicting reservation.
            </p>
         </div>
         <label className="grid gap-1 text-sm font-medium text-gray-700">
            New end time
            <input
               type="time"
               name="endTime"
               min={minimumEndTime}
               max="18:00"
               step={60}
               required
               className="h-10 rounded-md border border-gray-300 bg-white px-3 font-normal"
            />
         </label>
         {state && !state.ok && (
            <p className="text-sm text-red-700" role="alert">
               {state.message}
            </p>
         )}
         <button
            type="submit"
            disabled={isPending}
            className="rounded-md bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-500 disabled:cursor-not-allowed disabled:opacity-60"
         >
            {isPending ? "Extending..." : "Extend reservation"}
         </button>
      </form>
   );
}
