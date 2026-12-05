import { roomsPage } from "@/constants";
import getRoom from "@/data-access-layer/room/room";
import { ArrowLeft, Clock3, MapPin, UsersRound } from "lucide-react";
import Image from "next/image";
import { redirect } from "next/navigation";
import AdminControls from "./_components/adminControls";
import Link from "next/link";
import { Suspense } from "react";
import DatePicker from "./_components/datePicker";
import CreateReservation from "./_components/createReservation";
import getRoomReservations, {
   getOngoingRoomReservations,
} from "@/data-access-layer/room/reservations";
import { addDays, format, isValid, parseISO } from "date-fns";
import { formatPhilippineTime, getPhilippineToday } from "@/lib/date";
import { RoomModel } from "@/generated/prisma/models";

export default async function RoomPage({
   params,
   searchParams,
}: {
   params: Promise<{ room: string }>;
   searchParams: Promise<{ date?: string }>;
}) {
   return (
      <Suspense fallback={<RoomPageFallback />}>
         <Suspended params={params} searchParams={searchParams} />
      </Suspense>
   );
}

function RoomPageFallback() {
   return (
      <div className="animate-pulse" aria-busy="true">
         <div className="relative min-h-60 bg-gray-200">
            <div className="absolute inset-x-4 bottom-4 grid gap-2">
               <div className="h-7 w-48 rounded bg-gray-300" />
               <div className="h-4 w-32 rounded bg-gray-300" />
               <div className="h-4 w-20 rounded bg-gray-300" />
            </div>
         </div>
         <div className="flex gap-2 overflow-hidden p-4">
            {["one", "two", "three", "four", "five"].map((item) => (
               <div
                  key={item}
                  className="h-24 min-w-20 rounded-lg bg-gray-200"
               />
            ))}
         </div>
         <div className="mt-5 px-3">
            <div className="h-10 w-48 rounded-md bg-gray-200" />
         </div>
         <ReservationsFallback />
      </div>
   );
}

async function Suspended({
   params,
   searchParams,
}: {
   params: Promise<{ room: string }>;
   searchParams: Promise<{ date?: string }>;
}) {
   const { date } = await searchParams;
   const { room: roomName } = await params;
   const room = await getRoom(decodeURIComponent(roomName));
   if (!room) redirect(roomsPage);

   const today = parseISO(getPhilippineToday());
   const fallbackDate = today.getDay() === 0 ? addDays(today, 1) : today;
   const requestedDate = date ? parseISO(date) : fallbackDate;
   const normalizedDate =
      isValid(requestedDate) && requestedDate.getDay() !== 0
         ? requestedDate
         : fallbackDate;
   const selectedDate = format(normalizedDate, "yyyy-MM-dd");

   return (
      <>
         {/* Header */}
         <div className="relative z-0 min-h-60 bg-gray-800 shadow-md">
            {room.image_url && (
               <Image
                  src={room.image_url}
                  alt=""
                  width={1000}
                  height={1000}
                  loading="lazy"
                  className="absolute inset-0 -z-10 size-full object-cover brightness-50"
               />
            )}
            <AdminControls room={room} />
            <Link
               href={roomsPage}
               className="text-base-100 absolute top-3 left-3 z-100"
            >
               <ArrowLeft />
            </Link>
            <div className="text-base-100 absolute inset-0 z-10 flex flex-col justify-end p-4">
               <p className="text-xl font-bold sm:text-2xl">{room.room_name}</p>
               <p className="flex items-center gap-1">
                  <MapPin size={15} />
                  {room.location}
               </p>
               <p className="flex items-center gap-1">
                  <UsersRound size={15} />
                  {room.capacity}
               </p>
            </div>
         </div>

         <DatePicker dateParam={selectedDate} />
         <Suspense>
            <OngoingReservations roomId={room.id} />
         </Suspense>
         <div className="mt-5 p-3">
            <CreateReservation room={room} dateParam={selectedDate} />
         </div>

         <Suspense fallback={<ReservationsFallback />}>
            <Reservations room={room} selectedDate={selectedDate} />
         </Suspense>
      </>
   );
}

async function OngoingReservations({ roomId }: { roomId: string }) {
   const reservations = await getOngoingRoomReservations(roomId);
   if (reservations.length === 0) return null;

   return (
      <section className="p-3 pb-0">
         <ReservationGroup
            title="Ongoing"
            date={getPhilippineToday()}
            reservations={reservations}
         />
      </section>
   );
}

// function OngoingReservationsFallback() {
//    return (
//       <section className="animate-pulse p-3 pb-0" aria-busy="true">
//          <div className="mb-3 h-6 w-24 rounded bg-gray-200" />
//          <div className="h-24 rounded-lg bg-gray-200" />
//       </section>
//    );
// }

function ReservationsFallback() {
   return (
      <section className="animate-pulse p-3 pb-25" aria-busy="true">
         <div className="mb-3 flex items-baseline justify-between gap-3">
            <div className="h-6 w-32 rounded bg-gray-200" />
            <div className="h-4 w-24 rounded bg-gray-200" />
         </div>
         <div className="grid gap-3">
            {["first", "second"].map((item) => (
               <div
                  key={item}
                  className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm"
               >
                  <div className="flex items-center justify-between gap-3">
                     <div className="h-5 w-36 rounded bg-gray-200" />
                     <div className="h-4 w-16 rounded bg-gray-200" />
                  </div>
                  <div className="mt-3 h-4 w-40 rounded bg-gray-200" />
                  <div className="mt-3 h-4 w-3/4 rounded bg-gray-200" />
               </div>
            ))}
         </div>
      </section>
   );
}

async function Reservations({
   selectedDate,
   room,
}: {
   selectedDate: string;
   room: RoomModel;
}) {
   const reservations = await getRoomReservations(room.id, selectedDate);
   const now = new Date();

   const upcoming = reservations.filter(
      (reservation) => reservation.startTime > now,
   );

   return (
      <section className="p-3 pb-25">
         {upcoming.length === 0 ? (
            <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-gray-500">
               No upcoming reservations for this day.
            </p>
         ) : (
            <div className="grid gap-6">
               <ReservationGroup
                  title="Reservations"
                  date={selectedDate}
                  reservations={upcoming}
               />
            </div>
         )}
      </section>
   );
}

function ReservationGroup({
   title,
   date,
   reservations,
}: {
   title: string;
   date: string;
   reservations: Awaited<ReturnType<typeof getRoomReservations>>;
}) {
   return (
      <div>
         <div className="mb-3 flex items-center justify-between">
            <h3 className="text-lg font-semibold">{title}</h3>
            <span className="text-sm text-gray-500">
               {format(parseISO(date), "EEE, MMM d")}
            </span>
         </div>
         <div className="grid gap-3">
            {reservations.map((reservation) => (
               <article
                  key={reservation.id}
                  className={`rounded-lg border p-4 ${
                     reservation.user.role === "ADMIN" ||
                     reservation.user.role === "STAFF"
                        ? "border-red-200 bg-red-50"
                        : "border-gray-200 bg-white"
                  }`}
               >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                     <div className="flex flex-wrap items-center gap-2">
                        <p className="flex items-center gap-2 font-semibold text-gray-900">
                           <Clock3 className="text-secondary" size={18} />
                           {formatPhilippineTime(reservation.startTime)} -{" "}
                           {formatPhilippineTime(reservation.endTime)}
                        </p>
                        {title === "Ongoing" && (
                           <span
                              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                                 reservation.checkedInAt
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-yellow-100 text-yellow-700"
                              }`}
                           >
                              {reservation.checkedInAt ? "Ongoing" : "Pending"}
                           </span>
                        )}
                     </div>
                     <p className="flex items-center gap-1.5 text-sm text-gray-600">
                        <UsersRound size={16} />
                        {reservation.occupants.length}{" "}
                        {reservation.occupants.length === 1
                           ? "person"
                           : "people"}
                     </p>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">
                     Reserved by{" "}
                     {reservation.user.name?.trim() || "Unnamed user"}
                  </p>
                  <p className="mt-2 leading-6 text-gray-700">
                     {reservation.purpose}
                  </p>
               </article>
            ))}
         </div>
      </div>
   );
}
