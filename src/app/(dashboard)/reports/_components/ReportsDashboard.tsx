"use client";

import { reportsPage } from "@/constants";
import type { MonthlyRoomUtilizationReport } from "@/data-access-layer/reports/monthlyRoomUtilization";
import {
   Building2,
   CalendarDays,
   FileText,
   UsersRound,
} from "lucide-react";
import { useState } from "react";

export default function ReportsDashboard({
   month,
   report,
}: {
   month: string;
   report?: MonthlyRoomUtilizationReport;
}) {
   const [isSelected, setIsSelected] = useState(Boolean(report));
   const [showReport, setShowReport] = useState(Boolean(report));

   const monthLabel = new Intl.DateTimeFormat("en-PH", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
   }).format(new Date(`${month}-01T00:00:00Z`));

   return (
      <div className="min-h-[calc(100vh-3.5rem)] bg-gray-50 p-4 pb-12 sm:p-8">
         <div className="mx-auto max-w-6xl">
            <header>
               <p className="text-base-300 text-sm font-semibold tracking-wide uppercase">
                  Insights
               </p>
               <h1 className="text-base-400 mt-1 text-3xl font-bold">
                  Reports
               </h1>
               <p className="mt-2 max-w-2xl text-gray-600">
                  Review how rooms are being used over time.
               </p>
            </header>

            <main className="mt-8">
               <section aria-labelledby="report-picker-title">
                  <div className="mb-4">
                     <h2
                        id="report-picker-title"
                        className="text-xl font-semibold text-gray-900"
                     >
                        Available reports
                     </h2>
                  </div>

                  <button
                     type="button"
                     aria-pressed={isSelected}
                     onClick={() => {
                        setIsSelected(true);
                        setShowReport(false);
                     }}
                     className={`group hover:border-base-200 flex w-full flex-col gap-4 rounded-xl border bg-white p-5 text-left shadow-sm transition sm:flex-row sm:items-center ${
                        isSelected
                           ? "border-base-300 ring-base-200/50 ring-2"
                           : "border-gray-200"
                     }`}
                  >
                     <span className="text-base-300 flex size-12 shrink-0 items-center justify-center rounded-lg bg-green-50">
                        <UsersRound size={24} />
                     </span>
                     <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2">
                           <span className="font-semibold text-gray-900">
                              Monthly participant counts
                           </span>
                           <span className="rounded-full bg-green-50 px-2.5 py-0.5 text-xs font-medium text-green-800">
                              Room usage
                           </span>
                        </span>
                        <span className="mt-1 block text-sm text-gray-600">
                           View time-ins and participant counts by college for
                           each room and month.
                        </span>
                     </span>
                     <span
                        className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${
                           isSelected
                              ? "border-base-300 bg-base-300"
                              : "border-gray-300 bg-white"
                        }`}
                        aria-hidden="true"
                     >
                        {isSelected && (
                           <span className="size-2 rounded-full bg-white" />
                        )}
                     </span>
                  </button>

                  <div className="mt-4 flex flex-wrap items-center gap-3">
                     <form action={reportsPage} method="get">
                        <input
                           type="hidden"
                           name="report"
                           value="monthly-room-utilization"
                        />
                        <input type="hidden" name="month" value={month} />
                        <button
                           type="submit"
                           disabled={!isSelected}
                           className="bg-base-300 rounded-md px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:bg-gray-300 disabled:text-gray-500 disabled:shadow-none"
                        >
                           View report
                        </button>
                     </form>
                     {!isSelected && (
                        <p className="text-sm text-gray-500">
                           Select a report to continue.
                        </p>
                     )}
                  </div>
               </section>

               {showReport && report && (
                  <section
                     aria-labelledby="monthly-report-title"
                     className="mt-10"
                  >
                     <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
                        <div>
                           <div className="flex items-center gap-2 text-sm text-gray-500">
                              <FileText size={16} />
                              Room usage
                           </div>
                           <h2
                              id="monthly-report-title"
                              className="mt-1 text-2xl font-bold text-gray-900"
                           >
                              Monthly participant counts
                           </h2>
                        </div>
                        <form
                           action={reportsPage}
                           method="get"
                           className="flex flex-wrap items-end gap-2 rounded-lg border border-gray-200 bg-white p-3 shadow-sm"
                        >
                           <input
                              type="hidden"
                              name="report"
                              value="monthly-room-utilization"
                           />
                           <label className="grid gap-1 text-sm font-medium text-gray-700">
                              Month
                              <input
                                 type="month"
                                 name="month"
                                 defaultValue={month}
                                 required
                                 className="h-10 rounded-md border border-gray-300 bg-white px-3 font-normal"
                              />
                           </label>
                           <button
                              type="submit"
                              className="h-10 rounded-md border border-gray-300 px-3 text-sm font-semibold text-gray-700 transition hover:bg-gray-100"
                           >
                              Update
                           </button>
                        </form>
                     </div>

                     <div className="mb-5 flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
                        <CalendarDays size={18} className="mt-0.5 shrink-0" />
                        <p>
                           Student participants are grouped by college.
                           Visitors are shown separately in the Visitor column.
                           Counts include reservations checked in during the
                           selected month; unmatched student records are grouped
                           as “Unknown college.”
                        </p>
                     </div>

                     <div className="mb-5 grid gap-4 sm:grid-cols-3">
                        <MetricCard
                           icon={<UsersRound size={18} />}
                           label="Total participants"
                           value={String(report.totalParticipants)}
                           detail="Students and visitors"
                        />
                        <MetricCard
                           icon={<CalendarDays size={18} />}
                           label="Total time-ins"
                           value={String(report.totalTimeIns)}
                           detail={`Check-ins in ${monthLabel}`}
                        />
                        <MetricCard
                           icon={<Building2 size={18} />}
                           label="Rooms tracked"
                           value={String(report.rooms.length)}
                           detail="Including rooms with no time-ins"
                        />
                     </div>

                     <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                        <div className="border-b border-gray-200 px-5 py-4">
                           <h3 className="font-semibold text-gray-900">
                              Participants per college by room
                           </h3>
                           <p className="mt-1 text-sm text-gray-500">
                              {monthLabel} · participants from checked-in
                              reservations
                           </p>
                        </div>
                        {report.rooms.length === 0 ? (
                           <p className="p-8 text-center text-sm text-gray-500">
                              No rooms are available to report on.
                           </p>
                        ) : (
                           <div className="overflow-x-auto">
                              <table className="w-full min-w-180 text-left text-sm">
                                 <thead className="border-b border-gray-200 bg-gray-50 text-xs tracking-wide text-gray-600 uppercase">
                                    <tr>
                                       <th
                                          scope="col"
                                          className="px-5 py-3 font-semibold"
                                       >
                                          Room
                                       </th>
                                       <th
                                          scope="col"
                                          className="px-5 py-3 font-semibold"
                                       >
                                          Time-ins
                                       </th>
                                       {report.colleges.map((college) => (
                                          <th
                                             key={college}
                                             scope="col"
                                             className="px-5 py-3 font-semibold"
                                          >
                                             {college}
                                          </th>
                                       ))}
                                       <th
                                          scope="col"
                                          className="px-5 py-3 font-semibold"
                                       >
                                          Visitor
                                       </th>
                                       <th
                                          scope="col"
                                          className="px-5 py-3 font-semibold"
                                       >
                                          Participants
                                       </th>
                                    </tr>
                                 </thead>
                                 <tbody className="divide-y divide-gray-100">
                                    {report.rooms.map((room) => (
                                       <tr key={room.roomId}>
                                          <th
                                             scope="row"
                                             className="px-5 py-4 font-semibold text-gray-900"
                                          >
                                             {room.roomName}
                                          </th>
                                          <td className="px-5 py-4 text-gray-700">
                                             {room.timeIns}
                                          </td>
                                          {report.colleges.map((college) => (
                                             <td
                                                key={college}
                                                className="px-5 py-4 text-gray-700"
                                             >
                                                {room.participantsByCollege[
                                                   college
                                                ] ?? 0}
                                             </td>
                                          ))}
                                          <td className="px-5 py-4 text-gray-700">
                                             {room.visitors}
                                          </td>
                                          <td className="px-5 py-4 text-gray-700">
                                             {room.participants}
                                          </td>
                                       </tr>
                                    ))}
                                 </tbody>
                                 <tfoot className="border-t border-gray-200 bg-gray-50 font-semibold text-gray-900">
                                    <tr>
                                       <th scope="row" className="px-5 py-4">
                                          Total
                                       </th>
                                       <td className="px-5 py-4">
                                          {report.totalTimeIns}
                                       </td>
                                       {report.colleges.map((college) => (
                                          <td
                                             key={college}
                                             className="px-5 py-4"
                                          >
                                             {report.rooms.reduce(
                                                (total, room) =>
                                                   total +
                                                   (room.participantsByCollege[
                                                      college
                                                   ] ?? 0),
                                                0,
                                             )}
                                          </td>
                                       ))}
                                       <td className="px-5 py-4">
                                          {report.totalVisitors}
                                       </td>
                                       <td className="px-5 py-4">
                                          {report.totalParticipants}
                                       </td>
                                    </tr>
                                 </tfoot>
                              </table>
                           </div>
                        )}
                     </section>
                  </section>
               )}
            </main>
         </div>
      </div>
   );
}

function MetricCard({
   icon,
   label,
   value,
   detail,
}: {
   icon: React.ReactNode;
   label: string;
   value: string;
   detail: string;
}) {
   return (
      <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
         <div className="flex items-center gap-2 text-sm text-gray-500">
            <span className="text-base-300">{icon}</span>
            {label}
         </div>
         <p className="mt-3 text-2xl font-bold text-gray-900">{value}</p>
         <p className="mt-1 text-sm text-gray-500">{detail}</p>
      </div>
   );
}
