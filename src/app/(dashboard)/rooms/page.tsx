import { roomsPage } from "@/constants";
import { MapPin, UsersRound } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import CreateButton from "./_components/CreateButton";
import getRooms from "@/data-access-layer/room/rooms";

async function Suspended() {
   const rooms = await getRooms();

   return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
         {rooms.map((room) => (
            <Link
               key={room.id}
               href={roomsPage + `/${room.room_name}`}
               className="flex h-45 overflow-hidden rounded-md border border-gray-300 bg-gray-100 shadow transition-shadow hover:shadow-lg"
            >
               {room.image_url && (
                  <div className="w-[30%]">
                     <Image
                        src={room.image_url}
                        alt=""
                        width={300}
                        height={300}
                        className="size-full object-cover"
                     />
                  </div>
               )}
               <div className="space-y-1 px-3 py-2">
                  <p className="text-base-300 text-lg font-semibold">
                     {room.room_name}
                  </p>
                  <p className="flex items-center gap-1 text-sm">
                     <span>
                        <MapPin size={17} />
                     </span>
                     {room.location}
                  </p>
                  <p className="flex items-center gap-1 text-sm">
                     <span>
                        <UsersRound size={17} />
                     </span>
                     Capacity - {room.capacity}
                  </p>
               </div>
            </Link>
         ))}
      </div>
   );
}

function RoomsFallback() {
   return (
      <div
         className="animate-pulse"
         aria-busy="true"
         aria-label="Loading rooms"
      >
         <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
               <div
                  key={index}
                  className="flex h-45 overflow-hidden rounded-md border border-gray-300 bg-gray-100 shadow"
               >
                  <div className="w-[30%] shrink-0 bg-gray-200" />
                  <div className="flex-1 space-y-3 px-3 py-3">
                     <div className="h-5 w-3/4 rounded bg-gray-200" />
                     <div className="h-4 w-2/3 rounded bg-gray-200" />
                     <div className="h-4 w-1/2 rounded bg-gray-200" />
                  </div>
               </div>
            ))}
         </div>
      </div>
   );
}

export default function RoomsPage() {
   return (
      <div className="p-4">
         <Suspense>
            <CreateButton />
         </Suspense>
         <Suspense fallback={<RoomsFallback />}>
            <Suspended />
         </Suspense>
      </div>
   );
}
