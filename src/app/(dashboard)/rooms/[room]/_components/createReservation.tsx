"use client";

import { Dialog, toggleDialog } from "@/components/ui/Dialog";
import { RoomModel } from "@/generated/prisma/models";
import createReservation from "@/actions/reservations/create";
import { profilePage, signInPage } from "@/constants";
import { getPhilippineToday, parsePhilippineDateTime } from "@/lib/date";
import clsx from "clsx";
import {
   CalendarDays,
   Clock3,
   FileText,
   LoaderCircle,
   Minus,
   Plus,
   Trash2,
   UsersRound,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SubmitEvent, useActionState, useRef, useState } from "react";
import { toast } from "react-toastify";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { IdNumberInput } from "@/components/ui/IdNumberInput";

export default function CreateReservation({
   room,
   dateParam,
}: {
   room: RoomModel;
   dateParam?: string;
}) {
   const session = useSession();
   const pathname = usePathname();
   const searchParams = useSearchParams();
   const dialogRef = useRef<HTMLDialogElement>(null);

   return (
      <>
         {session.status === "authenticated" ? (
            <button
               onClick={() => toggleDialog(dialogRef, true)}
               className="bg-base-200 text-base-100 flex w-fit items-center gap-1 rounded-md px-6 py-2 font-medium tracking-wide"
            >
               <span>
                  <Plus />
               </span>
               Create Reservation
            </button>
         ) : (
            <Link
               href={signInPage}

               className={clsx(
                  "bg-base-200 text-base-100 flex w-fit items-center gap-1 rounded-md px-6 py-2 font-medium tracking-wide",
                  session.status === "loading" && "pointer-events-none",
               )}
            >
               <span>
                  <Plus />
               </span>
               Create Reservation
            </Link>
         )}

         <Dialog
            key={pathname + searchParams.toString()}
            title="Create Reservation"
            dialogRef={dialogRef}
            onClose={() => toggleDialog(dialogRef, false)}
         >
            <ReservationForm
               room={room}
               dateParam={dateParam}
               closeDialog={() => toggleDialog(dialogRef, false)}
            />
         </Dialog>
      </>
   );
}

function ReservationForm({
   room,
   dateParam,
   closeDialog,
}: {
   room: RoomModel;
   dateParam?: string;
   closeDialog: () => void;
}) {
   const today = getPhilippineToday();
   const selectedDate = dateParam && dateParam >= today ? dateParam : today;
   const router = useRouter();

   const [occupants, setOccupants] = useState<{
      idNumbers: Set<string>;
      visitors: number;
   }>({ idNumbers: new Set([]), visitors: 0 });
   const currentOccupentCount = occupants.idNumbers.size + occupants.visitors;
   const [purpose, setPurpose] = useState("");
   const [state, formAction, isPending] = useActionState(
      async (_previousState: unknown, formData: FormData) => {
         const scheduledDate = String(formData.get("scheduledDate") || "");
         const startTime = String(formData.get("startTime") || "");
         const endTime = String(formData.get("endTime") || "");
         const purpose = String(formData.get("purpose") || "").trim();
         const result = await createReservation(
            room.id,
            scheduledDate,
            startTime,
            endTime,
            purpose,
            [...occupants.idNumbers],
            occupants.visitors,
         );
         toast(result.ok ? result.data.message : result.message, {
            type: result.ok ? "success" : "error",
            position: "bottom-right",
         });
         if (result.ok) {
            closeDialog();
            router.refresh();
         }
         if (
            !result.ok &&
            result.message ===
               "Complete your profile before creating a reservation"
         ) {
            router.push(profilePage);
         }
         return result;
      },
      undefined,
   );
   const [acceptedTermsAndConditions, setAcceptedTermsAndConditions] =
      useState(false);

   const validateClientside = (event: SubmitEvent<HTMLFormElement>) => {
      const date = event.currentTarget.elements.namedItem(
         "scheduledDate",
      ) as HTMLInputElement;
      const startTime = event.currentTarget.elements.namedItem(
         "startTime",
      ) as HTMLInputElement;
      const endTime = event.currentTarget.elements.namedItem(
         "endTime",
      ) as HTMLInputElement;
      const selectedDate = date.value
         ? new Date(`${date.value}T00:00:00`)
         : null;
      const isAvailableDayOfWeek =
         selectedDate !== null && selectedDate.getDay() !== 0;
      const start =
         date.value && startTime.value
            ? parsePhilippineDateTime(date.value, startTime.value)
            : null;
      const end =
         date.value && endTime.value
            ? parsePhilippineDateTime(date.value, endTime.value)
            : null;
      const now = Date.now();
      const isWithinBookingWindow =
         start !== null &&
         end !== null &&
         start.getTime() + 10 * 60 * 1000 > now &&
         end.getTime() > now;
      const validHours =
         startTime.value >= "08:00" &&
         endTime.value <= "18:00" &&
         startTime.value < endTime.value;

      date.setCustomValidity(
         !isAvailableDayOfWeek
            ? "Reservations are available Monday through Saturday"
            : !isWithinBookingWindow
              ? "The reservation time window has already passed"
              : "",
      );
      startTime.setCustomValidity(
         validHours ? "" : "Choose a time between 8:00 AM and 6:00 PM",
      );
      endTime.setCustomValidity(
         validHours ? "" : "Choose a time between 8:00 AM and 6:00 PM",
      );

      if (
         isPending ||
         !acceptedTermsAndConditions ||
         !isAvailableDayOfWeek ||
         !isWithinBookingWindow ||
         !validHours
      )
         event.preventDefault();
   };

   return (
      <form
         action={formAction}
         onSubmit={validateClientside}
         className="flex min-w-75 flex-col"
      >
         <div className="grid max-h-100 gap-5 overflow-y-auto px-4 pt-5 pb-10 sm:px-6">
            <div className="mb-2 space-y-2">
               <p className="text-base-400 text-xl font-bold">
                  {room.room_name}
               </p>
               <p className="text-sm text-gray-600">
                  Capacity: {room.capacity} people
               </p>
            </div>

            <fieldset className="grid gap-3">
               <legend className="mb-1 flex items-center gap-2 text-sm font-bold tracking-wide text-gray-800 uppercase">
                  <CalendarDays className="text-secondary" size={18} />
                  Schedule
               </legend>
               <label
                  className="grid gap-1.5 text-sm font-medium text-gray-700"
                  htmlFor="reservation-date"
               >
                  <p>Date</p>
                  <input
                     id="reservation-date"
                     name="scheduledDate"
                     type="date"
                     min={today}
                     defaultValue={selectedDate}
                     required
                     className="rounded-md border border-gray-300 bg-white px-3 py-2.5 text-base shadow-sm"
                  />
               </label>
               <div className="grid grid-cols-2 gap-3">
                  <label
                     className="grid gap-1.5 text-sm font-medium text-gray-700"
                     htmlFor="start-time"
                  >
                     <p>Start time</p>
                     <input
                        id="start-time"
                        name="startTime"
                        type="time"
                        min="08:00"
                        max="18:00"
                        required
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-base shadow-sm"
                     />
                  </label>
                  <label
                     className="grid gap-1.5 text-sm font-medium text-gray-700"
                     htmlFor="end-time"
                  >
                     <p>End time</p>
                     <input
                        id="end-time"
                        name="endTime"
                        type="time"
                        min="08:00"
                        max="18:00"
                        required
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2.5 text-base shadow-sm"
                     />
                  </label>
               </div>
               <p className="flex items-center gap-1.5 text-xs text-gray-500">
                  <Clock3 size={14} /> Reservations are available Monday to
                  Saturday, 8:00 AM to 6:00 PM.
               </p>
            </fieldset>

            <fieldset className="grid gap-3 border-t border-gray-200 pt-4">
               <legend className="mb-1 flex items-center gap-2 text-sm font-bold tracking-wide text-gray-800 uppercase">
                  <FileText className="text-secondary" size={18} />
                  Reservation details
               </legend>
               <label className="grid gap-1.5 text-sm font-medium text-gray-700">
                  <span className="flex items-center gap-1.5">
                     <UsersRound size={16} /> Occupants:
                     <span
                        className={clsx(
                           occupants.idNumbers.size >= room.capacity &&
                              "text-red-500",
                        )}
                     >
                        {currentOccupentCount}/{room.capacity}{" "}
                        {currentOccupentCount >= room.capacity && "(Full)"}
                     </span>
                  </span>
                  <div className="my-2">
                     <div className="mb-1 flex flex-wrap items-center gap-1">
                        {[...occupants.idNumbers].map((occupant) => (
                           <div
                              key={occupant}
                              className="flex w-fit items-center gap-2 rounded-sm border border-gray-300 bg-white px-2 py-1"
                           >
                              <span>{occupant}</span>
                              <button
                                 type="button"
                                 onClick={() =>
                                    setOccupants((prev) => {
                                       const newSet = new Set(prev.idNumbers);
                                       newSet.delete(occupant);
                                       return {
                                          ...prev,
                                          idNumbers: newSet,
                                       };
                                    })
                                 }
                              >
                                 <Trash2 size={15} className="text-red-500" />
                              </button>
                           </div>
                        ))}
                     </div>
                  </div>
                  <p className="flex items-center gap-1 text-xs font-light">
                     Student ID Number
                  </p>
                  {currentOccupentCount < room.capacity && (
                     <IdNumberInput
                        callback={(input) => {
                           setOccupants((prev) => ({
                              ...prev,
                              idNumbers: new Set(prev.idNumbers).add(input),
                           }));
                        }}
                     />
                  )}
               </label>
               <label
                  className="grid gap-1.5 text-xs font-light text-gray-700"
                  htmlFor="purpose"
               >
                  <p>Guests</p>
                  <div className="flex gap-2">
                     <button
                        type="button"
                        className="w-fit rounded-md border border-gray-300 px-1 py-1 text-base shadow-sm outline-none"
                        onClick={() =>
                           setOccupants((prev) => ({
                              ...prev,
                              visitors: Math.max(0, prev.visitors - 1),
                           }))
                        }
                     >
                        <Minus />
                     </button>
                     <p className="aspect-square w-fit rounded-md border border-gray-300 px-1 py-1 text-center text-base shadow-sm outline-none">
                        {occupants.visitors}
                     </p>
                     <button
                        type="button"
                        className="w-fit rounded-md border border-gray-300 px-1 py-1 text-base shadow-sm outline-none"
                        onClick={() =>
                           setOccupants((prev) => ({
                              ...prev,
                              visitors:
                                 currentOccupentCount < room.capacity
                                    ? prev.visitors + 1
                                    : prev.visitors,
                           }))
                        }
                     >
                        <Plus />
                     </button>
                  </div>
               </label>
               <label
                  className="grid gap-1.5 text-sm font-medium text-gray-700"
                  htmlFor="purpose"
               >
                  <p>Purpose</p>
                  <textarea
                     id="purpose"
                     name="purpose"
                     rows={3}
                     placeholder="What will the room be used for?"
                     required
                     defaultValue={purpose}
                     onChange={(e) => setPurpose(e.target.value)}
                     className="h-24 max-h-24 min-h-24 resize-none rounded-md border border-gray-300 bg-white px-3 py-2.5 text-base shadow-sm outline-none placeholder:text-gray-400"
                  />
               </label>
            </fieldset>
            <details className="rounded-lg border border-gray-200 bg-white">
               <summary className="cursor-pointer px-4 py-3 text-sm font-semibold text-base-300">
                  Read room reservation terms and conditions
               </summary>
               <div className="grid gap-4 border-t border-gray-200 px-4 py-4 text-sm leading-6 text-gray-700">
                  <section>
                     <h3 className="font-semibold text-gray-900">
                        1. Booking &amp; access
                     </h3>
                     <ul className="mt-1 list-disc space-y-1 pl-5">
                        <li>
                           Rooms are for group study and discussion only. Each
                           booking must have at least 2 people and cannot
                           exceed this room&apos;s capacity of {room.capacity}.
                        </li>
                        <li>
                           Bookings must be in 1- to 2-hour blocks. Show your
                           student ID if staff ask.
                        </li>
                        <li>
                           If no one checks in within 10 minutes of the
                           scheduled start, the booking is forfeited and the
                           room is released to walk-ins.
                        </li>
                     </ul>
                  </section>
                  <section>
                     <h3 className="font-semibold text-gray-900">
                        2. Noise &amp; conduct
                     </h3>
                     <ul className="mt-1 list-disc space-y-1 pl-5">
                        <li>
                           Keep voices at library volume. Keep doors closed but
                           unlocked.
                        </li>
                        <li>
                           No strong-smelling food. Drinks must be covered.
                        </li>
                        <li>
                           No sleeping, loud calls, events, or tutoring for
                           payment.
                        </li>
                     </ul>
                  </section>
                  <section>
                     <h3 className="font-semibold text-gray-900">
                        3. Respect the space
                     </h3>
                     <ul className="mt-1 list-disc space-y-1 pl-5">
                        <li>
                           Leave the room as you found it: wipe boards, push
                           chairs in, and take your trash with you.
                        </li>
                        <li>
                           Do not move library furniture or AV equipment.
                        </li>
                        <li>
                           Report damage immediately. You are responsible for
                           anything broken during your booking.
                        </li>
                     </ul>
                  </section>
                  <section>
                     <h3 className="font-semibold text-gray-900">
                        4. Time &amp; technology
                     </h3>
                     <ul className="mt-1 list-disc space-y-1 pl-5">
                        <li>
                           End on time. Overtime means you lose priority for
                           your next booking.
                        </li>
                        <li>
                           Use library Wi-Fi for academic purposes only. No
                           illegal downloads or streaming.
                        </li>
                        <li>Log out of all accounts before you leave.</li>
                     </ul>
                  </section>
                  <section>
                     <h3 className="font-semibold text-gray-900">
                        5. Liability
                     </h3>
                     <ul className="mt-1 list-disc space-y-1 pl-5">
                        <li>
                           The library is not responsible for lost items. Keep
                           your valuables secure.
                        </li>
                        <li>
                           Abuse of the room results in loss of booking
                           privileges for the semester.
                        </li>
                     </ul>
                  </section>
               </div>
            </details>
            {state && !state.ok && (
               <p className="text-sm text-red-700" role="alert">
                  {state.message}
               </p>
            )}
         </div>
         <div className="flex flex-col gap-y-1 border-t border-gray-200 p-2">
            <div className="flex items-start gap-x-2 px-2">
               <input
                  type="checkbox"
                  name="tc"
                  id="tc"
                  checked={acceptedTermsAndConditions}
                  onChange={(e) =>
                     setAcceptedTermsAndConditions(e.target.checked)
                  }
                  className="accent-base-300 mt-1.5"
               />
               <label htmlFor="tc" className="text-justify text-sm">
                  I have read and agree to the room reservation terms and
                  conditions above.
               </label>
            </div>
            <button
               type="submit"
               disabled={isPending || !acceptedTermsAndConditions}
               className={clsx(
                  "bg-base-300 text-base-100 mt-1 flex items-center justify-center gap-2 rounded-md py-3 text-base font-bold shadow-sm transition hover:brightness-110",
                  "disabled:cursor-not-allowed! disabled:opacity-50",
               )}
            >
               {isPending && <LoaderCircle className="animate-spin" />}
               {isPending ? "Creating" : "Create reservation"}
            </button>
         </div>
      </form>
   );
}
